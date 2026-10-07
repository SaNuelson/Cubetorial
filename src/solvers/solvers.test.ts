import Cube from 'cubejs';
import { expect, it } from 'vitest';
import { createRubik3Puzzle, PlacedPiece, PuzzleState } from '../domain/model';
import { applySequence } from '../domain/model/sequence';
import { toCubieState } from './rubik3Adapter';
import { KociembaSolver } from './KociembaSolver';
import { OptimalSolver } from './OptimalSolver';
import { GuideAuthoringService, assertSameState } from '../features/guideAuthoring/GuideAuthoringService';

it('agrees with cubejs for every face turn and mixed orientations', () => {
    const puzzle = createRubik3Puzzle();
    for (const text of ['U', 'R', 'F', 'D', 'L', 'B', "R U F2 D' L B' R2 U'"]) {
        const cube = new Cube().move(text).toJSON();
        expect(toCubieState(applySequence(puzzle.solvedState, text))).toEqual({cp: cube.cp, co: cube.co, ep: cube.ep, eo: cube.eo});
    }
});

it('rejects an impossible single flipped edge before search', () => {
    const puzzle = createRubik3Puzzle();
    const pieces = [...puzzle.solvedState.piecesBySlot];
    const index = puzzle.getSlotIndex('UF');
    pieces[index] = new PlacedPiece(index, 1);
    expect(() => toCubieState(new PuzzleState(puzzle, pieces))).toThrow('orientation');
});

it('generates exact setups and bridges independently scrambled targets', async () => {
    const puzzle = createRubik3Puzzle();
    const service = new GuideAuthoringService(new KociembaSolver());
    const source = applySequence(puzzle.solvedState, "R U F2 L' D B R2");
    const target = applySequence(puzzle.solvedState, "F D' L U2 B R'");
    const setup = await service.generateSetup(target);
    expect(setup.moves).not.toBeNull();
    assertSameState(applySequence(puzzle.solvedState, setup.moves!.join(' ')), target);
    const bridge = await service.bridge(source, target);
    assertSameState(applySequence(source, bridge.moves!.join(' ')), target);
    const retained = await service.shortenSetup(puzzle.solvedState, 'R U');
    expect(retained.moves!.length).toBeLessThanOrEqual(2);
    assertSameState(applySequence(puzzle.solvedState, retained.moves!.join(' ')), applySequence(puzzle.solvedState, 'R U'));
}, 30_000);

it('proves shortest solutions for shallow states including half turns', async () => {
    const puzzle = createRubik3Puzzle();
    const solver = new OptimalSolver();
    for (const [sequence, length] of [['', 0], ['R2', 1], ['R U', 2], ['R U F', 3]] as const) {
        const state = applySequence(puzzle.solvedState, sequence);
        const result = await solver.solve(state);
        expect(result.optimal).toBe(true);
        expect(result.moves).toHaveLength(length);
        expect(applySequence(state, result.moves!.join(' ')).isSolved()).toBe(true);
    }
});

it('reports timeout and cancellation without claiming optimality', async () => {
    const puzzle = createRubik3Puzzle();
    const state = applySequence(puzzle.solvedState, 'R U');
    const solver = new OptimalSolver();
    const options = {incumbent: ["U'", "R'"]};
    const timed = await solver.solve(state, {...options, timeLimitMs: 0});
    expect(timed.termination).toBe('timeout');
    expect(timed.optimal).toBe(false);
    expect(timed.moves).toEqual(options.incumbent);
    const controller = new AbortController();
    controller.abort();
    expect((await solver.solve(state, {...options, signal: controller.signal})).termination).toBe('cancelled');
});

it('reports exhausted length limits separately from the successful search', async () => {
    const puzzle = createRubik3Puzzle();
    const state = applySequence(puzzle.solvedState, 'R U F');
    const progress: import('./solver').SearchProgress[] = [];
    const result = await new OptimalSolver().solve(state, {onProgress: (entry) => progress.push(entry)});
    expect(result.optimal).toBe(true);
    expect(result.ruledOutThrough).toBe(2);
    expect(result.iterations![result.iterations!.length - 1]?.status).toBe('found');
    expect(progress.some((entry) => entry.status === 'started')).toBe(true);
    expect(result.iterations!.every((entry) => entry.iterationElapsedMs >= 0 && entry.iterationNodes > 0)).toBe(true);
});
