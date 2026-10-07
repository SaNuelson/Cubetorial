import { expect, it, vi } from 'vitest';
import { exportGuide, parseGuide, parseSelector } from '../../domain/guides/markdown';
import { guideBlocks, isGuideSection } from '../../domain/guides/types';
import { createRubik3Puzzle } from '../../domain/model';
import { applySequence } from '../../domain/model/sequence';
import { puzzleCatalog } from '../puzzleCatalog';
import { PuzzleSession } from '../puzzleSession';
import { compileGuide, resolveSelector } from './compileGuide';
import { guideCatalog } from './guideCatalog';
import { GuideController } from './guideController';

const fixture = `---
guideId: beginner-3x3
family: Rubik3
---
# Beginner Method
Learn the basics.
## White Cross
### Insert Edge
Put the edge in place with \`move F\`, then \`show UF:U\`.
> # R U R'
`;

it('ports the Unity parser fixture', () => {
    const guide = parseGuide(fixture);
    expect(guide.guideId).toBe('beginner-3x3');
    expect(guide.family).toBe('Rubik3');
    expect(guide.title).toBe('Beginner Method');
    expect(guide.description).toBe('Learn the basics.');
    const block = guideBlocks(guide.sections[0].nodes)[0];
    expect(block.body).toBe('Put the edge in place with `move F`, then `show UF:U`.');
    expect(block.setup).toMatchObject({fromSolved: true, moves: 'R U R\''});
    expect(block.actions[0]).toMatchObject({kind: 'move', notation: 'F'});
    expect(block.actions[1]).toMatchObject({
        kind: 'highlight',
        selectors: [{target: 'slot', pattern: 'UF', faces: ['U'], extra: false}],
    });
});

it('preserves nested sections and their block paths', () => {
    const guide = parseGuide(`---
family: Rubik3
---
# Nested guide
Choose a case.
## Last layer
### Corner orientation cases
#### No yellow corners
Use \`move R D R'\`.
#### One yellow corner
Inspect the corner.
`);
    const subsection = guide.sections[0].nodes[0];

    expect(isGuideSection(subsection)).toBe(true);
    if (!isGuideSection(subsection)) return;
    expect(subsection.title).toBe('Corner orientation cases');
    expect(guideBlocks(subsection.nodes).map((block) => block.title)).toEqual([
        'No yellow corners',
        'One yellow corner',
    ]);
    expect(withoutLines(parseGuide(exportGuide(guide)))).toEqual(withoutLines(guide));

    const compiled = compileGuide(guide, createRubik3Puzzle());
    expect(compiled[0].sectionPath.map((section) => section.title)).toEqual([
        'Last layer',
        'Corner orientation cases',
    ]);
});

function withoutLines(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(withoutLines);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).filter(([key]) => key !== 'line').map(([key, item]) => [key, withoutLines(item)]));
    return value;
}

