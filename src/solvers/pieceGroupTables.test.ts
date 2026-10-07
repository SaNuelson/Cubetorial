import { expect, it } from 'vitest';
import { createRubik3Puzzle } from '../domain/model';
import { applySequence, invertMove, resolveMove } from '../domain/model/sequence';
import { toCubieState } from './rubik3Adapter';
import { getSearchTables, lowerBound, moveNames, pack } from './optimalTables';
import { preparePieceGroupTables } from './pieceGroupTables';

it('builds and caches all four-edge positions with and without flips', async () => {
    const moves = getSearchTables().moves;
    const specs = [{pieces: ['FR', 'FL', 'BR', 'BL']}, {pieces: ['FR', 'FL', 'BR', 'BL'], orientation: false}];
    const tables = (await preparePieceGroupTables(specs, moves))!;
    expect(tables.map((table) => table.distances.length)).toEqual([190080, 11880]);
    expect(tables.every((table) => !table.distances.includes(255))).toBe(true);
    expect((await preparePieceGroupTables([{pieces: ['BL', 'BR', 'FL', 'FR']}], moves))![0]).toBe(tables[0]);
}, 30_000);

it('provides admissible bounds and captures interactions the baseline misses', async () => {
    const puzzle = createRubik3Puzzle();
    const base = getSearchTables();
    const groups = (await preparePieceGroupTables([{pieces: ['FR', 'FL', 'BR', 'BL']}], base.moves))!;
    let improved = false;
    for (const sequence of ['', 'R', 'R U', 'R U F', 'F R U B L D', "L U R U B D F L F U R L' D B' F"]) {
        const state = pack(toCubieState(applySequence(puzzle.solvedState, sequence)));
        const baseline = lowerBound(state, base);
        const enhanced = lowerBound(state, base, groups);
        expect(enhanced).toBeLessThanOrEqual(sequence ? sequence.split(' ').length : 0);
        expect(enhanced).toBeGreaterThanOrEqual(baseline);
        improved ||= enhanced > baseline;
    }
    expect(improved).toBe(true);

    // A pattern distance can change by at most one across any legal HTM turn.
    let state = puzzle.solvedState;
    for (const notation of moveNames) {
        const before = groups[0].distance(pack(toCubieState(state)));
        const next = state.apply(resolveMove(puzzle, notation).move);
        const after = groups[0].distance(pack(toCubieState(next)));
        expect(Math.abs(before - after)).toBeLessThanOrEqual(1);
        const restored = next.apply(invertMove(resolveMove(puzzle, notation).move));
        expect(groups[0].distance(pack(toCubieState(restored)))).toBe(before);
        state = next;
    }
});

it('supports corner groups and rejects invalid or excessive groups', async () => {
    const moves = getSearchTables().moves;
    const tables = (await preparePieceGroupTables([{pieces: ['URF', 'UFL']}], moves))!;
    expect(tables[0].distances.length).toBe(8 * 7 * 9);
    for (const pieces of [['UF', 'UF'], ['UF', 'URF'], ['Q'], [], ['UF', 'UR', 'UB', 'UL', 'FR']]) {
        await expect(preparePieceGroupTables([{pieces}], moves)).rejects.toThrow();
    }
    expect(await preparePieceGroupTables([{pieces: ['UF', 'UR', 'UB']}], moves, () => true)).toBeNull();
});
