import { Face, Piece, PieceKind, PieceSlot, Puzzle, PuzzleMove, SlotMove } from './base';
import { PuzzleFamily } from './puzzleFamily';

type Axis = 'x' | 'y' | 'z';
type Coordinate = readonly [number, number, number];
type FaceId = 'U' | 'D' | 'F' | 'B' | 'R' | 'L';
type Turn = { notation: string; axis: Axis; angle: 1 | -1; layers: readonly number[] };

const faces = [
    new Face('U', 'Up'),
    new Face('D', 'Down'),
    new Face('L', 'Left'),
    new Face('R', 'Right'),
    new Face('F', 'Front'),
    new Face('B', 'Back'),
];

const faceVectors: Record<FaceId, Coordinate> = {
    U: [0, 1, 0], D: [0, -1, 0], R: [1, 0, 0], L: [-1, 0, 0], F: [0, 0, 1], B: [0, 0, -1],
};

const cornerOrders: Record<string, readonly FaceId[]> = {
    FRU: ['U', 'R', 'F'], BRU: ['U', 'B', 'R'], BLU: ['U', 'L', 'B'], FLU: ['U', 'F', 'L'],
    DFR: ['D', 'F', 'R'], BDR: ['D', 'R', 'B'], BDL: ['D', 'B', 'L'], DFL: ['D', 'L', 'F'],
};

export function createRubik4Puzzle() {
    return createCubePuzzle(4, PuzzleFamily.Rubik4);
}

export function createCubePuzzle(order: number, family: string) {
    if (!Number.isInteger(order) || order < 2) throw new Error('Cube order must be an integer of at least 2.');

    const corner = new PieceKind('corner', 3);
    const edge = new PieceKind('edge', 2);
    const center = new PieceKind('center', 1);
    const max = order - 1;
    const values = Array.from({length: order}, (_, index) => -max + index * 2);
    const pieceSlots: {piece: Piece; slot: PieceSlot; coordinate: Coordinate}[] = [];

    for (const x of values) for (const y of values) for (const z of values) {
        const boundaryCount = [x, y, z].filter((value) => Math.abs(value) === max).length;
        if (boundaryCount === 0) continue;
        const coordinate = [x, y, z] as const;
        const position = coordinate.map((value) => value / max) as unknown as Coordinate;
        const surfaceFaces = orderedFaces(coordinate, max);
        const kind = boundaryCount === 3 ? corner : boundaryCount === 2 ? edge : center;
        const id = coordinate.join(':');
        pieceSlots.push({
            coordinate,
            piece: new Piece(id, kind, surfaceFaces, position),
            slot: new PieceSlot(id, kind, surfaceFaces, position),
        });
    }

    const indexByCoordinate = new Map(pieceSlots.map((entry, index) => [entry.coordinate.join(':'), index]));
    const innerPositive = max - 2;
    const innerNegative = -max + 2;
    const turns: Turn[] = [
        {notation: 'R', axis: 'x', angle: -1, layers: [max]},
        {notation: 'L', axis: 'x', angle: 1, layers: [-max]},
        {notation: 'U', axis: 'y', angle: -1, layers: [max]},
        {notation: 'D', axis: 'y', angle: 1, layers: [-max]},
        {notation: 'F', axis: 'z', angle: -1, layers: [max]},
        {notation: 'B', axis: 'z', angle: 1, layers: [-max]},
    ];
    if (order >= 4) turns.push(
        {notation: 'r', axis: 'x', angle: -1, layers: [innerPositive]},
        {notation: 'l', axis: 'x', angle: 1, layers: [innerNegative]},
        {notation: 'u', axis: 'y', angle: -1, layers: [innerPositive]},
        {notation: 'd', axis: 'y', angle: 1, layers: [innerNegative]},
        {notation: 'f', axis: 'z', angle: -1, layers: [innerPositive]},
        {notation: 'b', axis: 'z', angle: 1, layers: [innerNegative]},
        {notation: 'Rw', axis: 'x', angle: -1, layers: [max, innerPositive]},
        {notation: 'Lw', axis: 'x', angle: 1, layers: [-max, innerNegative]},
        {notation: 'Uw', axis: 'y', angle: -1, layers: [max, innerPositive]},
        {notation: 'Dw', axis: 'y', angle: 1, layers: [-max, innerNegative]},
        {notation: 'Fw', axis: 'z', angle: -1, layers: [max, innerPositive]},
        {notation: 'Bw', axis: 'z', angle: 1, layers: [-max, innerNegative]},
    );
    const moves = turns.map((turn) => createMove(turn, pieceSlots, indexByCoordinate));

    return new Puzzle(
        family,
        faces,
        pieceSlots.map((entry) => entry.piece),
        pieceSlots.map((entry) => entry.slot),
        moves,
    );
}

function createMove(
    turn: Turn,
    entries: readonly {slot: PieceSlot; coordinate: Coordinate}[],
    indexByCoordinate: ReadonlyMap<string, number>,
) {
    const axisIndex = turn.axis === 'x' ? 0 : turn.axis === 'y' ? 1 : 2;
    const slotMoves = entries.flatMap((entry, sourceIndex) => {
        if (!turn.layers.includes(entry.coordinate[axisIndex])) return [];
        const destinationCoordinate = rotateCoordinate(entry.coordinate, turn.axis, turn.angle);
        const destinationIndex = indexByCoordinate.get(destinationCoordinate.join(':'));
        if (destinationIndex === undefined) throw new Error(`Missing cube slot at '${destinationCoordinate.join(':')}'.`);
        const destination = entries[destinationIndex].slot;
        const rotatedReference = rotateFace(entry.slot.surfaceFaceIds[0] as FaceId, turn.axis, turn.angle);
        const orientationDelta = destination.surfaceFaceIds.indexOf(rotatedReference);
        if (orientationDelta < 0) throw new Error(`Cannot orient '${entry.slot.id}' in '${destination.id}'.`);
        return [new SlotMove(sourceIndex, destinationIndex, orientationDelta)];
    });
    return new PuzzleMove(turn.notation, slotMoves);
}

function orderedFaces([x, y, z]: Coordinate, max: number): readonly FaceId[] {
    const result: FaceId[] = [];
    if (y === max) result.push('U');
    if (y === -max) result.push('D');
    if (x === max) result.push('R');
    if (x === -max) result.push('L');
    if (z === max) result.push('F');
    if (z === -max) result.push('B');
    if (result.length === 3) return cornerOrders[[...result].sort().join('')];
    if (result.length === 2) {
        const reference = result.find((face) => face === 'U' || face === 'D') ?? result.find((face) => face === 'F' || face === 'B');
        return reference ? [reference, result.find((face) => face !== reference)!] : result;
    }
    return result;
}

function rotateFace(face: FaceId, axis: Axis, angle: 1 | -1) {
    const rotated = rotateCoordinate(faceVectors[face], axis, angle);
    return (Object.entries(faceVectors) as [FaceId, Coordinate][]).find(([, vector]) => sameCoordinate(vector, rotated))![0];
}

function rotateCoordinate([x, y, z]: Coordinate, axis: Axis, angle: 1 | -1): Coordinate {
    if (axis === 'x') return angle === -1 ? [x, z, -y] : [x, -z, y];
    if (axis === 'y') return angle === -1 ? [-z, y, x] : [z, y, -x];
    return angle === -1 ? [y, -x, z] : [-y, x, z];
}

function sameCoordinate(a: Coordinate, b: Coordinate) {
    return a.every((value, index) => value === b[index]);
}
