import { Face, Piece, PieceKind, PieceSlot, Puzzle, PuzzleMove, SlotMove } from './base';
import { PuzzleFamily } from './puzzleFamily';

export const Rubik3Face = {
    U: 'U',
    D: 'D',
    F: 'F',
    B: 'B',
    R: 'R',
    L: 'L',
} as const;

export type Rubik3Face = (typeof Rubik3Face)[keyof typeof Rubik3Face];

export type Rubik3Slot =
    | 'URF'
    | 'UBR'
    | 'ULB'
    | 'UFL'
    | 'DFR'
    | 'DRB'
    | 'DBL'
    | 'DLF'
    | 'UF'
    | 'UR'
    | 'UB'
    | 'UL'
    | 'DF'
    | 'DR'
    | 'DB'
    | 'DL'
    | 'FR'
    | 'FL'
    | 'BR'
    | 'BL'
    | 'F'
    | 'B'
    | 'R'
    | 'L'
    | 'U'
    | 'D';

const faceMasks: Record<Rubik3Face, number> = {
    U: 1 << 0,
    D: 1 << 1,
    F: 1 << 2,
    B: 1 << 3,
    R: 1 << 4,
    L: 1 << 5,
};

const slotByMask = new Map<number, Rubik3Slot>(
    Object.entries({
        URF: faceMasks.U | faceMasks.R | faceMasks.F,
        UBR: faceMasks.U | faceMasks.B | faceMasks.R,
        ULB: faceMasks.U | faceMasks.L | faceMasks.B,
        UFL: faceMasks.U | faceMasks.F | faceMasks.L,
        DFR: faceMasks.D | faceMasks.F | faceMasks.R,
        DRB: faceMasks.D | faceMasks.R | faceMasks.B,
        DBL: faceMasks.D | faceMasks.B | faceMasks.L,
        DLF: faceMasks.D | faceMasks.L | faceMasks.F,
        UF: faceMasks.U | faceMasks.F,
        UR: faceMasks.U | faceMasks.R,
        UB: faceMasks.U | faceMasks.B,
        UL: faceMasks.U | faceMasks.L,
        DF: faceMasks.D | faceMasks.F,
        DR: faceMasks.D | faceMasks.R,
        DB: faceMasks.D | faceMasks.B,
        DL: faceMasks.D | faceMasks.L,
        FR: faceMasks.F | faceMasks.R,
        FL: faceMasks.F | faceMasks.L,
        BR: faceMasks.B | faceMasks.R,
        BL: faceMasks.B | faceMasks.L,
        F: faceMasks.F,
        B: faceMasks.B,
        R: faceMasks.R,
        L: faceMasks.L,
        U: faceMasks.U,
        D: faceMasks.D,
    }).map(([slot, mask]) => [mask, slot as Rubik3Slot]),
);

const referenceFacelets: Record<Rubik3Slot, Rubik3Face> = {
    URF: 'U',
    UFL: 'U',
    ULB: 'U',
    UBR: 'U',
    UF: 'U',
    UR: 'U',
    UB: 'U',
    UL: 'U',
    DFR: 'D',
    DRB: 'D',
    DBL: 'D',
    DLF: 'D',
    DF: 'D',
    DR: 'D',
    DB: 'D',
    DL: 'D',
    FR: 'F',
    FL: 'F',
    BR: 'B',
    BL: 'B',
    F: 'F',
    B: 'B',
    R: 'R',
    L: 'L',
    U: 'U',
    D: 'D',
};

const faceletOrder: Partial<Record<Rubik3Slot, readonly Rubik3Face[]>> = {
    URF: ['U', 'R', 'F'],
    UBR: ['U', 'B', 'R'],
    ULB: ['U', 'L', 'B'],
    UFL: ['U', 'F', 'L'],
    DFR: ['D', 'F', 'R'],
    DRB: ['D', 'R', 'B'],
    DBL: ['D', 'B', 'L'],
    DLF: ['D', 'L', 'F'],
};

