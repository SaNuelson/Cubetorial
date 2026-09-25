import { OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { Quaternion, Vector3 } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { PuzzleSession, Transition } from '../../features/puzzleSession';
import { piecePose, positionOf } from '../poses';
import type { PuzzleViewDefinition } from '../puzzleViewDefinition';
import { emptyEffects, type ViewEffects } from '../viewEffects';
import { createPieceGeometry } from './geometry';
import { PuzzlePiece } from './PuzzlePiece';

type PuzzleSceneProps = {
    session: PuzzleSession;
    definition: PuzzleViewDefinition;
    effects?: ViewEffects;
    viewKey?: string;
};

export function PuzzleScene(props: PuzzleSceneProps) {
    return (
        <Canvas
            camera={{position: [4, 3, 5], fov: 42}}
            dpr={[1, 2]}
            gl={{antialias: true, preserveDrawingBuffer: true}}
        >
            <Scene {...props} />
        </Canvas>
    );
}

function Scene({session, definition, effects = emptyEffects, viewKey}: PuzzleSceneProps) {
    const snapshot = useSyncExternalStore(
        session.subscribe,
        session.getSnapshot,
        session.getSnapshot,
    );
    const geometries = usePieceGeometries(session, definition);
    const animation = getMoveAnimation(snapshot.transition, definition);
    const puzzleScale = definition.family === 'Skewb' ? 1.4 : 1;

    useFrame((_, delta) => session.tick(Math.min(delta, 0.05)));

    return (
        <>
            <ambientLight intensity={1.5}/>
            <directionalLight position={[4, 7, 5]} intensity={2.5}/>
            <directionalLight position={[-4, 1, -3]} intensity={1}/>

            <group scale={puzzleScale}>
                {snapshot.state.piecesBySlot.map((placed, slotIndex) => {
                    const pose = piecePose(snapshot.state, slotIndex);
                    const isMoving = animation?.affectedSlots.has(slotIndex);

                    return (
                        <PuzzlePiece
                            key={pose.piece.id}
                            pose={pose}
                            geometry={geometries[placed.pieceIndex]}
                            effects={effects}
                            animation={isMoving ? animation : undefined}
                        />
                    );
                })}
            </group>

            <SceneCamera focus={effects.focus} viewKey={viewKey}/>
        </>
    );
}

function usePieceGeometries(session: PuzzleSession, definition: PuzzleViewDefinition) {
    const geometries = useMemo(() => {
        const isSkewb = definition.family === 'Skewb';
        return session.puzzle.pieces.map((piece) => createPieceGeometry(piece.id, isSkewb));
    }, [session, definition]);

    useEffect(() => {
        return () => {
            for (const piece of geometries) {
                piece.body.dispose();
                for (const sticker of piece.stickers) {
                    sticker.geometry.dispose();
                }
            }
        };
    }, [geometries]);

    return geometries;
}

type SceneCameraProps = {
    focus: ViewEffects['focus'];
    viewKey?: string;
};

function SceneCamera({focus, viewKey}: SceneCameraProps) {
    const camera = useThree((state) => state.camera);
    const orbit = useRef<OrbitControlsImpl>(null);

    useEffect(() => {
        const direction = focus ? positionOf(focus.id) : new Vector3(4, 3, 5);
        direction.normalize();

        const up = focus?.up ? positionOf(focus.up).normalize() : new Vector3(0, 1, 0);

        // A parallel up vector leaves the camera's roll undefined.
        if (Math.abs(up.dot(direction)) > 0.99) {
            up.set(0, 0, -1);
        }

        camera.position.copy(direction.clone().multiplyScalar(7.8));
        camera.up.copy(up);
        camera.lookAt(0, 0, 0);

        orbit.current?.target.set(0, 0, 0);
        orbit.current?.update();
    }, [camera, focus, viewKey]);

    return <OrbitControls ref={orbit} enablePan={false} minDistance={5} maxDistance={11}/>;
}

function getMoveAnimation(transition: Transition | undefined, definition: PuzzleViewDefinition) {
    if (!transition) {
        return undefined;
    }

    const moveView = definition.moves.find(
        (move) => move.moveNotation === transition.action.base,
    )!;
    const progress = easeInOutCubic(transition.progress);
    const angleRadians = moveView.angleDegrees * transition.action.turns * Math.PI / 180;
    const axis = new Vector3(...moveView.localAxis).normalize();
    const rotation = new Quaternion().setFromAxisAngle(axis, angleRadians * progress);

    // Rotating about a pivot requires the translation p - R(p), not just a rotation.
    const pivot = new Vector3(...moveView.localPivot);
    const position = pivot.clone().sub(pivot.clone().applyQuaternion(rotation));

    return {
        rotation,
        position,
        affectedSlots: new Set(transition.action.move.sourceSlotIndices),
    };
}

function easeInOutCubic(progress: number) {
    if (progress < 0.5) {
        return 4 * progress ** 3;
    }

    return 1 - (-2 * progress + 2) ** 3 / 2;
}
