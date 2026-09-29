import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import type { Camera } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { FOCUS_DURATION_SECONDS, type PlaybackRate } from '../playback';
import { focusCameraPose, interpolateCameraPose, type CameraPose } from './cameraTransition';
import type { PuzzleViewState } from './puzzleViewState';

type CameraFlight = {
    from: CameraPose;
    to: CameraPose;
    elapsed: number;
};

type SceneCameraProps = {
    focus: PuzzleViewState['focus'];
    viewKey?: string;
    playbackRate: PlaybackRate;
};

export function SceneCamera({focus, viewKey, playbackRate}: SceneCameraProps) {
    const camera = useThree((state) => state.camera);
    const orbit = useRef<OrbitControlsImpl>(null);
    const flight = useRef<CameraFlight>();
    const initialized = useRef(false);
    const focusId = focus?.id;
    const focusUp = focus?.up;

    useEffect(() => {
        const target = focusCameraPose(focusId ? {id: focusId, up: focusUp} : undefined);
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (!initialized.current || reducedMotion) {
            applyCameraPose(camera, target);
            flight.current = undefined;
            initialized.current = true;
            if (orbit.current) orbit.current.enableDamping = true;
            return;
        }

        flight.current = {
            from: {rotation: camera.quaternion.clone(), distance: camera.position.length()},
            to: target,
            elapsed: 0,
        };

        // Drain prior orbit momentum while the flight owns the rendered camera pose.
        if (orbit.current) orbit.current.enableDamping = false;
    }, [camera, focusId, focusUp, viewKey]);

    useFrame((_, delta) => {
        const current = flight.current;
        if (!current) return;

        current.elapsed += Math.min(delta, 0.05);
        const progress = current.elapsed * playbackRate / FOCUS_DURATION_SECONDS;
        const pose = interpolateCameraPose(current.from, current.to, progress);
        applyCameraPose(camera, pose);

        if (progress >= 1) {
            flight.current = undefined;
            if (orbit.current) orbit.current.enableDamping = true;
        }
    });

    function takeManualControl() {
        flight.current = undefined;
        if (orbit.current) orbit.current.enableDamping = true;
    }

    return (
        <OrbitControls
            ref={orbit}
            enablePan={false}
            minDistance={5}
            maxDistance={11}
            onStart={takeManualControl}
        />
    );
}

function applyCameraPose(camera: Camera, pose: CameraPose) {
    camera.quaternion.copy(pose.rotation);
    camera.position.set(0, 0, pose.distance).applyQuaternion(pose.rotation);
    camera.up.set(0, 1, 0).applyQuaternion(pose.rotation);
}