for (const entry of guideCatalog) {
    it(`${entry.puzzleId}: round trips and compiles every action`, () => {
        expect(withoutLines(parseGuide(exportGuide(entry.guide)))).toEqual(withoutLines(entry.guide));
        const puzzle = puzzleCatalog.find((item) => item.id === entry.puzzleId)!.create();
        const compiled = compileGuide(entry.guide, puzzle);
        const final = compiled[compiled.length - 1];
        expect(final.boundaries[final.boundaries.length - 1].state.isSolved()).toBe(true);
    });
}
it('includes every phase and reference algorithm in the 3x3 beginner guide', () => {
    const guide = guideCatalog.find((entry) => entry.slug === 'beginner')!.guide;
    const block = (title: string) => guide.sections.flatMap((section) => guideBlocks(section.nodes))
        .find((entry) => entry.title === title)!;
    const moves = (title: string) => block(title).actions
        .filter((action) => action.kind === 'move')
        .map((action) => action.kind === 'move' && action.notation)
        .join(' ');

    expect(guide.sections.map((section) => section.title)).toEqual([
        'Before you turn',
        'Make the daisy',
        'Build the white cross',
        'Solve the white corners',
        'Solve the middle layer',
        'Make the yellow cross',
        'Make the yellow face',
        'Position the yellow corners',
        'Position the yellow edges',
        'Solved',
    ]);
    expect(moves('Move an edge left')).toBe("D' L' D L D B D' B'");
    expect(moves('Move an edge right')).toBe("D R D' R' D' B' D B");
    expect(moves('Turn the pattern into a cross')).toBe("B D R D' R' B'");
    expect(moves('Orient the corners')).toBe("R D R' D R D2 R'");
    expect(moves('Cycle the remaining corners')).toBe("R' B R' F2 R B' R' F2 R2 D'");
    expect(moves('Cycle edges to the left')).toBe("B2 D L R' B2 L' R D B2");
});
it('resolves physical and slot sticker selections differently after a turn', () => {
    const puzzle = createRubik3Puzzle();
    const state = applySequence(puzzle.solvedState, 'R');
    expect(resolveSelector(state, parseSelector('@URF:U'))).toEqual(['URF:U']);
    expect(resolveSelector(state, parseSelector('URF:U'))).toEqual(['DFR:F']);
    expect(resolveSelector(state, parseSelector('UR~:U'))).toHaveLength(3);
    expect(() => resolveSelector(state, parseSelector('Q'))).toThrow();
});
it('reports malformed annotations, unknown moves, and misplaced paragraphs', () => {
    expect(() => parseGuide(fixture + '> text UF missing quotes')).toThrow(/Line/);
    expect(() => parseGuide('# Title\n## Section\nMisplaced')).toThrow(/Line 3/);
    expect(() => compileGuide(parseGuide(fixture + '> move Q'), createRubik3Puzzle())).toThrow(/Line/);
});
it('preserves annotation escapes, multiple highlights, and focus up direction', () => {
    const extra = '\nUse `focus F U`, `show @URF:U DF~:F`, and `text @URF:U "Say \\"hello\\""`.';
    const guide = parseGuide(fixture + extra);
    expect(withoutLines(parseGuide(exportGuide(guide)))).toEqual(withoutLines(guide));
});
it('keeps unknown inline code as text and reports an authoring warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const guide = parseGuide(fixture.replace('`move F`', '`R`'));

    expect(guideBlocks(guide.sections[0].nodes)[0].body).toContain('`R`');
    expect(guideBlocks(guide.sections[0].nodes)[0].actions).toHaveLength(1);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("unknown inline guide directive 'R'"));
    warn.mockRestore();
});
it('expands a visible move sequence into source-bound atomic actions', () => {
    const guide = parseGuide(fixture.replace('`move F`', '`move R U R2`'));
    const actions = guideBlocks(guide.sections[0].nodes)[0].actions;

    expect(actions.slice(0, 3).map((action) => action.kind === 'move' && action.notation)).toEqual(['R', 'U', 'R2']);
    expect(actions[0].source.text).toBe('move R U R2');
    expect(actions[0].source.tokenStart).toBeLessThan(actions[1].source.tokenStart);
});
it('parses action aliases without changing action behavior', () => {
    const guide = parseGuide(fixture
        .replace('`move F`', '`move F as "insert"`')
        .replace('`show UF:U`', '`show UF:U UR:U as "U edges"`') +
        '\n`focus F U as ""`\n`isolate @UF as ""`\n`text UF:U "Top" as "caption"`.');
    const actions = guideBlocks(guide.sections[0].nodes)[0].actions;

    expect(actions[0]).toMatchObject({kind: 'move', notation: 'F', label: 'insert'});
    expect(actions[1]).toMatchObject({
        kind: 'highlight',
        label: 'U edges',
        selectors: [
            {pattern: 'UF', faces: ['U']},
            {pattern: 'UR', faces: ['U']},
        ],
    });
    expect(actions[2]).toMatchObject({kind: 'focus', id: 'F', up: 'U', label: ''});
    expect(actions[3]).toMatchObject({kind: 'isolation', selectors: [{target: 'piece', pattern: 'UF'}], label: ''});
    expect(actions[4]).toMatchObject({kind: 'annotation', text: 'Top', label: 'caption'});
});
it('carries isolation across moves and blocks until it is cleared', () => {
    const guide = parseGuide(`---
family: Rubik3
---
# Isolation
Keep context stable.
## Section
### Select
\`isolate @UF as ""\`
Turn \`move F\`.
### Continue
The same piece remains relevant.
### Clear
\`isolate none as ""\`
`);
    const blocks = compileGuide(guide, createRubik3Puzzle());

    expect(blocks[0].boundaries[1].viewState.isolation).toEqual(['UF:U', 'UF:F']);
    expect(blocks[0].boundaries[2].viewState.isolation).toEqual(['UF:U', 'UF:F']);
    expect(blocks[1].boundaries[0].viewState.isolation).toEqual(['UF:U', 'UF:F']);
    expect(blocks[2].boundaries[1].viewState.isolation).toBeUndefined();
});
it('handles replay, pause/resume, backwards navigation and cancellation', async () => {
    const guide = parseGuide(fixture);
    const session = new PuzzleSession(createRubik3Puzzle());
    const controller = new GuideController(session, compileGuide(guide, session.puzzle), async () => undefined);
    const initial = session.getSnapshot().state;
    controller.play();
    session.tick(0.1);
    controller.pause();
    const progress = session.getSnapshot().transition!.progress;
    session.tick(2);
    expect(session.getSnapshot().transition!.progress).toBe(progress);
    controller.play();
    session.tick(2);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(controller.getSnapshot().action).toBe(2);
    controller.seek(0);
    expect(session.getSnapshot().state.piecesBySlot).toEqual(initial.piecesBySlot);
    controller.play();
    controller.seek(0);
    session.tick(2);
    await Promise.resolve();
    expect(controller.getSnapshot().action).toBe(0);
    expect(session.getSnapshot().state.piecesBySlot).toEqual(initial.piecesBySlot);
});

