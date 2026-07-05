import { useEffect, useMemo, useState } from 'react';
import { NavLink } from 'react-router';
import {
  PuzzleFamily,
  type Puzzle,
  type PuzzleState,
  createRubik3Puzzle,
  createSkewbPuzzle,
} from '../../domain/model';
import { PuzzleScene } from '../../presentation/procedural/PuzzleScene';
import {
  rubik3ViewDefinition,
  skewbViewDefinition,
} from '../../presentation/procedural/proceduralViewDefinitions';
import type { PuzzleViewDefinition } from '../../presentation/puzzleViewDefinition';

type PuzzleWorkbenchProps = {
  readonly mode: 'guide' | 'sandbox';
};

type PuzzleRuntime = {
  readonly puzzle: Puzzle;
  readonly viewDefinition: PuzzleViewDefinition;
};

function createRuntime(family: PuzzleFamily): PuzzleRuntime {
  if (family === PuzzleFamily.Skewb) {
    return {
      puzzle: createSkewbPuzzle(),
      viewDefinition: skewbViewDefinition,
    };
  }

  return {
    puzzle: createRubik3Puzzle(),
    viewDefinition: rubik3ViewDefinition,
  };
}

export function PuzzleWorkbench({ mode }: PuzzleWorkbenchProps) {
  const [family, setFamily] = useState<PuzzleFamily>(PuzzleFamily.Rubik3);
  const runtime = useMemo(() => createRuntime(family), [family]);
  const [state, setState] = useState<PuzzleState>(runtime.puzzle.solvedState);
  const [activeMoveNotation, setActiveMoveNotation] = useState<string | undefined>();

  useEffect(() => {
    setState(runtime.puzzle.solvedState);
    setActiveMoveNotation(undefined);
  }, [runtime]);

  function applyMove(notation: string) {
    setState((currentState) => currentState.apply(currentState.puzzle.getMove(notation)));
    setActiveMoveNotation(notation);
  }

  function reset() {
    setState(runtime.puzzle.solvedState);
    setActiveMoveNotation(undefined);
  }

  return (
    <main className="app-shell">
      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Cubetorial {mode}</p>
            <h1>{mode === 'guide' ? 'Guide player boundary test' : 'Sandbox boundary test'}</h1>
          </div>
          <div className="topbar-actions">
            <NavLink to="/">Main menu</NavLink>
            <select
              aria-label="Puzzle family"
              value={family}
              onChange={(event) => setFamily(event.target.value as PuzzleFamily)}
            >
              <option value={PuzzleFamily.Rubik3}>3x3</option>
              <option value={PuzzleFamily.Skewb}>Skewb</option>
            </select>
          </div>
        </header>

        <section className="content-grid">
          <aside className="guide-panel">
            <div>
              <p className="panel-label">{mode === 'guide' ? 'Guide block' : 'Sandbox'}</p>
              <h2>Move execution smoke test</h2>
              <p>
                This proves the route surface can coordinate puzzle state and procedural
                presentation without merging those layers.
              </p>
            </div>

            <div className="state-card">
              <span>Current puzzle</span>
              <strong>{runtime.puzzle.id}</strong>
            </div>
            <div className="state-card">
              <span>Status</span>
              <strong>{state.isSolved() ? 'Solved' : 'Changed'}</strong>
            </div>
            <div className="state-card">
              <span>Active move</span>
              <strong>{activeMoveNotation ?? 'None'}</strong>
            </div>
          </aside>

          <section className="scene-panel" aria-label="Procedural puzzle view">
            <PuzzleScene state={state} activeMoveNotation={activeMoveNotation} />
          </section>

          <section className="controls-panel" aria-label="Puzzle controls">
            <div className="move-grid">
              {runtime.viewDefinition.moves.map((move) => (
                <button
                  key={move.moveNotation}
                  className={activeMoveNotation === move.moveNotation ? 'active' : undefined}
                  onClick={() => applyMove(move.moveNotation)}
                  type="button"
                >
                  <span>{move.moveNotation}</span>
                  <small>{move.title}</small>
                </button>
              ))}
            </div>
            <button className="secondary-action" onClick={reset} type="button">
              Reset
            </button>
          </section>
        </section>
      </section>
    </main>
  );
}
