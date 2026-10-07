import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { IconButton } from '../../components/IconButton';
import type { GuideController } from './guideController';

type PlaybackControlsProps = {
    controller: GuideController;
    snapshot: ReturnType<GuideController['getSnapshot']>;
    onNavigate: (blockIndex: number) => void;
};

export function PlaybackControls({controller, snapshot, onNavigate}: PlaybackControlsProps) {
    const actionCount = controller.blocks[snapshot.block].moves.length;
    const blockCount = controller.blocks.length;
    const canGoBack = snapshot.action > 0 || snapshot.busy;
    const canGoForward = !snapshot.busy && snapshot.action < actionCount;

    function togglePlayback() {
        if (snapshot.playing) {
            controller.pause();
        } else {
            controller.play();
        }
    }

    return (
        <div className="playback">
            <div className="toolbar">
                <IconButton
                    label="Previous block"
                    disabled={snapshot.block === 0}
                    onClick={() => onNavigate(snapshot.block - 1)}
                >
                    <SkipBack/>
                </IconButton>
                <IconButton
                    label="Previous action"
                    disabled={!canGoBack}
                    onClick={() => void controller.previous()}
                >
                    <ChevronLeft/>
                </IconButton>
                <IconButton
                    label={snapshot.playing ? 'Pause' : 'Play'}
                    onClick={togglePlayback}
                >
                    {snapshot.playing ? <Pause/> : <Play/>}
                </IconButton>
                <IconButton
                    label="Next action"
                    disabled={!canGoForward}
                    onClick={() => void controller.next()}
                >
                    <ChevronRight/>
                </IconButton>
                <IconButton
                    label="Next block"
                    disabled={snapshot.block === blockCount - 1}
                    onClick={() => onNavigate(snapshot.block + 1)}
                >
                    <SkipForward/>
                </IconButton>
                <IconButton label="Replay block" onClick={() => controller.replay()}>
                    <RotateCcw/>
                </IconButton>
            </div>

            <span className="playback-position" role="status">
                Block {snapshot.block + 1} of {blockCount} · Action {snapshot.action} of {actionCount}
            </span>
        </div>
    );
}
