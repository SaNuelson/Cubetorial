import type { PuzzleFamily } from '../domain/model';

export type Vec3 = readonly [number, number, number];

export type PuzzleMoveViewDefinition = {
    readonly moveNotation: string;
    readonly title: string;
    readonly localPivot: Vec3;
    readonly localAxis: Vec3;
    readonly angleDegrees: number;
};

export type PuzzleViewDefinition = {
    readonly family: PuzzleFamily;
    readonly moves: readonly PuzzleMoveViewDefinition[];
    readonly cubieSize?: number;
    readonly puzzleScale?: number;
};
