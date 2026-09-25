import { type Puzzle, PuzzleMove, type PuzzleState, SlotMove } from './base';

export type ResolvedMove = { readonly base: string; readonly turns: number; readonly move: PuzzleMove };

export function invertMove(move: PuzzleMove) {
    return new PuzzleMove(`${move.notation}'`, move.slotMoves.map((slot) =>
        new SlotMove(slot.destinationSlotIndex, slot.sourceSlotIndex, -slot.orientationDelta)));
}

export function resolveMove(puzzle: Puzzle, notation: string): ResolvedMove {
    const match = /^([A-Za-z]+)(2)?(')?$/.exec(notation);
    if (!match) throw new Error(`Invalid move '${notation}'.`);
    const base = match[1];
    const turns = (match[2] ? 2 : 1) * (match[3] ? -1 : 1);
    const original = puzzle.getMove(base);
    const step = turns < 0 ? invertMove(original) : original;
    if (Math.abs(turns) === 1) return {base, turns, move: step};
    const transfers = new Map(step.slotMoves.map((slot) => [slot.sourceSlotIndex, slot]));
    const move = new PuzzleMove(notation, step.slotMoves.map((first) => {
        const second = transfers.get(first.destinationSlotIndex)!;
        return new SlotMove(first.sourceSlotIndex, second.destinationSlotIndex, first.orientationDelta + second.orientationDelta);
    }));
    return {base, turns, move};
}

export function resolveSequence(puzzle: Puzzle, text: string) {
    return text.trim() ? text.trim().split(/\s+/).map((token) => resolveMove(puzzle, token)) : [];
}

export function applySequence(state: PuzzleState, text: string) {
    return resolveSequence(state.puzzle, text).reduce((current, action) => current.apply(action.move), state);
}
