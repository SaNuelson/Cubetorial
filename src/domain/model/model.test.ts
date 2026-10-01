import { describe, expect, it } from 'vitest';
import { createRubik3Puzzle, createRubik4Puzzle, createSkewbPuzzle, PlacedPiece, PuzzleMove, PuzzleState, SlotMove } from './index';
import { applySequence, invertMove, resolveMove } from './sequence';
import unityFixtures from './unity-fixtures.json';

for (const fixture of unityFixtures) {
    it(`${fixture.id}: matches generated C# move tables and 30 intermediate states`, () => {
        const puzzle = fixture.id === 'Rubik3' ? createRubik3Puzzle() : createSkewbPuzzle();
        expect(puzzle.id).toBe(fixture.id);
        expect(puzzle.slots.map((slot) => slot.id)).toEqual(fixture.slots);
        expect(puzzle.moves.map((move) => ({
            notation: move.notation,
            transfers: move.slotMoves.map((slot) => [slot.sourceSlotIndex, slot.destinationSlotIndex, slot.orientationDelta]),
        }))).toEqual(fixture.moves);
        let state = puzzle.solvedState;
        fixture.sequence.forEach((notation, index) => {
            state = state.apply(puzzle.getMove(notation));
            expect(state.piecesBySlot.map((piece) => [piece.pieceIndex, piece.orientation])).toEqual(fixture.states[index]);
        });
    });
}

describe.each([[createRubik3Puzzle, 26, 4], [createRubik4Puzzle, 56, 4], [createSkewbPuzzle, 14, 3]] as const)('model parity', (factory, count, order) => {
    const puzzle = factory();
    it('creates the expected solved topology', () => {
        expect(puzzle.pieces).toHaveLength(count);
        expect(puzzle.faces).toHaveLength(6);
        expect(puzzle.solvedState.isSolved()).toBe(true);
    });
    for (const move of puzzle.moves) {
        it(`${move.notation}: order, inverse and immutability`, () => {
            let state = puzzle.solvedState;
            for (let i = 0; i < order; i++) state = state.apply(move);
            expect(state.isSolved()).toBe(true);
            const changed = puzzle.solvedState.apply(move);
            expect(changed.isSolved()).toBe(false);
            expect(changed.apply(invertMove(move)).isSolved()).toBe(true);
            expect(puzzle.solvedState.isSolved()).toBe(true);
        });
    }
    it('restores a mixed sequence with its inverse', () => {
        const tokens = puzzle.moves.map((move, i) => `${move.notation}${i % 2 ? '\'' : '2'}`);
        let state = applySequence(puzzle.solvedState, tokens.join(' '));
        for (const token of tokens.reverse()) state = state.apply(invertMove(resolveMove(puzzle, token).move));
        expect(state.isSolved()).toBe(true);
    });
    it('rejects malformed states and moves', () => {
        const entries = [...puzzle.solvedState.piecesBySlot];
        entries[1] = entries[0];
        expect(() => new PuzzleState(puzzle, entries)).toThrow('exactly once');
        entries[1] = new PlacedPiece(1, 99);
        expect(() => new PuzzleState(puzzle, entries)).toThrow('orientation');
        const compatibleDestination = puzzle.slots.findIndex((slot, index) => index > 0 && slot.kind.id === puzzle.slots[0].kind.id);
        expect(() => puzzle.solvedState.apply(new PuzzleMove('bad', [new SlotMove(0, compatibleDestination, 0)]))).toThrow('permute');
        expect(() => resolveMove(puzzle, 'Q')).toThrow('Unknown');
    });
});

it('generates distinct 4x4 outer, inner, and wide layer turns', () => {
    const puzzle = createRubik4Puzzle();
    expect(puzzle.moves.map((move) => move.notation)).toEqual([
        'R', 'L', 'U', 'D', 'F', 'B',
        'r', 'l', 'u', 'd', 'f', 'b',
        'Rw', 'Lw', 'Uw', 'Dw', 'Fw', 'Bw',
    ]);
    expect(puzzle.getMove('R').slotMoves).toHaveLength(16);
    expect(puzzle.getMove('r').slotMoves).toHaveLength(12);
    expect(puzzle.getMove('Rw').slotMoves).toHaveLength(28);
    expect(applySequence(puzzle.solvedState, "Rw Rw Rw Rw").isSolved()).toBe(true);
});

it('matches C# R move fixtures', () => {
    const puzzle = createRubik3Puzzle();
    const state = applySequence(puzzle.solvedState, 'R');
    expect(state.getPieceInSlot(puzzle.getSlotIndex('URF'))).toEqual(new PlacedPiece(puzzle.getSlotIndex('DFR'), 2));
    expect(state.getPieceInSlot(puzzle.getSlotIndex('BR'))).toEqual(new PlacedPiece(puzzle.getSlotIndex('UR'), 0));
});

it('matches C# URF move fixtures', () => {
    const puzzle = createSkewbPuzzle();
    const state = applySequence(puzzle.solvedState, 'URF');
    expect(state.getPieceInSlot(puzzle.getSlotIndex('UFL'))).toEqual(new PlacedPiece(puzzle.getSlotIndex('DFR'), 2));
    expect(state.getPieceInSlot(puzzle.getSlotIndex('U'))).toEqual(new PlacedPiece(puzzle.getSlotIndex('F'), 0));
});
