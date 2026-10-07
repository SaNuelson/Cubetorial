import { PlacedPiece, PuzzleMove, PuzzleState, SlotMove } from '../../domain/model';
import { applySequence } from '../../domain/model/sequence';
import type { Solver, SolveOptions, SolveResult } from '../../solvers/solver';
import { toCubieState } from '../../solvers/rubik3Adapter';

export class GuideAuthoringService {
    constructor(private readonly solver: Solver) {}

    async generateSetup(target: PuzzleState, options?: SolveOptions): Promise<SolveResult> {
        const result = await this.solver.solve(target, options);
        const moves = result.moves && inverseSequence(result.moves);
        if (moves) assertSameState(applySequence(target.puzzle.solvedState, moves.join(' ')), target);
        return {...result, moves};
    }

    shortenSetup(initial: PuzzleState, sequence: string, options?: SolveOptions) {
        const incumbent = initial.isSolved() ? inverseSequence(sequence.trim().split(/\s+/).filter(Boolean)) : options?.incumbent;
        return this.generateSetup(applySequence(initial, sequence), {...options, incumbent});
    }

    async bridge(source: PuzzleState, target: PuzzleState, options?: SolveOptions): Promise<SolveResult> {
        if (source.puzzle !== target.puzzle) throw new Error('Bridge states must use the same puzzle instance.');
        toCubieState(source);
        toCubieState(target);
        const entries = [...target.piecesBySlot];
        target.piecesBySlot.forEach((placed, slot) => {
            const order = target.puzzle.pieces[placed.pieceIndex].kind.orientationCount;
            entries[placed.pieceIndex] = new PlacedPiece(slot, (order - placed.orientation) % order);
        });
        const inverseTarget = new PuzzleState(target.puzzle, entries);
        const sourceTransform = new PuzzleMove('source', source.piecesBySlot.map((placed, slot) =>
            new SlotMove(placed.pieceIndex, slot, placed.orientation)));
        const relative = inverseTarget.apply(sourceTransform);
        const result = await this.solver.solve(relative, options);
        if (result.moves) assertSameState(applySequence(source, result.moves.join(' ')), target);
        return result;
    }
}

export function inverseSequence(moves: readonly string[]) {
    return [...moves].reverse().map((move) => move.endsWith('2') ? move : move.endsWith("'") ? move.slice(0, -1) : `${move}'`);
}

export function assertSameState(actual: PuzzleState, expected: PuzzleState) {
    if (actual.puzzle !== expected.puzzle || actual.piecesBySlot.some((placed, index) =>
        placed.pieceIndex !== expected.piecesBySlot[index].pieceIndex || placed.orientation !== expected.piecesBySlot[index].orientation)) {
        throw new Error('Generated sequence failed exact-state verification.');
    }
}
