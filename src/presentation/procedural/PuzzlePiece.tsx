import { Edges, Html } from '@react-three/drei';
import { Color, Quaternion, Vector3 } from 'three';
import { faceColors, type piecePose, vector } from '../poses';
import type { PuzzleViewState } from '../puzzleViewState';
import type { PieceGeometry } from './geometry';

type PuzzlePieceProps = {
    pose: ReturnType<typeof piecePose>;
    geometry: PieceGeometry;
    viewState: PuzzleViewState;
    animation?: {
        rotation: Quaternion;
        position: Vector3;
    };
};

export function PuzzlePiece({pose, geometry, viewState, animation}: PuzzlePieceProps) {
    const rotation = pose.rotation.clone();
    const position = pose.position.clone();
    const hasHighlight = viewState.highlights.length > 0;

    if (animation) {
        rotation.premultiply(animation.rotation);
        position.applyQuaternion(animation.rotation).add(animation.position);
    }

    return (
        <group quaternion={rotation} position={position}>
            <mesh geometry={geometry.body}>
                <meshStandardMaterial color="#202226" roughness={0.65}/>
            </mesh>

            {geometry.stickers.map((sticker) => {
                const stickerId = `${pose.piece.id}:${sticker.face}`;
                const highlighted = viewState.highlights.includes(stickerId);
                const excluded = !!viewState.isolation && !viewState.isolation.includes(stickerId);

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
                            color={stickerColor(
                                sticker.face,
                                hasHighlight && !highlighted,
                                excluded && !highlighted,
                            )}
                            roughness={0.38}
                        />
                        {highlighted && (
                            <group position={vector(sticker.face).multiplyScalar(0.004)}>
                                <Edges
                                    geometry={sticker.geometry}
                                    color="#16282d"
                                    lineWidth={5}
                                    depthWrite={false}
                                    toneMapped={false}
                                    renderOrder={1}
                                />
                                <Edges
                                    geometry={sticker.geometry}
                                    color="#24d9ef"
                                    lineWidth={2.5}
                                    depthWrite={false}
                                    toneMapped={false}
                                    renderOrder={2}
                                />
                            </group>
                        )}
                    </mesh>
                );
            })}

            {viewState.annotations.map((annotation, index) => {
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

const mutedStickerColor = new Color('#222222');
const isolatedStickerColor = new Color('#666666');

export function stickerColor(face: string, muted: boolean, excluded = false) {
    const color = new Color(faceColors[face]);
    if (excluded) return isolatedStickerColor;
    return muted ? color.lerp(mutedStickerColor, 0.75) : color;
}