it('animates inverse moves when navigating to an earlier block', async () => {
    const guide = parseGuide(`---
guideId: reverse-navigation
family: Rubik3
---
# Reverse navigation
Move between blocks.
## Sequence
### First move
Turn right.
Use \`move R\`.
### Second move
Turn up.
Use \`move U\`.
`);
    const session = new PuzzleSession(createRubik3Puzzle());
    const blocks = compileGuide(guide, session.puzzle);
    const controller = new GuideController(session, blocks, async () => undefined);

    controller.seek(1);
    controller.play();
    session.tick(2);
    await Promise.resolve();
    expect(controller.getSnapshot()).toMatchObject({block: 1, action: 1});

    const navigation = controller.navigate(0);
    expect(controller.getSnapshot()).toMatchObject({block: 0, action: 1, busy: true});
    expect(session.getSnapshot().transition?.action).toMatchObject({base: 'U', turns: -1});
    session.tick(2);
    await navigation;

    expect(controller.getSnapshot()).toMatchObject({block: 0, action: 1, busy: false});
    expect(session.getSnapshot().state.piecesBySlot).toEqual(blocks[0].boundaries[1].state.piecesBySlot);
});

it('animates previous actions including half turns and respects navigation cancellation', async () => {
    const guide = parseGuide(`---
family: Rubik3
---
# Reverse actions
## Section
### Block
Use \`move R U2\`.
`);
    const session = new PuzzleSession(createRubik3Puzzle());
    const blocks = compileGuide(guide, session.puzzle);
    const controller = new GuideController(session, blocks, async () => undefined);
    controller.seek(0, 2);

    const backwards = controller.previous();
    expect(controller.getSnapshot()).toMatchObject({action: 1, playing: false, busy: true});
    expect(session.getSnapshot().transition?.action).toMatchObject({base: 'U', turns: -2});
    session.tick(2);
    await backwards;
    expect(session.getSnapshot().state.piecesBySlot).toEqual(blocks[0].boundaries[1].state.piecesBySlot);
    expect(controller.getSnapshot().busy).toBe(false);

    const cancelled = controller.previous();
    expect(session.getSnapshot().transition?.action).toMatchObject({base: 'R', turns: -1});
    session.tick(0.1);
    controller.seek(0, 2);
    await cancelled;
    expect(controller.getSnapshot()).toMatchObject({action: 2, busy: false});
    expect(session.getSnapshot().transition).toBeUndefined();
    expect(session.getSnapshot().state.piecesBySlot).toEqual(blocks[0].boundaries[2].state.piecesBySlot);
});

it('holds a focus action on screen before starting the following move', async () => {
    const guide = parseGuide(`---
family: Rubik3
---
# Focus timing
Keep visual actions readable.
## Section
### Block
Use \`focus F U\`, then \`move R\`.
`);
    const session = new PuzzleSession(createRubik3Puzzle());
    let finishDelay: () => void = () => undefined;
    const delay = vi.fn(() => new Promise<void>((resolve) => { finishDelay = resolve; }));
    const controller = new GuideController(session, compileGuide(guide, session.puzzle), delay);

    controller.play();
    expect(controller.getSnapshot()).toMatchObject({action: 0, busy: true});
    expect(controller.getSnapshot().viewState.focus).toEqual({id: 'F', up: 'U'});
    expect(delay).toHaveBeenCalledWith(0.55);
    expect(session.getSnapshot().transition).toBeUndefined();

    finishDelay();
    await Promise.resolve();
    await Promise.resolve();
    expect(controller.getSnapshot().action).toBe(1);
    expect(session.getSnapshot().transition?.action.base).toBe('R');
});

it('can focus a forward block without auto-playing its actions', () => {
    const guide = parseGuide(fixture.replace('### Insert Edge', '### First block') + `
### Second block
Use \`move U\`.
`);
    const session = new PuzzleSession(createRubik3Puzzle());
    const controller = new GuideController(session, compileGuide(guide, session.puzzle));

    void controller.navigate(1, false);

    expect(controller.getSnapshot()).toMatchObject({block: 1, action: 0, playing: false, busy: false});
    expect(session.getSnapshot().transition).toBeUndefined();
});

it('applies leading hidden presentation actions when auto-play is off', () => {
    const guide = parseGuide(`---
family: Rubik3
---
# Hidden setup
Prepare presentation state.
## Section
### First
Read this block.
### Second
\`focus F U as ""\`
\`isolate @UF as ""\`
Then use \`move F\`.
`);
    const session = new PuzzleSession(createRubik3Puzzle());
    const controller = new GuideController(session, compileGuide(guide, session.puzzle));

    void controller.navigate(1, false);

    expect(controller.getSnapshot()).toMatchObject({block: 1, action: 2, playing: false, busy: false});
    expect(controller.getSnapshot().viewState.focus).toEqual({id: 'F', up: 'U'});
    expect(controller.getSnapshot().viewState.isolation).toEqual(['UF:U', 'UF:F']);
    expect(session.getSnapshot().transition).toBeUndefined();
});
