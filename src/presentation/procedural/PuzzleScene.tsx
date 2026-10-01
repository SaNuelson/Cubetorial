import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { Quaternion, Vector3 } from 'three';
import type { PuzzleSession, Transition } from '../../features/puzzleSession';
import { piecePose } from '../poses';
import type { PuzzleViewDefinition } from '../puzzleViewDefinition';
import { defaultPuzzleViewState, type PuzzleViewState } from '../puzzleViewState';
import { createPieceGeometry } from './geometry';
import { PuzzlePiece } from './PuzzlePiece';
import { SceneCamera } from '../SceneCamera';

type PuzzleSceneProps = {
    session: PuzzleSession;
    definition: PuzzleViewDefinition;
    viewState?: PuzzleViewState;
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

function Scene({session, definition, viewState = defaultPuzzleViewState, viewKey}: PuzzleSceneProps) {
    const snapshot = useSyncExternalStore(
        session.subscribe,
        session.getSnapshot,
        session.getSnapshot,
    );
    const geometries = usePieceGeometries(session, definition);
    const animation = getMoveAnimation(snapshot.transition, definition);
    const puzzleScale = definition.puzzleScale ?? (definition.family === 'Skewb' ? 1.4 : 1);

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
                            viewState={viewState}
                            animation={isMoving ? animation : undefined}
                        />
                    );
                })}
            </group>

            <SceneCamera
                focus={viewState.focus}
                viewKey={viewKey}
                playbackRate={snapshot.playbackRate}
            />
        </>
    );
}

function usePieceGeometries(session: PuzzleSession, definition: PuzzleViewDefinition) {
    const geometries = useMemo(() => {
        const isSkewb = definition.family === 'Skewb';
        return session.puzzle.pieces.map((piece) => createPieceGeometry(piece, isSkewb, definition.cubieSize));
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
