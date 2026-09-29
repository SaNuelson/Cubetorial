import { Component, type ReactNode } from 'react';
import type { PuzzleSession } from '../features/puzzleSession';
import { PuzzleScene } from '../presentation/procedural/PuzzleScene';
import type { PuzzleViewDefinition } from '../presentation/puzzleViewDefinition';
import type { PuzzleViewState } from '../presentation/puzzleViewState';

class CanvasBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
    state = {failed: false};

    static getDerivedStateFromError() {
        return {failed: true};
    }

    render() {
        return this.state.failed ? <p role="alert">The 3D view could not start. Check that WebGL is enabled, then
            reload.</p> : this.props.children;
    }
}

export default function PuzzleViewer(props: {
    session: PuzzleSession;
    definition: PuzzleViewDefinition;
    viewState?: PuzzleViewState;
    viewKey?: string
}) {
    return <div className="puzzle-view" aria-label="Interactive puzzle view">
        <CanvasBoundary>
            <PuzzleScene {...props} />
        </CanvasBoundary>
    </div>;
}
