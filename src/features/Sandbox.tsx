import { ArrowLeft, Redo2, RotateCcw, Shuffle, Undo2 } from 'lucide-react';
import { useMemo, useSyncExternalStore } from 'react';
import { Link } from 'react-router';
import { IconButton } from '../components/IconButton';
import PuzzleViewer from '../components/PuzzleViewer';
import { resolveMove } from '../domain/model/sequence';
import type { PuzzleEntry } from './puzzleCatalog';
import { PuzzleSession } from './puzzleSession';

export function Sandbox({entry}: { entry: PuzzleEntry }) {
    const session = useMemo(() => new PuzzleSession(entry.create()), [entry]);
    const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot);
    const busy = !!snapshot.transition;
    return <main className="player-shell">
        <header className="page-header"><Link className="back-link" to="/sandbox"><ArrowLeft size={20}/>Puzzles</Link>
            <h1>{entry.name}</h1><span className="mode-label">Sandbox</span></header>
        <div className="sandbox-layout">
            <PuzzleViewer session={session} definition={entry.view}/>
            <section className="sandbox-controls" aria-label="Puzzle controls">
                <div className="control-heading"><h2>Moves</h2><span className="status"
                                                                     role="status">{busy ? 'Turning' : snapshot.state.isSolved() ? 'Solved' : 'Scrambled'}</span>
                </div>
                <div className="move-grid">{entry.view.moves.map((move) => <div className="move-pair"
                                                                                key={move.moveNotation}>
                    {[move.moveNotation, `${move.moveNotation}'`].map((notation) => <button key={notation}
                                                                                            disabled={busy}
                                                                                            title={notation.endsWith('\'') ? `${move.title} inverse` : move.title}
                                                                                            onClick={() => void session.play(resolveMove(session.puzzle, notation))}>{notation}</button>)}
                </div>)}</div>
                <div className="toolbar">
                    <IconButton label="Undo" disabled={busy || !snapshot.canUndo}
                                onClick={() => void session.undo()}><Undo2/></IconButton>
                    <IconButton label="Redo" disabled={busy || !snapshot.canRedo}
                                onClick={() => void session.redo()}><Redo2/></IconButton>
                    <IconButton label="Scramble" disabled={busy}
                                onClick={() => session.scramble()}><Shuffle/></IconButton>
                    <IconButton label="Reset puzzle" onClick={() => session.reset()}><RotateCcw/></IconButton>
                </div>
            </section>
        </div>
    </main>;
}
