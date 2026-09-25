import { Face, Piece, PieceKind, PieceSlot, Puzzle, PuzzleMove, SlotMove } from './base';
import { PuzzleFamily } from './puzzleFamily';

export type SkewbFace = 'U' | 'D' | 'F' | 'B' | 'R' | 'L';

export type SkewbSlot =
    | 'URF'
    | 'UBR'
    | 'ULB'
    | 'UFL'
    | 'DFR'
    | 'DRB'
    | 'DBL'
    | 'DLF'
    | 'F'
    | 'B'
    | 'R'
    | 'L'
    | 'U'
    | 'D';

const faceMasks: Record<SkewbFace, number> = {
    U: 1 << 0,
    D: 1 << 1,
    F: 1 << 2,
    B: 1 << 3,
    R: 1 << 4,
    L: 1 << 5,
};

const oppositeMasks = new Map<number, number>([
    [faceMasks.U, faceMasks.D],
    [faceMasks.D, faceMasks.U],
    [faceMasks.F, faceMasks.B],
    [faceMasks.B, faceMasks.F],
    [faceMasks.R, faceMasks.L],
    [faceMasks.L, faceMasks.R],
]);

const slotByMask = new Map<number, SkewbSlot>(
    Object.entries({
        URF: faceMasks.U | faceMasks.R | faceMasks.F,
        UBR: faceMasks.U | faceMasks.B | faceMasks.R,
        ULB: faceMasks.U | faceMasks.L | faceMasks.B,
        UFL: faceMasks.U | faceMasks.F | faceMasks.L,
        DFR: faceMasks.D | faceMasks.F | faceMasks.R,
        DRB: faceMasks.D | faceMasks.R | faceMasks.B,
        DBL: faceMasks.D | faceMasks.B | faceMasks.L,
        DLF: faceMasks.D | faceMasks.L | faceMasks.F,
        F: faceMasks.F,
        B: faceMasks.B,
        R: faceMasks.R,
        L: faceMasks.L,
        U: faceMasks.U,
        D: faceMasks.D,
    }).map(([slot, mask]) => [mask, slot as SkewbSlot]),
);

const faceByMask = new Map<number, SkewbFace>(
    Object.entries(faceMasks).map(([face, mask]) => [mask, face as SkewbFace]),
);

const referenceFacelets: Record<SkewbSlot, SkewbFace> = {
    URF: 'U',
    UFL: 'U',
    ULB: 'U',
    UBR: 'U',
    DFR: 'D',
    DRB: 'D',
    DBL: 'D',
    DLF: 'D',
    F: 'F',
    B: 'B',
    R: 'R',
    L: 'L',
    U: 'U',
    D: 'D',
};

const faceletOrder: Partial<Record<SkewbSlot, readonly SkewbFace[]>> = {
    URF: ['U', 'R', 'F'],
    UBR: ['U', 'B', 'R'],
    ULB: ['U', 'L', 'B'],
    UFL: ['U', 'F', 'L'],
    DFR: ['D', 'F', 'R'],
    DRB: ['D', 'R', 'B'],
    DBL: ['D', 'B', 'L'],
    DLF: ['D', 'L', 'F'],
};

export function createSkewbPuzzle() {
    const corner = new PieceKind('corner', 3);
    const center = new PieceKind('center', 1);

    const faces = [
        new Face('U', 'Up'),
        new Face('D', 'Down'),
        new Face('L', 'Left'),
        new Face('R', 'Right'),
        new Face('F', 'Front'),
        new Face('B', 'Back'),
    ];

    const pieceSlots = [
        createPieceSlot('URF', corner, 'U', 'F', 'R'),
        createPieceSlot('UBR', corner, 'U', 'R', 'B'),
        createPieceSlot('ULB', corner, 'U', 'B', 'L'),
        createPieceSlot('UFL', corner, 'U', 'L', 'F'),
        createPieceSlot('DFR', corner, 'D', 'R', 'F'),
        createPieceSlot('DRB', corner, 'D', 'B', 'R'),
        createPieceSlot('DBL', corner, 'D', 'L', 'B'),
        createPieceSlot('DLF', corner, 'D', 'F', 'L'),
        createPieceSlot('U', center, 'U'),
        createPieceSlot('D', center, 'D'),
        createPieceSlot('L', center, 'L'),
        createPieceSlot('R', center, 'R'),
        createPieceSlot('F', center, 'F'),
        createPieceSlot('B', center, 'B'),
    ];

    const slotIndex = createSlotIndex(pieceSlots);
    const moves = [
        createMove('URF', slotIndex, ['U', 'R', 'F']),
        createMove('UBR', slotIndex, ['U', 'B', 'R']),
        createMove('ULB', slotIndex, ['U', 'L', 'B']),
        createMove('UFL', slotIndex, ['U', 'F', 'L']),
        createMove('DFR', slotIndex, ['D', 'F', 'R']),
        createMove('DRB', slotIndex, ['D', 'R', 'B']),
        createMove('DBL', slotIndex, ['D', 'B', 'L']),
        createMove('DLF', slotIndex, ['D', 'L', 'F']),
    ];

    return new Puzzle(
        PuzzleFamily.Skewb,
        faces,
        pieceSlots.map((pieceSlot) => pieceSlot.piece),
        pieceSlots.map((pieceSlot) => pieceSlot.slot),
        moves,
    );
}

