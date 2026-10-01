export class Face {
    constructor(
        public readonly id: string,
        public readonly displayName: string,
    ) {
    }
}

export class PieceKind {
    constructor(
        public readonly id: string,
        public readonly orientationCount: number,
    ) {
    }
}

export class Piece {
    constructor(
        public readonly id: string,
        public readonly kind: PieceKind,
        public readonly stickerFaceIds: readonly string[],
        public readonly position?: readonly [number, number, number],
    ) {
    }
}

export class PieceSlot {
    constructor(
        public readonly id: string,
        public readonly kind: PieceKind,
        public readonly surfaceFaceIds: readonly string[],
        public readonly position?: readonly [number, number, number],
    ) {
    }
}

export class PlacedPiece {
    constructor(
        public readonly pieceIndex: number,
        public readonly orientation: number,
    ) {
    }
}

export class SlotMove {
    constructor(
        public readonly sourceSlotIndex: number,
        public readonly destinationSlotIndex: number,
        public readonly orientationDelta: number,
    ) {
    }
}

export class PuzzleMove {
    public readonly slotMoves: readonly SlotMove[];

    constructor(
        public readonly notation: string,
        slotMoves: Iterable<SlotMove>,
    ) {
        this.slotMoves = [...slotMoves];
    }

    get sourceSlotIndices() {
        return this.slotMoves.map((slotMove) => slotMove.sourceSlotIndex);
    }
}

export class PuzzleState {
    private readonly piecesBySlotInternal: readonly PlacedPiece[];

    constructor(
        public readonly puzzle: Puzzle,
        piecesBySlot: Iterable<PlacedPiece>,
    ) {
        this.piecesBySlotInternal = [...piecesBySlot];

        if (this.piecesBySlotInternal.length !== puzzle.slots.length) {
            throw new Error('State must contain one piece for every puzzle slot.');
        }
        const seen = new Set<number>();
        this.piecesBySlotInternal.forEach((placed, index) => {
            const piece = puzzle.pieces[placed.pieceIndex];
            if (!Number.isInteger(placed.pieceIndex) || !piece || seen.has(placed.pieceIndex)) {
                throw new Error('State must contain each piece exactly once.');
            }
            seen.add(placed.pieceIndex);
            if (piece.kind.id !== puzzle.slots[index].kind.id ||
                piece.kind.orientationCount !== puzzle.slots[index].kind.orientationCount) {
                throw new Error('Piece does not fit its slot.');
            }
            if (!Number.isInteger(placed.orientation) || placed.orientation < 0 || placed.orientation >= piece.kind.orientationCount) {
                throw new Error('Invalid piece orientation.');
            }
            Object.freeze(placed);
        });
        Object.freeze(this.piecesBySlotInternal);
    }

    get piecesBySlot() {
        return this.piecesBySlotInternal;
    }

    getPieceInSlot(slotIndex: number) {
        return this.piecesBySlotInternal[slotIndex];
    }

    apply(move: PuzzleMove) {
        this.puzzle.validateMove(move);
        const next = [...this.piecesBySlotInternal];

        for (const slotMove of move.slotMoves) {
            const sourcePiece = this.piecesBySlotInternal[slotMove.sourceSlotIndex];
            const piece = this.puzzle.pieces[sourcePiece.pieceIndex];
            const orientationCount = piece.kind.orientationCount;
            const nextOrientation =
                orientationCount <= 1
                    ? 0
                    : mod(sourcePiece.orientation + slotMove.orientationDelta, orientationCount);

            next[slotMove.destinationSlotIndex] = new PlacedPiece(
                sourcePiece.pieceIndex,
                nextOrientation,
            );
        }

        return new PuzzleState(this.puzzle, next);
    }

    isSolved() {
        return this.piecesBySlotInternal.every(
            (placedPiece, slotIndex) =>
                placedPiece.pieceIndex === slotIndex && placedPiece.orientation === 0,
        );
    }
}

export class Puzzle {
    public readonly solvedState: PuzzleState;
    private readonly slotIndexById: ReadonlyMap<string, number>;
    private readonly moveByNotation: ReadonlyMap<string, PuzzleMove>;

    constructor(
        public readonly id: string,
        public readonly faces: readonly Face[],
        public readonly pieces: readonly Piece[],
        public readonly slots: readonly PieceSlot[],
        public readonly moves: readonly PuzzleMove[],
    ) {
        this.slotIndexById = new Map(slots.map((slot, index) => [slot.id, index]));
        this.moveByNotation = new Map(moves.map((move) => [move.notation, move]));

        this.validate();
        this.solvedState = this.createSolvedState();
    }

    getSlotIndex(slotId: string) {
        const index = this.slotIndexById.get(slotId);
        if (index === undefined) {
            throw new Error(`Unknown slot '${slotId}'.`);
        }
        return index;
    }

    getMove(notation: string) {
        const move = this.moveByNotation.get(notation);
        if (!move) {
            throw new Error(`Unknown move '${notation}'.`);
        }
        return move;
    }

    validateMove(move: PuzzleMove) {
        const sources = new Set<number>();
        const destinations = new Set<number>();
        if (!move.notation || !move.slotMoves.length) throw new Error('Empty move.');
        for (const transfer of move.slotMoves) {
            const {sourceSlotIndex: source, destinationSlotIndex: destination, orientationDelta} = transfer;
            if (!Number.isInteger(source) || !Number.isInteger(destination) || !this.slots[source] || !this.slots[destination] ||
                sources.has(source) || destinations.has(destination) || !Number.isInteger(orientationDelta)) {
                throw new Error('Invalid move permutation.');
            }
            const a = this.slots[source].kind;
            const b = this.slots[destination].kind;
            if (a.id !== b.id || a.orientationCount !== b.orientationCount) throw new Error('Move crosses incompatible slots.');
            sources.add(source);
            destinations.add(destination);
        }
        if ([...sources].some((source) => !destinations.has(source))) throw new Error('Move must permute the affected slots.');
    }

    private createSolvedState() {
        return new PuzzleState(
            this,
            this.pieces.map((_, index) => new PlacedPiece(index, 0)),
        );
    }

    private validate() {
        for (const items of [this.faces, this.pieces, this.slots]) {
            if (new Set(items.map((item) => item.id)).size !== items.length || items.some((item) => !item.id)) {
                throw new Error('Definition IDs must be nonempty and unique.');
            }
        }
        if (new Set(this.moves.map((move) => move.notation)).size !== this.moves.length) {
            throw new Error('Move notation must be unique.');
        }
        if (this.pieces.length !== this.slots.length) {
            throw new Error('This simple draft expects one piece for every slot.');
        }

        this.pieces.forEach((piece, index) => {
            const slot = this.slots[index];
            if (piece.kind.id !== slot.kind.id) {
                throw new Error(`Solved piece '${piece.id}' does not fit slot '${slot.id}'.`);
            }
            for (const kind of [piece.kind, slot.kind]) {
                if (!Number.isInteger(kind.orientationCount) || kind.orientationCount < 1) throw new Error('Invalid orientation count.');
            }
            if (piece.kind.orientationCount !== slot.kind.orientationCount) throw new Error('Incompatible piece kind.');
            for (const ids of [piece.stickerFaceIds, slot.surfaceFaceIds]) {
                if (!ids.length || new Set(ids).size !== ids.length || ids.some((id) => !this.faces.some((face) => face.id === id))) {
                    throw new Error('Invalid face references.');
                }
            }
        });
        this.moves.forEach((move) => this.validateMove(move));
    }
}

export function mod(value: number, divisor: number) {
    const result = value % divisor;
    return result < 0 ? result + divisor : result;
}
