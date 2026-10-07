import { fork } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import type { KitRequest } from './run';
import type { SolveResult, SearchProgress } from '../../src/solvers/solver';
import type { CubieState } from '../../src/solvers/rubik3Adapter';
import { pieceGroupPresets } from '../../src/solvers/pieceGroupTables';

const help = `Guide authoring kit (canonical 3x3, half-turn metric)

npm run guide-kit -- setup --moves "R U F R'"
npm run guide-kit -- setup --state state.json --solver optimal --time-ms 10000
npm run guide-kit -- bridge --moves "R U" --to "F D"
npm run guide-kit -- solve --moves "R U F"

--state / --to-state: JSON with cp, co, ep, eo arrays (see README).
--time-ms: search budget for optimal; fast solver process deadline for kociemba.
--json: structured result; --solver: kociemba (default) or optimal.
--progress: length-limit timings and search progress on stderr.
--patterns: baseline, middle-edges (default), or all-edges.
--piece-groups: custom groups, e.g. "FR,FL,BR,BL;UR,UF,UL,UB".
--position-only: omit orientations from the configured group tables.
`;

async function main() {
    const {values, positionals} = parseArgs({allowPositionals: true, options: {
        moves: {type: 'string'}, to: {type: 'string'}, state: {type: 'string'}, 'to-state': {type: 'string'},
        solver: {type: 'string', default: 'kociemba'}, 'time-ms': {type: 'string', default: '10000'},
        json: {type: 'boolean'}, progress: {type: 'boolean'}, help: {type: 'boolean'},
        patterns: {type: 'string'}, 'piece-groups': {type: 'string'}, 'position-only': {type: 'boolean'},
    }});
    if (values.help || !positionals.length) { console.log(help); return; }
    const command = positionals[0];
    if (positionals.length !== 1 || !['setup', 'bridge', 'solve'].includes(command)) throw new Error('Expected setup, bridge, or solve.');
    if (!['kociemba', 'optimal'].includes(values.solver!)) throw new Error('Unknown solver.');
    if (values.patterns && values['piece-groups']) throw new Error('Choose --patterns or --piece-groups, not both.');
    if (values.patterns && !Object.prototype.hasOwnProperty.call(pieceGroupPresets, values.patterns)) throw new Error('Unknown pattern preset.');
    if (values.solver !== 'optimal' && (values.patterns || values['piece-groups'] || values['position-only'])) throw new Error('Pattern options require --solver optimal.');
    if (values.moves !== undefined && values.state !== undefined) throw new Error('Use either --moves or --state.');
    if (values.to !== undefined && values['to-state'] !== undefined) throw new Error('Use either --to or --to-state.');
    if (values.moves === undefined && values.state === undefined) throw new Error('Provide --moves or --state.');
    const timeLimitMs = Number(values['time-ms']);
    if (!Number.isFinite(timeLimitMs) || timeLimitMs <= 0) throw new Error('--time-ms must be positive.');
    const read = async (path: string) => JSON.parse(await readFile(path, 'utf8')) as CubieState;
    const request: KitRequest = {
        command: command as KitRequest['command'], solver: values.solver as KitRequest['solver'], timeLimitMs,
        source: values.state ? await read(values.state) : values.moves!,
        target: values['to-state'] ? await read(values['to-state']) : values.to,
        pieceGroups: (values['piece-groups']
            ? values['piece-groups'].split(';').map((group) => ({pieces: group.split(',').map((id) => id.trim())}))
            : pieceGroupPresets[values.patterns ?? 'middle-edges'])
            .map((group) => ({...group, orientation: !values['position-only']})),
    };
    const result = await execute(request, values.progress);
    if (values.json) console.log(JSON.stringify({...result, moveCount: result.moves?.length ?? null}, null, 2));
    else {
        console.log(result.moves?.join(' ') ?? 'No solution found within the budget.');
        console.log(`${result.moves?.length ?? '?'} moves (HTM); ${result.optimal ? 'shortest proven' : 'optimality unproven'}; ${result.termination}; ${Math.round(result.elapsedMs)} ms`);
        if (command === 'setup' && result.moves) console.log(`Markdown: > # ${result.moves.join(' ')}`);
    }
    if (!result.moves) process.exitCode = 2;
}

function execute(request: KitRequest, showProgress = false): Promise<SolveResult> {
    return new Promise((resolve, reject) => {
        const worker = fork(new URL('./worker.ts', import.meta.url), [], {execArgv: ['--import', 'tsx'], stdio: ['ignore', 'inherit', 'inherit', 'ipc']});
        // Optimal search checks its own budget and returns cleanly; this deadline also protects synchronous engines.
        const timer = setTimeout(() => {
            worker.kill();
            reject(new Error('Solver process exceeded its deadline (including initialization). Try a larger --time-ms.'));
        }, request.timeLimitMs + (request.solver === 'optimal' ? 5000 : 0));
        const cleanup = () => clearTimeout(timer);
        worker.on('message', (message: {result?: SolveResult; error?: string; progress?: SearchProgress}) => {
            if (message.progress) {
                if (showProgress) {
                    const entry = message.progress;
                    console.error(`[${(entry.elapsedMs / 1000).toFixed(3)}s] length ${entry.depth}: ${entry.status}; ${(entry.iterationElapsedMs / 1000).toFixed(3)}s; ${entry.iterationNodes.toLocaleString('en-US')} nodes`);
                }
                return;
            }
            cleanup();
            if (message.error) reject(new Error(message.error));
            else if (message.result) resolve(message.result);
        });
        worker.on('error', (error) => {cleanup(); reject(error);});
        worker.on('exit', (code) => {cleanup(); if (code !== 0) reject(new Error(`Solver process exited with code ${code}.`));});
        worker.send(request);
    });
}

main().catch((error) => {console.error((error as Error).message); process.exitCode = 1;});
