import type { PuzzleState } from '../domain/model';
import { applySequence } from '../domain/model/sequence';
import { toCubieState } from './rubik3Adapter';
import type { Solver, SolveOptions, SolveResult } from './solver';

let initialized = false;

export class KociembaSolver implements Solver {
    readonly name = 'kociemba';

    async solve(state: PuzzleState, options: SolveOptions = {}): Promise<SolveResult> {
        const started = performance.now();
        const cubies = toCubieState(state);
        if (options.incumbent && !applySequence(state, options.incumbent.join(' ')).isSolved()) throw new Error('Invalid incumbent solution.');
        if (options.signal?.aborted) return {moves: null, optimal: false, termination: 'cancelled', metric: 'HTM', elapsedMs: 0};
        if (state.isSolved()) return {moves: [], optimal: true, termination: 'completed', metric: 'HTM', elapsedMs: 0};
        const {default: Cube} = await import('cubejs');
        await import('cubejs/lib/solve');
        if (!initialized) {
            Cube.initSolver();
            initialized = true;
        }
        // cubejs is synchronous. Hosts must use a worker/process for a hard deadline or cancellation.
        let moves = new Cube({...cubies, center: [0, 1, 2, 3, 4, 5]}).solve().trim().split(/\s+/).filter(Boolean);
        if (options.incumbent && options.incumbent.length < moves.length) moves = [...options.incumbent];
        if (!applySequence(state, moves.join(' ')).isSolved()) throw new Error('Two-phase solver returned an invalid solution.');
        return {moves, optimal: false, termination: 'completed', metric: 'HTM', elapsedMs: performance.now() - started};
    }
}
