import { Quaternion, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { createRubik3Puzzle, createRubik4Puzzle, createSkewbPuzzle } from '../domain/model';
import { piecePose, vector } from './poses';
import { rubik3ViewDefinition, rubik4ViewDefinition, skewbViewDefinition } from './procedural/proceduralViewDefinitions';

for (const [factory, definition] of [
    [createRubik3Puzzle, rubik3ViewDefinition],
    [createRubik4Puzzle, rubik4ViewDefinition],
    [createSkewbPuzzle, skewbViewDefinition],
] as const) {
    it(`${definition.family}: animated sticker normals match direct state poses`, () => {
        const puzzle = factory();
        let state = puzzle.solvedState;
        for (let round = 0; round < 5; round++) {
            for (const move of puzzle.moves) {
                const view = definition.moves.find((entry) => entry.moveNotation === move.notation)!;
                const turn = new Quaternion().setFromAxisAngle(new Vector3(...view.localAxis).normalize(), view.angleDegrees * Math.PI / 180);
                const next = state.apply(move);
                for (const transfer of move.slotMoves) {
                    const before = piecePose(state, transfer.sourceSlotIndex);
                    const after = piecePose(next, transfer.destinationSlotIndex);
                    for (const face of before.piece.stickerFaceIds) {
                        const animated = vector(face).applyQuaternion(before.rotation).applyQuaternion(turn);
                        const direct = vector(face).applyQuaternion(after.rotation);
                        expect(animated.distanceTo(direct), `${move.notation}: ${before.piece.id}/${face}`).toBeLessThan(0.00001);
                    }
                    const animatedPosition = before.position.clone().applyQuaternion(turn);
                    expect(animatedPosition.distanceTo(after.position), `${move.notation}: ${before.piece.id} position`).toBeLessThan(0.00001);
                }
                state = next;
            }
        }
    });
}
