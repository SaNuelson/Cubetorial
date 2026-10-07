import { createRubik3Puzzle } from '../../src/domain/model';
import { applySequence } from '../../src/domain/model/sequence';
import { GuideAuthoringService, inverseSequence } from '../../src/features/guideAuthoring/GuideAuthoringService';
import { KociembaSolver } from '../../src/solvers/KociembaSolver';
import { OptimalSolver } from '../../src/solvers/OptimalSolver';
import type { PieceGroup } from '../../src/solvers/pieceGroupTables';
import { fromCubieState, type CubieState } from '../../src/solvers/rubik3Adapter';
import type { SolveResult, SolveOptions } from '../../src/solvers/solver';

export type KitRequest = {
    command: 'setup' | 'bridge' | 'solve';
    solver: 'kociemba' | 'optimal';
    source: string | CubieState;
    target?: string | CubieState;
    timeLimitMs: number;
    pieceGroups?: readonly PieceGroup[];
};

export async function run(request: KitRequest, onProgress?: SolveOptions['onProgress']): Promise<SolveResult> {
    const puzzle = createRubik3Puzzle();
    const read = (input: string | CubieState) => typeof input === 'string'
        ? applySequence(puzzle.solvedState, input) : fromCubieState(puzzle, input);
    const source = read(request.source);
    const target = request.target === undefined ? undefined : read(request.target);
    const solver = request.solver === 'optimal' ? new OptimalSolver({pieceGroups: request.pieceGroups}) : new KociembaSolver();
    const service = new GuideAuthoringService(solver);
    const options: SolveOptions = {timeLimitMs: request.timeLimitMs, onProgress};
    if (typeof request.source === 'string' && (!target || typeof request.target === 'string')) {
        options.incumbent = [...inverseSequence(request.source.trim().split(/\s+/).filter(Boolean)),
            ...(target ? (request.target as string).trim().split(/\s+/).filter(Boolean) : [])];
    } else if (request.solver === 'optimal') {
        const fast = new KociembaSolver();
        const result = target ? await new GuideAuthoringService(fast).bridge(source, target) : await fast.solve(source);
        if (result.moves) options.incumbent = result.moves;
    }
    if (request.command === 'bridge') {
        if (!target) throw new Error('Bridge requires --to or --to-state.');
        return service.bridge(source, target, options);
    }
    if (request.command === 'solve') return solver.solve(source, options);
    return service.generateSetup(source, options);
}
