import type { ViewEffects } from '../../presentation/viewEffects';
import { PuzzleSession } from '../puzzleSession';
import type { CompiledBlock } from './compileGuide';

type Snapshot = {
    block: number;
    action: number;
    playing: boolean;
    busy: boolean;
    effects: ViewEffects;
    revision: number;
};

export class GuideController {
    private listeners = new Set<() => void>();
    private generation = 0;
    private snapshot: Snapshot;
    private pending?: Promise<void>;

    constructor(readonly session: PuzzleSession, readonly blocks: CompiledBlock[]) {
        this.snapshot = {
            block: 0,
            action: 0,
            playing: false,
            busy: false,
            effects: blocks[0].boundaries[0].effects,
            revision: 0,
        };
        session.replace(blocks[0].boundaries[0].state);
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
            effects: boundary.effects,
            revision: this.snapshot.revision + 1,
        });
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

    previous() {
        this.seek(this.snapshot.block, this.snapshot.action - 1);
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

    private hasNextAction() {
        const block = this.blocks[this.snapshot.block];
        return this.snapshot.action < block.moves.length;
    }

    private async executeAction(blockIndex: number, actionIndex: number, generation: number) {
        const block = this.blocks[blockIndex];
        const move = block.moves[actionIndex];

        if (move) {
            await this.session.play(move, false);
        } else {
            // Visual-only actions still yield so next() can register its pending promise.
            await Promise.resolve();
        }

        if (generation !== this.generation) {
            return;
        }

        const boundary = block.boundaries[actionIndex + 1];
        this.pending = undefined;
        this.publish({
            action: actionIndex + 1,
            busy: false,
            effects: boundary.effects,
        });
    }
}
