# Guide authoring kit

This development CLI generates setups for exact canonical 3x3 states. It does not change guide content or depend on
React. A half turn counts as one move (HTM).

## Commands

```powershell
node --import tsx tools/guide-kit/cli.ts setup --moves "R U F R'"
node --import tsx tools/guide-kit/cli.ts setup --moves "R U F R'" --solver optimal --time-ms 10000
node --import tsx tools/guide-kit/cli.ts setup --state state.json
node --import tsx tools/guide-kit/cli.ts bridge --moves "R U" --to "F D"
node --import tsx tools/guide-kit/cli.ts solve --moves "R U F" --json
```

`npm run guide-kit -- <arguments>` is also available. Direct Node invocation avoids argument-forwarding differences
between npm shell wrappers on Windows.

- `setup` starts from solved, applies the complete input sequence, and generates a replacement setup for that exact
  state. Append your tutorial partial solution to your scramble in `--moves` to prepare a later phase.
- `bridge` finds moves from the input state to the target, supplied as `--to` moves or `--to-state` JSON.
- `solve` finds moves from the input state to solved.

Input moves use canonical face names, not a guide holding frame. Only `U R F D L B`, primes, and half turns are
supported here. Output setups can be pasted after `> #` in a guide using the default `U F` holding frame. A guide with
another holding frame must translate these moves before pasting them.

## State files

```json
{
  "cp": [0, 1, 2, 3, 4, 5, 6, 7],
  "co": [0, 0, 0, 0, 0, 0, 0, 0],
  "ep": [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  "eo": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
}
```

Each permutation entry names the piece occupying that slot. Corner order is `URF UFL ULB UBR DFR DLF DBL DRB`;
edge order is `UR UF UL UB DR DF DL DB FR FL BL BR`. Orientations match the model's reference-face convention.
Impossible parity, corner twists, edge flips, and moved centers are rejected before search.

## Solvers and budgets

`KociembaSolver` wraps the MIT-licensed [cubejs two-phase engine](https://github.com/ldez/cubejs). Its initialization and
search are synchronous. The CLI runs it in a child process so a hard deadline can terminate it. `--time-ms` includes
initialization for this engine. A future browser adapter should host it in a Web Worker.

`OptimalSolver` performs complete IDA* search with corner-orientation, edge-orientation, and individual-piece distance
tables. Their maximum is an admissible lower bound. It prunes redundant same-face and commuting opposite-face turns,
yields periodically, supports cancellation, and proves HTM optimality when completed. These initial tables are small;
this is not yet a high-performance optimal solver for arbitrary random cubes.

For sequence inputs, the CLI supplies a known inverse sequence as an incumbent to either solver, retaining it if the
new candidate is longer. For explicit states in optimal mode it obtains an
incumbent with Kociemba first. The optimal search budget starts after that preparation; the CLI's outer deadline also
covers preparation with five seconds of additional allowance. If search times out, it retains the verified incumbent,
which may be no shorter than the input. `optimal: false` means shortest length has not been proved. `moves: null` means
no sequence is available. Search timings exclude CLI startup and, for optimal mode, incumbent preparation.

No length improvement is guaranteed on timeout. Results are replayed against the full application model before setup
or bridge output is accepted. Exit code 2 means no solution within the budget; exit code 1 means invalid input or a
process failure/deadline. `--json` produces machine-readable results on successful requests.

## Ownership

- `src/solvers/solver.ts`: reusable solver interface, options, and result contract.
- `src/solvers/rubik3Adapter.ts`: application state conversion and physical validity checks.
- `src/solvers/KociembaSolver.ts`: external engine integration.
- `src/solvers/OptimalSolver.ts` and `optimalTables.ts`: bounded optimal search and reusable lookup tables.
- `src/features/guideAuthoring/GuideAuthoringService.ts`: setup generation, shortening, bridging, and exact verification.
- `tools/guide-kit/`: CLI arguments, state-file loading, process lifetime, and output. No solving rules live here.

Check the CLI and its imported modules with `npx tsc --noEmit -p tools/guide-kit/tsconfig.json`.
