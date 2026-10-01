import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { positionOf, vector } from '../poses';
import type { Piece } from '../../domain/model';

export type StickerGeometry = { face: string; geometry: BufferGeometry; center: Vector3 };
export type PieceGeometry = { body: BufferGeometry; stickers: StickerGeometry[] };

function polygon(points: Vector3[], normal: Vector3) {
    const center = points.reduce((sum, point) => sum.add(point), new Vector3()).divideScalar(points.length);
    const vertices: number[] = [];
    for (let i = 0; i < points.length; i++) {
        const a = points[i];
        const b = points[(i + 1) % points.length];
        const forward = a.clone().sub(center).cross(b.clone().sub(center)).dot(normal) > 0;
        vertices.push(...center.toArray(), ...(forward ? a : b).toArray(), ...(forward ? b : a).toArray());
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
    geometry.computeVertexNormals();
    return geometry;
}

export function createPieceGeometry(piece: Piece, skewb: boolean, cubieSize = 0.94): PieceGeometry {
    const id = piece.id;
    const positionedByScene = !!piece.position;
    const home = positionedByScene ? new Vector3() : positionOf(id);
    const stickers: StickerGeometry[] = [];
    let body: BufferGeometry;
    if (!skewb) {
        body = new BoxGeometry(cubieSize, cubieSize, cubieSize).translate(home.x, home.y, home.z);
        for (const face of piece.stickerFaceIds) {
            const normal = vector(face);
            const tangent = Math.abs(normal.y) > 0.5 ? vector('R') : vector('U');
            const bitangent = normal.clone().cross(tangent);
            const center = home.clone().addScaledVector(normal, cubieSize / 2 + 0.007);
            const points = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) =>
                center.clone().addScaledVector(tangent, a * cubieSize * 0.42).addScaledVector(bitangent, b * cubieSize * 0.42));
            stickers.push({face, center, geometry: polygon(points, normal)});
        }
    } else {
        const points = id.length === 3
            ? [home, ...[...id].map((face) => home.clone().sub(vector(face)))]
            : [new Vector3(), ...['U', 'R', 'D', 'L', 'F', 'B'].filter((face) => vector(face).dot(home) === 0).map((face) => home.clone().add(vector(face)))];
        const center = points.reduce((sum, point) => sum.add(point), new Vector3()).divideScalar(points.length);
        body = new ConvexGeometry(points.map((point) => point.clone().sub(center).multiplyScalar(0.98).add(center)));
        for (const face of id) {
            const normal = vector(face);
            let surface = points.filter((point) => Math.abs(point.dot(normal) - 1) < 0.001);
            const middle = surface.reduce((sum, point) => sum.add(point), new Vector3()).divideScalar(surface.length);
            const tangent = surface[0].clone().sub(middle).normalize();
            const bitangent = normal.clone().cross(tangent);
            surface = surface.sort((a, b) => Math.atan2(a.clone().sub(middle).dot(bitangent), a.clone().sub(middle).dot(tangent)) -
                Math.atan2(b.clone().sub(middle).dot(bitangent), b.clone().sub(middle).dot(tangent)));
            surface = surface.map((point) => point.clone().sub(middle).multiplyScalar(0.89).add(middle).addScaledVector(normal, 0.006));
            stickers.push({
                face,
                center: middle.clone().addScaledVector(normal, 0.01),
                geometry: polygon(surface, normal),
            });
        }
    }
    return {body, stickers};
}
