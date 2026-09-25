import { Html } from '@react-three/drei';
import { Quaternion, Vector3 } from 'three';
import { faceColors, type piecePose } from '../poses';
import type { ViewEffects } from '../viewEffects';
import type { PieceGeometry } from './geometry';

type PuzzlePieceProps = {
    pose: ReturnType<typeof piecePose>;
    geometry: PieceGeometry;
    effects: ViewEffects;
    animation?: {
        rotation: Quaternion;
        position: Vector3;
    };
};

export function PuzzlePiece({pose, geometry, effects, animation}: PuzzlePieceProps) {
    const rotation = pose.rotation.clone();
    const position = animation?.position ?? new Vector3();

    if (animation) {
        rotation.premultiply(animation.rotation);
    }

    return (
        <group quaternion={rotation} position={position}>
            <mesh geometry={geometry.body}>
                <meshStandardMaterial color="#202226" roughness={0.65}/>
            </mesh>

            {geometry.stickers.map((sticker) => {
                const stickerId = `${pose.piece.id}:${sticker.face}`;
                const highlighted = effects.highlights.includes(stickerId);

                return (
                    <mesh
                        key={sticker.face}
                        geometry={sticker.geometry}
                        userData={{
                            pieceId: pose.piece.id,
                            slotId: pose.slot.id,
                            face: sticker.face,
                        }}
                    >
                        <meshStandardMaterial
                            color={faceColors[sticker.face]}
                            emissive={highlighted ? '#ffffff' : '#000000'}
                            emissiveIntensity={highlighted ? 0.65 : 0}
                            roughness={0.38}
                        />
                    </mesh>
                );
            })}

            {effects.annotations.map((annotation, index) => {
                // A selection can cover many stickers; its first sticker anchors the label.
                const anchorId = annotation.stickers[0];
                const anchor = geometry.stickers.find(
                    (sticker) => anchorId === `${pose.piece.id}:${sticker.face}`,
                );

                if (!anchor) {
                    return null;
                }

                return (
                    <Html key={index} position={anchor.center} center zIndexRange={[20, 0]}>
                        <span className="annotation">{annotation.text}</span>
                    </Html>
                );
            })}
        </group>
    );
}
