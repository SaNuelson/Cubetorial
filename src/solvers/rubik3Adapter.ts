import { PlacedPiece, PuzzleState, type Puzzle } from '../domain/model';

export const cornerIds = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'] as const;
export const edgeIds = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'] as const;
export type CubieState = {cp: number[]; co: number[]; ep: number[]; eo: number[]};

/** Uses cubejs's cubie order; Cubetorial's reference-face orientations agree with it. */
export function toCubieState(state: PuzzleState): CubieState {
    if (state.puzzle.id !== 'Rubik3') throw new Error('This solver supports the canonical Rubik3 definition only.');
    const read = (ids: readonly string[]) => ids.map((id) => {
        const placed = state.getPieceInSlot(state.puzzle.getSlotIndex(id));
        const piece = ids.indexOf(state.puzzle.pieces[placed.pieceIndex].id);
        if (piece < 0) throw new Error('Invalid 3x3 piece category.');
        return {piece, orientation: placed.orientation};
    });
    for (const id of ['U', 'D', 'F', 'B', 'R', 'L']) {
        const index = state.puzzle.getSlotIndex(id);
        if (state.getPieceInSlot(index).pieceIndex !== index) throw new Error('3x3 solver requires fixed canonical centers.');
    }
    const corners = read(cornerIds);
    const edges = read(edgeIds);
    const result = {
        cp: corners.map((entry) => entry.piece), co: corners.map((entry) => entry.orientation),
        ep: edges.map((entry) => entry.piece), eo: edges.map((entry) => entry.orientation),
    };
    validateCubieState(result);
    return result;
}

export function fromCubieState(puzzle: Puzzle, value: CubieState) {
    validateCubieState(value);
    const entries = [...puzzle.solvedState.piecesBySlot];
    for (const [ids, permutation, orientations] of [
        [cornerIds, value.cp, value.co], [edgeIds, value.ep, value.eo],
    ] as const) {
        ids.forEach((id, index) => {
            entries[puzzle.getSlotIndex(id)] = new PlacedPiece(puzzle.getSlotIndex(ids[permutation[index]]), orientations[index]);
        });
    }
    return new PuzzleState(puzzle, entries);
}

export function validateCubieState(value: CubieState) {
    if (!value || typeof value !== 'object') throw new Error('Expected a JSON cubie state with cp, co, ep, and eo arrays.');
    for (const [permutation, orientation, count, order] of [
        [value.cp, value.co, 8, 3], [value.ep, value.eo, 12, 2],
    ] as const) {
        if (!Array.isArray(permutation) || !Array.isArray(orientation) || permutation.length !== count || orientation.length !== count ||
            new Set(permutation).size !== count || permutation.some((index) => !Number.isInteger(index) || index < 0 || index >= count) ||
            orientation.some((index) => !Number.isInteger(index) || index < 0 || index >= order)) {
            throw new Error('Invalid cubie permutation or orientation arrays.');
        }
        if (orientation.reduce((sum, entry) => sum + entry, 0) % order !== 0) throw new Error('Physically impossible total piece orientation.');
    }
    if (parity(value.cp) !== parity(value.ep)) throw new Error('Physically impossible corner/edge permutation parity.');
}

function parity(permutation: readonly number[]) {
    let inversions = 0;
    for (let i = 0; i < permutation.length; i++) for (let j = i + 1; j < permutation.length; j++) {
        if (permutation[i] > permutation[j]) inversions++;
    }
    return inversions % 2;
}
