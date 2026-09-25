import { PuzzleSession } from '../puzzleSession';
import type { CompiledBlock } from './compileGuide';
import type { ViewEffects } from '../../presentation/viewEffects';

type Snapshot = { block: number; action: number; playing: boolean; busy: boolean; effects: ViewEffects; revision: number };
export class GuideController {
  private listeners = new Set<() => void>();
  private generation = 0;
  private snapshot: Snapshot;
  private pending?: Promise<void>;
  constructor(readonly session: PuzzleSession, readonly blocks: CompiledBlock[]) {
    this.snapshot = { block: 0, action: 0, playing: false, busy: false, effects: blocks[0].boundaries[0].effects, revision: 0 };
    session.replace(blocks[0].boundaries[0].state);
  }
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  getSnapshot = () => this.snapshot;
  private publish(update: Partial<Snapshot>) {
    this.snapshot = { ...this.snapshot, ...update }; this.listeners.forEach((listener) => listener());
  }
  seek(block: number, action = 0) {
    this.generation++;
    const nextBlock = Math.max(0, Math.min(this.blocks.length - 1, block));
    const nextAction = Math.max(0, Math.min(this.blocks[nextBlock].moves.length, action));
    const boundary = this.blocks[nextBlock].boundaries[nextAction];
    this.pending = undefined;
    this.session.replace(boundary.state);
    this.publish({ block: nextBlock, action: nextAction, playing: false, busy: false, effects: boundary.effects, revision: this.snapshot.revision + 1 });
  }
  pause() { this.publish({ playing: false }); this.session.pause(true); }
  play() {
    if (this.snapshot.playing) return;
    if (this.snapshot.action >= this.blocks[this.snapshot.block].moves.length) this.seek(this.snapshot.block);
    this.publish({ playing: true }); this.session.pause(false);
    void this.run(this.generation);
  }
  private async run(generation: number) {
    while (generation === this.generation && this.snapshot.playing && this.snapshot.action < this.blocks[this.snapshot.block].moves.length) {
      await this.next();
    }
    if (generation === this.generation) this.publish({ playing: false });
  }
  next(): Promise<void> {
    if (this.pending) { this.session.pause(false); return this.pending; }
    const { block, action } = this.snapshot;
    if (action >= this.blocks[block].moves.length) return Promise.resolve();
    const generation = this.generation;
    const move = this.blocks[block].moves[action];
    this.publish({ busy: true });
    const task = async () => {
      if (move) await this.session.play(move, false);
      else await Promise.resolve();
      if (generation !== this.generation) return;
      const boundary = this.blocks[block].boundaries[action + 1];
      this.pending = undefined;
      this.publish({ action: action + 1, busy: false, effects: boundary.effects });
    };
    this.pending = task();
    return this.pending;
  }
  previous() { this.seek(this.snapshot.block, this.snapshot.action - 1); }
  replay() { this.seek(this.snapshot.block); this.play(); }
  dispose() { this.generation++; this.session.reset(); this.listeners.clear(); }
}
