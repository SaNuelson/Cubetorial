import { Matrix4, Quaternion, Vector3 } from 'three';
import type { PuzzleState } from '../domain/model';

export const faceVectors: Record<string, readonly [number, number, number]> = {
    U: [0, 1, 0], D: [0, -1, 0], R: [1, 0, 0], L: [-1, 0, 0], F: [0, 0, 1], B: [0, 0, -1],
};
export const faceColors: Record<string, string> = {
    U: '#f7f7f4', D: '#f7d527', R: '#df3547', L: '#f58b26', F: '#22a568', B: '#2677dd',
};
export const vector = (face: string) => {
    if (!faceVectors[face]) throw new Error(`Unknown face '${face}'.`);
    return new Vector3(...faceVectors[face]);
};
export const positionOf = (id: string) => [...id].reduce((sum, face) => sum.add(vector(face)), new Vector3());

// Corner IDs use the C# reference-face order; orientation advances around that order.
export function pieceRotation(home: string, slot: string, orientation: number) {
    if (home.length === 1) return new Quaternion().setFromUnitVectors(vector(home), vector(slot));
    const sourceA = vector(home[0]);
    const sourceB = vector(home[1]);
    const targetA = vector(slot[orientation % slot.length]);
    const targetB = vector(slot[(1 + orientation) % slot.length]);
    const source = new Matrix4().makeBasis(sourceA, sourceB, sourceA.clone().cross(sourceB));
    const target = new Matrix4().makeBasis(targetA, targetB, targetA.clone().cross(targetB));
    return new Quaternion().setFromRotationMatrix(target.multiply(source.transpose()));
}

export function piecePose(state: PuzzleState, slotIndex: number) {
    const placed = state.getPieceInSlot(slotIndex);
    const piece = state.puzzle.pieces[placed.pieceIndex];
    const slot = state.puzzle.slots[slotIndex];
    return {piece, slot, rotation: pieceRotation(piece.id, slot.id, placed.orientation)};
}
