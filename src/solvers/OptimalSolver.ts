import type { PuzzleState } from '../domain/model';
import { applySequence } from '../domain/model/sequence';
import { toCubieState } from './rubik3Adapter';
import { applyCompact, getSearchTables, lowerBound, moveNames, pack } from './optimalTables';
import type { Solver, SolveOptions, SolveResult, SearchProgress } from './solver';
import { preparePieceGroupTables, pieceGroupPresets, normalizeGroup, type PieceGroup } from './pieceGroupTables';

export type OptimalSolverConfiguration = {pieceGroups?: readonly PieceGroup[]};

export class OptimalSolver implements Solver {
    readonly name = 'optimal';
    private readonly pieceGroups: readonly PieceGroup[];

    constructor(configuration: OptimalSolverConfiguration = {}) {
        this.pieceGroups = (configuration.pieceGroups ?? pieceGroupPresets['middle-edges']).map((group) => {
            const normalized = normalizeGroup(group);
            return {pieces: normalized.pieces, orientation: normalized.orientation};
        });
    }

    async solve(state: PuzzleState, options: SolveOptions = {}): Promise<SolveResult> {
        const started = performance.now();
        const initial = pack(toCubieState(state));
        if (state.isSolved()) return {moves: [], optimal: true, termination: 'completed', metric: 'HTM', elapsedMs: performance.now() - started, nodes: 0};
        const limit = options.timeLimitMs ?? 10_000;
        if (!Number.isFinite(limit) || limit < 0) throw new Error('Time limit must be a nonnegative finite number.');
        if (options.incumbent && !applySequence(state, options.incumbent.join(' ')).isSolved()) throw new Error('Invalid incumbent solution.');
        let best = options.incumbent ? [...options.incumbent] : null;
        let termination: SolveResult['termination'] = 'completed';
        let nodes = 0;
        const tables = getSearchTables();
        const stopped = () => {
            if (options.signal?.aborted) termination = 'cancelled';
            else if (performance.now() - started >= limit) termination = 'timeout';
            return termination !== 'completed';
        };
        const groupTables = await preparePieceGroupTables(this.pieceGroups, tables.moves, stopped);
        if (!groupTables) return {moves: best, optimal: false, termination, metric: 'HTM', elapsedMs: performance.now() - started, nodes};
        const tablePreparationMs = performance.now() - started;
        const heuristic = (state: Uint8Array) => lowerBound(state, tables, groupTables);
        const states = Array.from({length: 21}, () => new Uint8Array(40));
        states[0].set(initial);
        const path: number[] = [];
        const iterations: SearchProgress[] = [];
        let ruledOutThrough = heuristic(initial) - 1;
        let currentBound = 0;
        let iterationStarted = started;
        let iterationStartNodes = 0;
        let lastProgress = started;
        const report = (status: SearchProgress['status']) => {
            const now = performance.now();
            const progress: SearchProgress = {
                depth: currentBound, status, nodes, iterationNodes: nodes - iterationStartNodes,
                elapsedMs: now - started, iterationElapsedMs: now - iterationStarted,
            };
            if (status === 'exhausted' || status === 'found' || status === 'interrupted') iterations.push(progress);
            options.onProgress?.(progress);
            lastProgress = now;
        };
        const finish = (optimal: boolean): SolveResult => ({moves: best, optimal, termination, metric: 'HTM', elapsedMs: performance.now() - started, nodes, ruledOutThrough, iterations,
            tablePreparationMs, patternTables: groupTables.map((table) => ({pieces: table.pieces, orientation: table.orientation, entries: table.distances.length, bytes: table.distances.byteLength})),
        });

        const search = async (depth: number, bound: number, previousFace: number): Promise<boolean> => {
            nodes++;
            if ((nodes & 2047) === 0) {
                if (performance.now() - lastProgress >= 10_000) report('searching');
                await new Promise<void>((resolve) => setTimeout(resolve, 0));
            }
            if (stopped()) return false;
            const current = states[depth];
            if (depth + heuristic(current) > bound) return false;
            if (isSolved(current)) {
                best = path.map((index) => moveNames[index]);
                return true;
            }
            if (depth === bound) return false;
            for (let move = 0; move < moveNames.length; move++) {
                const face = Math.floor(move / 3);
                // Same-face turns combine; opposite-face turns commute, so keep one ordering.
                if (face === previousFace || (face % 3 === previousFace % 3 && face < previousFace)) continue;
                applyCompact(current, states[depth + 1], tables.moves[move]);
                path.push(move);
                if (await search(depth + 1, bound, face)) return true;
                path.pop();
                if (termination !== 'completed') return false;
            }
            return false;
        };

        for (let bound = heuristic(initial); bound <= (best ? Math.min(best.length, 20) : 20); bound++) {
            if (isSolved(initial)) { best = []; return finish(true); }
            if (stopped()) return finish(false);
            currentBound = bound;
            iterationStarted = performance.now();
            iterationStartNodes = nodes;
            report('started');
            if (best && bound === best.length) return finish(true);
            if (await search(0, bound, -1)) { report('found'); return finish(true); }
            if (termination !== 'completed') { report('interrupted'); return finish(false); }
            ruledOutThrough = bound;
            report('exhausted');
        }
        throw new Error('Valid 3x3 state unexpectedly exceeded the 20-move HTM bound.');
    }
}

function isSolved(state: Uint8Array) {
    for (let i = 0; i < 8; i++) if (state[i] !== i || state[8 + i] !== 0) return false;
    for (let i = 0; i < 12; i++) if (state[16 + i] !== i || state[28 + i] !== 0) return false;
    return true;
}
