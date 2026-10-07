import type { PuzzleState } from '../domain/model';

export type SearchProgress = {
    depth: number;
    status: 'started' | 'searching' | 'exhausted' | 'found' | 'interrupted';
    nodes: number;
    iterationNodes: number;
    elapsedMs: number;
    iterationElapsedMs: number;
};

export type SolveOptions = {
    signal?: AbortSignal;
    timeLimitMs?: number;
    onProgress?: (progress: SearchProgress) => void;
    /** A verified solution used as an upper bound by optimal search. */
    incumbent?: readonly string[];
};

export type SolveResult = {
    moves: readonly string[] | null;
    optimal: boolean;
    termination: 'completed' | 'timeout' | 'cancelled';
    metric: 'HTM';
    elapsedMs: number;
    nodes?: number;
    /** All solution lengths through this limit have been ruled out. */
    ruledOutThrough?: number;
    iterations?: readonly SearchProgress[];
    tablePreparationMs?: number;
    patternTables?: readonly {pieces: readonly string[]; orientation: boolean; entries: number; bytes: number}[];
};

export interface Solver {
    readonly name: string;
    solve(state: PuzzleState, options?: SolveOptions): Promise<SolveResult>;
}
