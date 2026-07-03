export class Face {
  constructor(
    public readonly id: string,
    public readonly displayName: string,
  ) {}
}

export class PieceKind {
  constructor(
    public readonly id: string,
    public readonly orientationCount: number,
  ) {}
}

export class Piece {
  constructor(
    public readonly id: string,
    public readonly kind: PieceKind,
    public readonly stickerFaceIds: readonly string[],
  ) {}
}

export class PieceSlot {
  constructor(
    public readonly id: string,
    public readonly kind: PieceKind,
    public readonly surfaceFaceIds: readonly string[],
  ) {}
}

export class PlacedPiece {
  constructor(
    public readonly pieceIndex: number,
    public readonly orientation: number,
  ) {}
}

export class SlotMove {
  constructor(
    public readonly sourceSlotIndex: number,
    public readonly destinationSlotIndex: number,
    public readonly orientationDelta: number,
  ) {}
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
  }

  get piecesBySlot() {
    return this.piecesBySlotInternal;
  }

  getPieceInSlot(slotIndex: number) {
    return this.piecesBySlotInternal[slotIndex];
  }

  apply(move: PuzzleMove) {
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
  private readonly slotIndexById: ReadonlyMap<string, number>;
  private readonly moveByNotation: ReadonlyMap<string, PuzzleMove>;

  public readonly solvedState: PuzzleState;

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

  private createSolvedState() {
    return new PuzzleState(
      this,
      this.pieces.map((_, index) => new PlacedPiece(index, 0)),
    );
  }

  private validate() {
    if (this.pieces.length !== this.slots.length) {
      throw new Error('This simple draft expects one piece for every slot.');
    }

    this.pieces.forEach((piece, index) => {
      const slot = this.slots[index];
      if (piece.kind.id !== slot.kind.id) {
        throw new Error(`Solved piece '${piece.id}' does not fit slot '${slot.id}'.`);
      }
    });
  }
}

export function mod(value: number, divisor: number) {
  const result = value % divisor;
  return result < 0 ? result + divisor : result;
}