export function createRubik3Puzzle() {
    const corner = new PieceKind('corner', 3);
    const edge = new PieceKind('edge', 2);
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
        createPieceSlot('UF', edge, 'U', 'F'),
        createPieceSlot('UR', edge, 'U', 'R'),
        createPieceSlot('UB', edge, 'U', 'B'),
        createPieceSlot('UL', edge, 'U', 'L'),
        createPieceSlot('FR', edge, 'F', 'R'),
        createPieceSlot('BR', edge, 'B', 'R'),
        createPieceSlot('BL', edge, 'B', 'L'),
        createPieceSlot('FL', edge, 'F', 'L'),
        createPieceSlot('DF', edge, 'D', 'F'),
        createPieceSlot('DR', edge, 'D', 'R'),
        createPieceSlot('DB', edge, 'D', 'B'),
        createPieceSlot('DL', edge, 'D', 'L'),
        createPieceSlot('U', center, 'U'),
        createPieceSlot('D', center, 'D'),
        createPieceSlot('L', center, 'L'),
        createPieceSlot('R', center, 'R'),
        createPieceSlot('F', center, 'F'),
        createPieceSlot('B', center, 'B'),
    ];

    const slotIndex = createSlotIndex(pieceSlots);
    const moves = [
        createMove('R', slotIndex, ['U', 'B', 'D', 'F']),
        createMove('L', slotIndex, ['F', 'D', 'B', 'U']),
        createMove('U', slotIndex, ['F', 'L', 'B', 'R']),
        createMove('D', slotIndex, ['F', 'R', 'B', 'L']),
        createMove('F', slotIndex, ['U', 'R', 'D', 'L']),
        createMove('B', slotIndex, ['D', 'R', 'U', 'L']),
    ];

    return new Puzzle(
        PuzzleFamily.Rubik3,
        faces,
        pieceSlots.map((pieceSlot) => pieceSlot.piece),
        pieceSlots.map((pieceSlot) => pieceSlot.slot),
        moves,
    );
}

function createPieceSlot(slotId: Rubik3Slot, kind: PieceKind, ...faceIds: Rubik3Face[]) {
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
    axis: Rubik3Face,
    slotIndex: ReadonlyMap<Rubik3Slot, number>,
    faceTransition: readonly Rubik3Face[],
) {
    const moves: SlotMove[] = [];

    moves.push(new SlotMove(getSlotIndex(slotIndex, toSlot(axis)), getSlotIndex(slotIndex, toSlot(axis)), 0));

    const edgeCycle = faceTransition.map((face) => toSlot(face, axis));
    const cornerCycle = faceTransition.map((face, index) =>
        toSlot(faceTransition[(index - 1 + faceTransition.length) % faceTransition.length], face, axis),
    );

    const cornerOrientationDeltas = cornerCycle.map((source, index) => {
        const destination = cornerCycle[(index + 1) % cornerCycle.length];
        const rotatedReferenceFacelet = applyFaceTransition(faceTransition, referenceFacelets[source]);
        return getCornerOrientationDelta(destination, rotatedReferenceFacelet);
    });

    const edgeOrientationDeltas = edgeCycle.map((source, index) => {
        const destination = edgeCycle[(index + 1) % edgeCycle.length];
        const rotatedReferenceFacelet = applyFaceTransition(faceTransition, referenceFacelets[source]);
        return getEdgeOrientationDelta(destination, rotatedReferenceFacelet);
    });

    addCycle(moves, slotIndex, cornerCycle, cornerOrientationDeltas);
    addCycle(moves, slotIndex, edgeCycle, edgeOrientationDeltas);

    return new PuzzleMove(axis, moves);
}

function applyFaceTransition(faceTransition: readonly Rubik3Face[], face: Rubik3Face) {
    const index = faceTransition.indexOf(face);
    return index < 0 ? face : faceTransition[(index + 1) % faceTransition.length];
}

function getCornerOrientationDelta(slot: Rubik3Slot, face: Rubik3Face) {
    const order = faceletOrder[slot];
    if (!order) {
        throw new Error(`Slot '${slot}' is not a corner slot.`);
    }

    return (
        order.indexOf(face) - order.indexOf(referenceFacelets[slot]) + order.length
    ) % order.length;
}

function getEdgeOrientationDelta(slot: Rubik3Slot, face: Rubik3Face) {
    return referenceFacelets[slot] === face ? 0 : 1;
}

function toSlot(...faces: readonly Rubik3Face[]) {
    const mask = faces.reduce((result, face) => result | faceMasks[face], 0);
    const slot = slotByMask.get(mask);
    if (!slot) {
        throw new Error(`No Rubik3 slot exists for face mask '${mask}'.`);
    }
    return slot;
}

function addCycle(
    moves: SlotMove[],
    slotIndex: ReadonlyMap<Rubik3Slot, number>,
    cycle: readonly Rubik3Slot[],
    orientationDeltas: readonly number[],
) {
    cycle.forEach((source, index) => {
        const destination = cycle[(index + 1) % cycle.length];
        moves.push(
            new SlotMove(
                getSlotIndex(slotIndex, source),
                getSlotIndex(slotIndex, destination),
                orientationDeltas[index],
            ),
        );
    });
}

function getSlotIndex(slotIndex: ReadonlyMap<Rubik3Slot, number>, slot: Rubik3Slot) {
    const index = slotIndex.get(slot);
    if (index === undefined) {
        throw new Error(`Missing slot index for '${slot}'.`);
    }
    return index;
}
