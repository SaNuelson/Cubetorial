import type { PuzzleState } from '../../domain/model';
import { invertMove, type ResolvedMove } from '../../domain/model/sequence';
import type { PuzzleViewState } from '../../presentation/puzzleViewState';
import { FOCUS_DURATION_SECONDS, VISUAL_ACTION_DURATION_SECONDS } from '../../playback';
import { PuzzleSession } from '../puzzleSession';
import type { CompiledBlock } from './compileGuide';

type Snapshot = {
    block: number;
    action: number;
    playing: boolean;
    busy: boolean;
    viewState: PuzzleViewState;
    revision: number;
};

type Delay = (seconds: number) => Promise<void>;

export class GuideController {
    private listeners = new Set<() => void>();
    private generation = 0;
    private snapshot: Snapshot;
    private pending?: Promise<void>;

    constructor(
        readonly session: PuzzleSession,
        readonly blocks: CompiledBlock[],
        private readonly delay: Delay = wait,
    ) {
        const initialAction = leadingHiddenPresentationActions(blocks[0]);
        const initialBoundary = blocks[0].boundaries[initialAction];
        this.snapshot = {
            block: 0,
            action: initialAction,
            playing: false,
            busy: false,
            viewState: initialBoundary.viewState,
            revision: 0,
        };
        session.replace(initialBoundary.state);
    }

    subscribe = (listener: () => void) => {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    };

    getSnapshot = () => this.snapshot;

    seek(block: number, action = 0) {
        // An awaited animation may finish after navigation. Its generation must not publish.
        this.generation++;

        const nextBlock = Math.max(0, Math.min(this.blocks.length - 1, block));
        const nextAction = Math.max(0, Math.min(this.blocks[nextBlock].moves.length, action));
        const boundary = this.blocks[nextBlock].boundaries[nextAction];

        this.pending = undefined;
        this.session.replace(boundary.state);
        this.publish({
            block: nextBlock,
            action: nextAction,
            playing: false,
            busy: false,
            viewState: boundary.viewState,
            revision: this.snapshot.revision + 1,
        });
    }

    navigate(block: number, autoPlay = true): Promise<void> {
        const target = Math.max(0, Math.min(this.blocks.length - 1, block));
        if (target >= this.snapshot.block) {
            this.seek(target, autoPlay ? 0 : leadingHiddenPresentationActions(this.blocks[target]));
            if (autoPlay) this.play();
            return Promise.resolve();
        }

        return this.navigateBackward(target);
    }

    pause() {
        this.publish({playing: false});
        this.session.pause(true);
    }

    play() {
        if (this.snapshot.playing) {
            return;
        }

        if (!this.hasNextAction()) {
            this.seek(this.snapshot.block);
        }

        this.publish({playing: true});
        this.session.pause(false);
        void this.run(this.generation);
    }

    next(): Promise<void> {
        if (this.pending) {
            this.session.pause(false);
            return this.pending;
        }

        if (!this.hasNextAction()) {
            return Promise.resolve();
        }

        const {block, action} = this.snapshot;
        const generation = this.generation;
        this.publish({busy: true});
        this.pending = this.executeAction(block, action, generation);
        return this.pending;
    }

    previous(): Promise<void> {
        const {block, action} = this.snapshot;
        if (action === 0) {
            this.seek(block, 0);
            return Promise.resolve();
        }

        const generation = ++this.generation;
        const previousAction = action - 1;
        const destination = this.blocks[block].boundaries[previousAction];
        // Cancel unfinished playback at its committed boundary before reversing an action.
        this.pending = undefined;
        this.session.replace(this.blocks[block].boundaries[action].state);
        this.publish({
            action: previousAction,
            playing: false,
            busy: true,
            viewState: destination.viewState,
            revision: this.snapshot.revision + 1,
        });
        this.pending = this.executePreviousAction(block, previousAction, generation);
        return this.pending;
    }

    replay() {
        this.seek(this.snapshot.block);
        this.play();
    }

    dispose() {
        this.generation++;
        this.session.reset();
        this.listeners.clear();
    }

    private publish(update: Partial<Snapshot>) {
        this.snapshot = {...this.snapshot, ...update};
        this.listeners.forEach((listener) => listener());
    }

    private async run(generation: number) {
        while (
            generation === this.generation &&
            this.snapshot.playing &&
            this.hasNextAction()
        ) {
            await this.next();
        }

        if (generation === this.generation) {
            this.publish({playing: false});
        }
    }

