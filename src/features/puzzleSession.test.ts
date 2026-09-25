import { expect, it } from 'vitest';
import { createRubik3Puzzle } from '../domain/model';
import { resolveMove } from '../domain/model/sequence';
import { PuzzleSession } from './puzzleSession';

it('commits atomically, pauses, and supports undo/redo', async () => {
    const session = new PuzzleSession(createRubik3Puzzle());
    const playing = session.play(resolveMove(session.puzzle, 'R'));
    session.tick(0.1);
    expect(session.getSnapshot().state.isSolved()).toBe(true);
    session.pause(true);
    const progress = session.getSnapshot().transition?.progress;
    session.tick(10);
    expect(session.getSnapshot().transition?.progress).toBe(progress);
    session.pause(false);
    session.tick(1);
    expect(await playing).toBe(true);
    expect(session.getSnapshot().canUndo).toBe(true);
    const undo = session.undo();
    session.tick(1);
    await undo;
    expect(session.getSnapshot().state.isSolved()).toBe(true);
    const redo = session.redo();
    session.tick(1);
    await redo;
    expect(session.getSnapshot().state.isSolved()).toBe(false);
});

it('cancels active work on reset and rejects conflicting input', async () => {
    const session = new PuzzleSession(createRubik3Puzzle());
    const pending = session.play(resolveMove(session.puzzle, 'R'));
    expect(await session.play(resolveMove(session.puzzle, 'U'))).toBe(false);
    session.reset();
    expect(await pending).toBe(false);
    session.tick(1);
    expect(session.getSnapshot().state.isSolved()).toBe(true);
    expect(session.getSnapshot().canUndo).toBe(false);
});