function createPieceSlot(slotId: SkewbSlot, kind: PieceKind, ...faceIds: SkewbFace[]) {
    return {
        slotId,
        piece: new Piece(slotId, kind, faceIds),
        slot: new PieceSlot(slotId, kind, faceIds),
    };
}

function createSlotIndex(pieceSlots: readonly ReturnType<typeof createPieceSlot>[]) {
    return new Map(pieceSlots.map((pieceSlot, index) => [pieceSlot.slotId, index]));
}

function createMove(
    axis: SkewbSlot,
    slotIndex: ReadonlyMap<SkewbSlot, number>,
    faceTransition: readonly SkewbFace[],
) {
    const moves: SlotMove[] = [];

    addRotation(moves, slotIndex, axis);
    addCycle(moves, slotIndex, faceTransition.map(toSlot), 0);

    const axisMask = slotToMask(axis);
    const cornerCycle = faceTransition.map((face) => {
        const faceMask = faceMasks[face];
        return maskToSlot(axisMask ^ faceMask ^ opposite(faceMask));
    });

    const cornerOrientationDeltas = cornerCycle.map((source, index) => {
        const destination = cornerCycle[(index + 1) % cornerCycle.length];
        const rotatedReferenceFacelet = applyFaceTransition(faceTransition, referenceFacelets[source]);
        return getCornerOrientationDelta(destination, rotatedReferenceFacelet);
    });

    addCycle(moves, slotIndex, cornerCycle, cornerOrientationDeltas);

    return new PuzzleMove(axis, moves);
}

function applyFaceTransition(faceTransition: readonly SkewbFace[], face: SkewbFace) {
    const index = faceTransition.indexOf(face);
    if (index >= 0) {
        return faceTransition[(index + 1) % faceTransition.length];
    }

    const oppositeFace = maskToFace(opposite(faceMasks[face]));
    const oppositeIndex = faceTransition.indexOf(oppositeFace);
    if (oppositeIndex < 0) {
        return face;
    }

    return maskToFace(opposite(faceMasks[faceTransition[(oppositeIndex + 1) % faceTransition.length]]));
}

function getCornerOrientationDelta(slot: SkewbSlot, face: SkewbFace) {
    const order = faceletOrder[slot];
    if (!order) {
        throw new Error(`Slot '${slot}' is not a corner slot.`);
    }

    return (
        order.indexOf(face) - order.indexOf(referenceFacelets[slot]) + order.length
    ) % order.length;
}

function addCycle(
    moves: SlotMove[],
    slotIndex: ReadonlyMap<SkewbSlot, number>,
    cycle: readonly SkewbSlot[],
    orientationDeltas: readonly number[] | number,
) {
    cycle.forEach((source, index) => {
        const destination = cycle[(index + 1) % cycle.length];
        const orientationDelta = Array.isArray(orientationDeltas)
            ? orientationDeltas[index]
            : orientationDeltas;

        moves.push(
            new SlotMove(
                getSlotIndex(slotIndex, source),
                getSlotIndex(slotIndex, destination),
                orientationDelta,
            ),
        );
    });
}

function addRotation(
    moves: SlotMove[],
    slotIndex: ReadonlyMap<SkewbSlot, number>,
    piece: SkewbSlot,
    delta = 1,
) {
    moves.push(new SlotMove(getSlotIndex(slotIndex, piece), getSlotIndex(slotIndex, piece), delta));
}

function toSlot(face: SkewbFace) {
    return maskToSlot(faceMasks[face]);
}

function slotToMask(slot: SkewbSlot) {
    for (const [mask, mappedSlot] of slotByMask) {
        if (mappedSlot === slot) return mask;
    }
    throw new Error(`Unknown Skewb slot '${slot}'.`);
}

function maskToSlot(mask: number) {
    const slot = slotByMask.get(mask);
    if (!slot) {
        throw new Error(`No Skewb slot exists for face mask '${mask}'.`);
    }
    return slot;
}

function maskToFace(mask: number) {
    const face = faceByMask.get(mask);
    if (!face) {
        throw new Error(`No Skewb face exists for face mask '${mask}'.`);
    }
    return face;
}

function opposite(faceMask: number) {
    const result = oppositeMasks.get(faceMask);
    if (result === undefined) {
        throw new Error(`No opposite face exists for face mask '${faceMask}'.`);
    }
    return result;
}

function getSlotIndex(slotIndex: ReadonlyMap<SkewbSlot, number>, slot: SkewbSlot) {
    const index = slotIndex.get(slot);
    if (index === undefined) {
        throw new Error(`Missing slot index for '${slot}'.`);
    }
    return index;
}