    private async navigateBackward(targetBlock: number) {
        this.generation++;
        const generation = this.generation;
        let blockIndex = this.snapshot.block;
        let actionIndex = this.snapshot.action;
        const destination = this.blocks[targetBlock];
        const destinationAction = destination.moves.length;
        const destinationBoundary = destination.boundaries[destinationAction];

        // Cancel an action in flight at its last committed boundary.
        const currentBoundary = this.blocks[blockIndex].boundaries[actionIndex];
        this.pending = undefined;
        this.session.replace(currentBoundary.state);
        this.publish({
            block: targetBlock,
            action: destinationAction,
            playing: false,
            busy: true,
            viewState: destinationBoundary.viewState,
            revision: this.snapshot.revision + 1,
        });

        while (blockIndex > targetBlock && generation === this.generation) {
            const block = this.blocks[blockIndex];
            while (actionIndex > 0 && generation === this.generation) {
                const previousAction = actionIndex - 1;
                const move = block.moves[previousAction];
                if (move) {
                    await this.session.play(reverseMove(move), false);
                }
                if (generation !== this.generation) return;

                actionIndex = previousAction;
            }

            const previousBlock = this.blocks[blockIndex - 1];
            const previousAction = previousBlock.moves.length;
            const previousBoundary = previousBlock.boundaries[previousAction];

            // Guide setup directives can create a discontinuity with no move to animate.
            if (!sameState(this.session.getSnapshot().state, previousBoundary.state)) {
                this.session.replace(previousBoundary.state);
            }

            blockIndex--;
            actionIndex = previousAction;
        }

        if (generation === this.generation) {
            this.publish({busy: false});
        }
    }

    private hasNextAction() {
        const block = this.blocks[this.snapshot.block];
        return this.snapshot.action < block.moves.length;
    }

    private async executePreviousAction(blockIndex: number, actionIndex: number, generation: number) {
        const block = this.blocks[blockIndex];
        const move = block.moves[actionIndex];
        if (move) {
            await this.session.play(reverseMove(move), false);
        } else {
            const action = block.block.actions[actionIndex];
            const duration = action.kind === 'focus' || action.kind === 'hold' || (action.kind === 'move' && /^[xyz]/.test(action.notation))
                ? FOCUS_DURATION_SECONDS
                : VISUAL_ACTION_DURATION_SECONDS;
            await this.delay(duration / this.session.getSnapshot().playbackRate);
        }
        if (generation !== this.generation) return;
        this.pending = undefined;
        this.publish({busy: false});
    }

    private async executeAction(blockIndex: number, actionIndex: number, generation: number) {
        const block = this.blocks[blockIndex];
        const move = block.moves[actionIndex];
        const action = block.block.actions[actionIndex];
        const boundary = block.boundaries[actionIndex + 1];

        if (move) {
            await this.session.play(move, false);
        } else {
            // Apply visual effects before waiting so the authored action remains visible on screen.
            this.publish({viewState: boundary.viewState});
            const duration = action.kind === 'focus' || action.kind === 'hold' || (action.kind === 'move' && /^[xyz]/.test(action.notation))
                ? FOCUS_DURATION_SECONDS
                : VISUAL_ACTION_DURATION_SECONDS;
            await this.delay(duration / this.session.getSnapshot().playbackRate);
        }

        if (generation !== this.generation) {
            return;
        }

        this.pending = undefined;
        this.publish({
            action: actionIndex + 1,
            busy: false,
            viewState: boundary.viewState,
        });
    }
}

function leadingHiddenPresentationActions(block: CompiledBlock) {
    let count = 0;
    for (const action of block.block.actions) {
        if (action.label !== '' || action.kind === 'move') break;
        count++;
    }
    return count;
}

function wait(seconds: number) {
    return new Promise<void>((resolve) => setTimeout(resolve, seconds * 1000));
}

function reverseMove(move: ResolvedMove): ResolvedMove {
    return {
        base: move.base,
        turns: -move.turns,
        move: invertMove(move.move),
    };
}

function sameState(left: PuzzleState, right: PuzzleState) {
    return left.piecesBySlot.every((piece, index) => {
        const other = right.piecesBySlot[index];
        return piece.pieceIndex === other.pieceIndex && piece.orientation === other.orientation;
    });
}
