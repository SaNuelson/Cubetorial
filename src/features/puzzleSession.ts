import type { Puzzle, PuzzleState } from '../domain/model';
import { invertMove, type ResolvedMove, resolveMove } from '../domain/model/sequence';
import { MOVE_DURATION_SECONDS, type PlaybackRate } from '../playback';

export type Transition = { readonly action: ResolvedMove; readonly progress: number; readonly target: PuzzleState };
export type SessionSnapshot = {
    readonly state: PuzzleState;
    readonly transition?: Transition;
    readonly paused: boolean;
    readonly canUndo: boolean;
    readonly canRedo: boolean;
    readonly playbackRate: PlaybackRate;
};

export class PuzzleSession {
    private listeners = new Set<() => void>();
    private past: ResolvedMove[] = [];
    private future: ResolvedMove[] = [];
    private completion?: (completed: boolean) => void;
    private onCommit?: () => void;
    private snapshot: SessionSnapshot;

    constructor(readonly puzzle: Puzzle) {
        this.snapshot = {
            state: puzzle.solvedState,
            paused: false,
            canUndo: false,
            canRedo: false,
            playbackRate: 1,
        };
    }

    subscribe = (listener: () => void) => {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    };
    getSnapshot = () => this.snapshot;

    replace(state: PuzzleState) {
        if (state.puzzle !== this.puzzle) throw new Error('State belongs to a different puzzle.');
        this.completion?.(false);
        this.completion = undefined;
        this.onCommit = undefined;
        this.past = [];
        this.future = [];
        this.publish({state, transition: undefined, paused: false});
    }

    reset() {
        this.replace(this.puzzle.solvedState);
    }

    pause(paused: boolean) {
        this.publish({paused});
    }

    setPlaybackRate(playbackRate: PlaybackRate) {
        this.publish({playbackRate});
    }

    play(action: ResolvedMove, record = true): Promise<boolean> {
        return this.start(action, () => {
            if (record) {
                this.past.push(action);
                this.future = [];
            }
        });
    }

    tick(seconds: number) {
        const transition = this.snapshot.transition;
        if (!transition || this.snapshot.paused) return;
        const duration = MOVE_DURATION_SECONDS * Math.abs(transition.action.turns);
        const progress = Math.min(1, transition.progress + seconds * this.snapshot.playbackRate / duration);
        if (progress < 1) {
            this.publish({transition: {...transition, progress}});
            return;
        }
        const complete = this.completion;
        this.completion = undefined;
        this.onCommit?.();
        this.onCommit = undefined;
        this.publish({state: transition.target, transition: undefined});
        complete?.(true);
    }

    undo() {
        const action = this.past[this.past.length - 1];
        if (!action) return Promise.resolve(false);
        return this.start({...action, turns: -action.turns, move: invertMove(action.move)}, () => {
            this.past.pop();
            this.future.push(action);
        });
    }

    redo() {
        const action = this.future[this.future.length - 1];
        if (!action) return Promise.resolve(false);
        return this.start(action, () => {
            this.future.pop();
            this.past.push(action);
        });
    }

    scramble() {
        if (this.snapshot.transition) return;
        let state = this.puzzle.solvedState;
        let previous = '';
        for (let i = 0; i < 20; i++) {
            const choices = this.puzzle.moves.filter((move) => move.notation !== previous);
            previous = choices[Math.floor(Math.random() * choices.length)].notation;
            state = state.apply(resolveMove(this.puzzle, previous + (Math.random() < 0.5 ? '\'' : '')).move);
        }
        this.replace(state);
    }

    private publish(update: Partial<SessionSnapshot>) {
        this.snapshot = {...this.snapshot, ...update, canUndo: !!this.past.length, canRedo: !!this.future.length};
        this.listeners.forEach((listener) => listener());
    }

    private start(action: ResolvedMove, commit: () => void): Promise<boolean> {
        if (this.snapshot.transition) return Promise.resolve(false);
        const target = this.snapshot.state.apply(action.move);
        this.onCommit = commit;
        return new Promise((resolve) => {
            this.completion = resolve;
            this.publish({transition: {action, target, progress: 0}, paused: false});
        });
    }
}
