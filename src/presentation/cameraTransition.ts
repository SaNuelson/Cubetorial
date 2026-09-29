import { Matrix4, Quaternion, Vector3 } from 'three';
import { positionOf } from './poses';
import type { PuzzleViewState } from './puzzleViewState';

export type CameraPose = {
    rotation: Quaternion;
    distance: number;
};

export function focusCameraPose(focus: PuzzleViewState['focus']): CameraPose {
    const direction = focus ? positionOf(focus.id).normalize() : new Vector3(4, 3, 5).normalize();
    const up = focus?.up ? positionOf(focus.up).normalize() : new Vector3(0, 1, 0);

    // Looking along the up vector leaves roll undefined; use another axis in that case.
    if (Math.abs(up.dot(direction)) > 0.99) {
        up.set(0, 0, -1);
        if (Math.abs(up.dot(direction)) > 0.99) {
            up.set(0, 1, 0);
        }
    }

    const basis = new Matrix4().lookAt(direction, new Vector3(), up);
    return {
        rotation: new Quaternion().setFromRotationMatrix(basis),
        distance: 7.8,
    };
}

export function interpolateCameraPose(from: CameraPose, to: CameraPose, progress: number): CameraPose {
    const t = Math.max(0, Math.min(1, progress));
    const eased = t * t * (3 - 2 * t);

    // Interpolate the orbit, not a straight line that could travel through the puzzle.
    return {
        rotation: from.rotation.clone().slerp(to.rotation, eased),
        distance: from.distance + (to.distance - from.distance) * eased,
    };
}
