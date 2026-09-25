import { expect, it } from 'vitest';
import { Vector3 } from 'three';
import { focusCameraPose, interpolateCameraPose } from './cameraTransition';

it('interpolates continuously with exact start and end poses', () => {
    const from = focusCameraPose({id: 'URF', up: 'U'});
    const to = focusCameraPose({id: 'F', up: 'U'});
    expect(interpolateCameraPose(from, to, 0).rotation.angleTo(from.rotation)).toBeLessThan(1e-6);
    expect(interpolateCameraPose(from, to, 1).rotation.angleTo(to.rotation)).toBeLessThan(1e-6);
    const halfway = interpolateCameraPose(from, to, 0.5);
    expect(halfway.rotation.angleTo(to.rotation)).toBeGreaterThan(0.1);
    expect(halfway.rotation.angleTo(from.rotation)).toBeGreaterThan(0.1);
});

it('stays outside the puzzle when moving to an opposite face', () => {
    const from = focusCameraPose({id: 'F'});
    const to = focusCameraPose({id: 'B'});
    for (let step = 0; step <= 20; step++) {
        const pose = interpolateCameraPose(from, to, step / 20);
        const position = new Vector3(0, 0, pose.distance).applyQuaternion(pose.rotation);
        expect(position.length()).toBeCloseTo(7.8);
    }
});

it('retargets from the current pose without jumping', () => {
    const from = focusCameraPose({id: 'URF'});
    const halfway = interpolateCameraPose(from, focusCameraPose({id: 'F'}), 0.4);
    const retargeted = interpolateCameraPose(halfway, focusCameraPose({id: 'U'}), 0);
    expect(retargeted.rotation.angleTo(halfway.rotation)).toBeLessThan(1e-6);
});

it('handles parallel focus and up directions without losing its orientation', () => {
    for (const id of ['U', 'D', 'F', 'B']) {
        const pose = focusCameraPose({id, up: id});
        expect(pose.rotation.length()).toBeCloseTo(1);
        expect(pose.rotation.toArray().every(Number.isFinite)).toBe(true);
    }
});
