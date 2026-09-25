import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { Html, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Quaternion, Vector3 } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { PuzzleViewDefinition } from '../puzzleViewDefinition';
import { faceColors, piecePose, positionOf } from '../poses';
import { createPieceGeometry } from './geometry';
import type { PuzzleSession } from '../../features/puzzleSession';
import { emptyEffects, type ViewEffects } from '../viewEffects';
type Props = { session: PuzzleSession; definition: PuzzleViewDefinition; effects?: ViewEffects; viewKey?: string };

function Scene({ session, definition, effects = emptyEffects, viewKey }: Props) {
  const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot);
  const camera = useThree((state) => state.camera);
  const orbit = useRef<OrbitControlsImpl>(null);
  const pieces = useMemo(() => session.puzzle.pieces.map((piece) => createPieceGeometry(piece.id, definition.family === 'Skewb')), [session, definition]);
  useEffect(() => () => pieces.forEach((piece) => {
    piece.body.dispose(); piece.stickers.forEach((sticker) => sticker.geometry.dispose());
  }), [pieces]);
  useEffect(() => {
    const direction = effects.focus ? positionOf(effects.focus.id) : new Vector3(4, 3, 5);
    direction.normalize();
    camera.position.copy(direction.clone().multiplyScalar(7.8));
    const up = effects.focus?.up ? positionOf(effects.focus.up).normalize() : new Vector3(0, 1, 0);
    if (Math.abs(up.dot(direction)) > 0.99) up.set(0, 0, -1);
    camera.up.copy(up);
    camera.lookAt(0, 0, 0);
    orbit.current?.target.set(0, 0, 0);
    orbit.current?.update();
  }, [camera, effects.focus, viewKey]);
  useFrame((_, delta) => session.tick(Math.min(delta, 0.05)));
  const transition = snapshot.transition;
  const moveView = transition && definition.moves.find((move) => move.moveNotation === transition.action.base);
  const progress = transition?.progress ?? 0;
  const eased = progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
  const turn = moveView && transition ? new Quaternion().setFromAxisAngle(
    new Vector3(...moveView.localAxis).normalize(), moveView.angleDegrees * transition.action.turns * Math.PI / 180 * eased,
  ) : new Quaternion();
  const affected = new Set(transition?.action.move.sourceSlotIndices ?? []);
  return <>
    <ambientLight intensity={1.5} />
    <directionalLight position={[4, 7, 5]} intensity={2.5} />
    <directionalLight position={[-4, 1, -3]} intensity={1} />
    <group scale={definition.family === 'Skewb' ? 1.4 : 1}>
      {snapshot.state.piecesBySlot.map((placed, index) => {
        const pose = piecePose(snapshot.state, index);
        const geometry = pieces[placed.pieceIndex];
        const rotation = pose.rotation.clone();
        const position = new Vector3();
        if (affected.has(index)) {
          rotation.premultiply(turn);
          const pivot = new Vector3(...moveView!.localPivot);
          position.copy(pivot).sub(pivot.clone().applyQuaternion(turn));
        }
        return <group key={pose.piece.id} quaternion={rotation} position={position}>
          <mesh geometry={geometry.body}><meshStandardMaterial color="#202226" roughness={0.65} /></mesh>
          {geometry.stickers.map((sticker) => {
            const key = `${pose.piece.id}:${sticker.face}`;
            const highlighted = effects.highlights.includes(key);
            return <mesh key={sticker.face} geometry={sticker.geometry} userData={{ pieceId: pose.piece.id, slotId: pose.slot.id, face: sticker.face }}>
              <meshStandardMaterial color={faceColors[sticker.face]} emissive={highlighted ? '#ffffff' : '#000000'} emissiveIntensity={highlighted ? 0.65 : 0} roughness={0.38} />
            </mesh>;
          })}
          {effects.annotations.flatMap((annotation, annotationIndex) => {
            const sticker = geometry.stickers.find((item) => annotation.stickers[0] === `${pose.piece.id}:${item.face}`);
            return sticker ? [<Html key={annotationIndex} position={sticker.center} center zIndexRange={[20, 0]}>
              <span className="annotation">{annotation.text}</span>
            </Html>] : [];
          })}
        </group>;
      })}
    </group>
    <OrbitControls ref={orbit} enablePan={false} minDistance={5} maxDistance={11} />
  </>;
}

export function PuzzleScene(props: Props) {
  return <Canvas camera={{ position: [4, 3, 5], fov: 42 }} dpr={[1, 2]} gl={{ antialias: true, preserveDrawingBuffer: true }}>
    <Scene {...props} />
  </Canvas>;
}
