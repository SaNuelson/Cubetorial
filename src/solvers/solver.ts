import type { PuzzleState } from '../domain/model';

export type SolveOptions = {
    signal?: AbortSignal;
    timeLimitMs?: number;
    onProgress?: (progress: {depth: number; nodes: number}) => void;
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
};

export interface Solver {
    readonly name: string;
    solve(state: PuzzleState, options?: SolveOptions): Promise<SolveResult>;
}
