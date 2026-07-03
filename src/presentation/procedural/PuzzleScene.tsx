import { OrbitControls, Text } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import type { PuzzleState } from '../../domain/model';

type PuzzleSceneProps = {
  readonly state: PuzzleState;
  readonly activeMoveNotation?: string;
};

const faceVectors: Record<string, readonly [number, number, number]> = {
  U: [0, 1, 0],
  D: [0, -1, 0],
  F: [0, 0, 1],
  B: [0, 0, -1],
  R: [1, 0, 0],
  L: [-1, 0, 0],
};

const faceColors: Record<string, string> = {
  U: '#f8f8f2',
  D: '#ffd84d',
  F: '#34c759',
  B: '#2f80ed',
  R: '#ff453a',
  L: '#ff9f0a',
};

export function PuzzleScene({ state, activeMoveNotation }: PuzzleSceneProps) {
  return (
    <Canvas camera={{ position: [4.2, 3.2, 5.2], fov: 42 }} shadows>
      <color attach="background" args={['#111318']} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 5, 6]} intensity={2} castShadow />
      <group rotation={[-0.2, 0.55, 0]}>
        {state.puzzle.slots.map((slot, slotIndex) => {
          const placedPiece = state.getPieceInSlot(slotIndex);
          const piece = state.puzzle.pieces[placedPiece.pieceIndex];
          const position = slotPosition(slot.surfaceFaceIds);
          const affected = activeMoveNotation
            ? state.puzzle.getMove(activeMoveNotation).sourceSlotIndices.includes(slotIndex)
            : false;

          return (
            <group key={slot.id} position={position}>
              <mesh castShadow receiveShadow scale={pieceScale(piece.kind.id)}>
                <boxGeometry args={[0.82, 0.82, 0.82]} />
                <meshStandardMaterial
                  color={faceColors[piece.stickerFaceIds[0]] ?? '#8f9aa6'}
                  emissive={affected ? '#20354a' : '#000000'}
                  roughness={0.48}
                />
              </mesh>
              <Text
                position={[0, 0.53, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
                fontSize={0.12}
                color="#101318"
                anchorX="center"
                anchorY="middle"
              >
                {piece.id}
              </Text>
            </group>
          );
        })}
      </group>
      <gridHelper args={[5, 10, '#34404b', '#222a32']} position={[0, -1.7, 0]} />
      <OrbitControls enablePan={false} minDistance={4} maxDistance={9} />
    </Canvas>
  );
}

function slotPosition(faceIds: readonly string[]): [number, number, number] {
  const position = faceIds.reduce<[number, number, number]>(
    (result, faceId) => {
      const vector = faceVectors[faceId];
      if (!vector) return result;
      return [result[0] + vector[0], result[1] + vector[1], result[2] + vector[2]];
    },
    [0, 0, 0],
  );

  return [position[0] * 0.95, position[1] * 0.95, position[2] * 0.95];
}

function pieceScale(kindId: string): [number, number, number] {
  if (kindId === 'center') return [0.72, 0.72, 0.72];
  if (kindId === 'edge') return [0.82, 0.82, 0.82];
  return [0.9, 0.9, 0.9];
}
