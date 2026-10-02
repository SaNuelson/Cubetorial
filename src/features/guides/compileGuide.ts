import {
  type Guide,
  type GuideBlock,
  GuideError,
  type GuideSection,
  type StateSetup,
  type StickerSelector,
} from '../../domain/guides/types';
import type { Puzzle, PuzzleState } from '../../domain/model';
import { applySequence, type ResolvedMove, resolveMove } from '../../domain/model/sequence';
import { piecePose, vector } from '../../presentation/poses';
import type { PuzzleViewState } from '../../presentation/puzzleViewState';
import { defaultHolding, heldMove, holdingFaces, rotateHolding } from '../../domain/model/holding';

export type GuideBoundary = { state: PuzzleState; viewState: PuzzleViewState };
export type CompiledBlock = {
    block: GuideBlock;
    sectionPath: readonly GuideSection[];
    boundaries: GuideBoundary[];
    moves: (ResolvedMove | undefined)[]
};

export function resolveSelector(state: PuzzleState, selector: StickerSelector) {
    selector.faces.forEach((face) => vector(face));
    const result: string[] = [];
    for (let index = 0; index < state.puzzle.slots.length; index++) {
        const {piece, slot, rotation} = piecePose(state, index);
        const target = selector.target === 'piece' ? piece.id : slot.id;
        const matches = !selector.pattern || (selector.extra
            ? [...selector.pattern].every((face) => target.includes(face)) : target === selector.pattern);
        if (!matches) continue;
        for (const face of piece.stickerFaceIds) {
            const normal = vector(face).applyQuaternion(rotation);
            if (!selector.faces.length || selector.faces.some((selected) => selector.target === 'piece'
                ? selected === face : normal.dot(vector(selected)) > 0.99)) result.push(`${piece.id}:${face}`);
        }
    }
    if (!result.length) throw new Error(`Selector '${selector.pattern}' matches no stickers.`);
    return result;
}

export function compileGuide(guide: Guide, puzzle: Puzzle): CompiledBlock[] {
    if (guide.family !== puzzle.id) throw new GuideError(1, `Guide requires ${guide.family}, not ${puzzle.id}.`);
    let state = puzzle.solvedState;
    let holding = guide.holding ?? defaultHolding;
    holdingFaces(holding);
    const applyHeldSequence = (initial: PuzzleState, text: string) => {
        let result = initial;
        for (const token of text.trim().split(/\s+/).filter(Boolean)) {
            if (/^[xyz]/.test(token)) holding = rotateHolding(holding, token);
            else result = applySequence(result, heldMove(token, holding));
        }
        return result;
    };
    let isolationSelections: StickerSelector[] | undefined;
    const blocks: CompiledBlock[] = [];
    const setup = (value: StateSetup | undefined) => {
        if (!value) return;
        try {
            state = applyHeldSequence(value.fromSolved ? puzzle.solvedState : state, value.moves);
        } catch (error) {
            throw new GuideError(value.line, (error as Error).message);
        }
    };
    const compileSection = (section: GuideSection, parentPath: readonly GuideSection[]) => {
        const sectionPath = [...parentPath, section];
        setup(section.setup);
        for (const node of section.nodes) {
            if ('nodes' in node) {
                compileSection(node, sectionPath);
                continue;
            }
            const block = node;
            setup(block.setup);
            let viewState: PuzzleViewState = {
                highlights: [],
                isolation: resolveIsolation(state, isolationSelections),
                annotations: [],
                focus: {id: holding.front, up: holding.up},
            };
            let selections: StickerSelector[] = [];
            let notes: { selector: StickerSelector; text: string }[] = [];
            let focus: { id: string; up?: string } | undefined;
            const boundaries: GuideBoundary[] = [{state, viewState}];
            const moves: (ResolvedMove | undefined)[] = [];
            for (const action of block.actions) {
                let move: ResolvedMove | undefined;
                try {
                    if (action.kind === 'move') {
                        if (/^[xyz]/.test(action.notation)) {
                            holding = rotateHolding(holding, action.notation);
                            focus = undefined;
                        } else {
                            move = resolveMove(puzzle, heldMove(action.notation, holding));
                            state = state.apply(move.move);
                        }
                    }
                    if (action.kind === 'hold') {
                        holding = {up: action.up, front: action.front};
                        holdingFaces(holding);
                        focus = undefined;
                    }
                    if (action.kind === 'focus') {
                        for (const id of [action.id, action.up].filter(Boolean)) {
                            if (!puzzle.faces.some((face) => face.id === id) && !puzzle.slots.some((slot) => slot.id === id)) throw new Error(`Unknown focus '${id}'.`);
                        }
                        focus = {id: action.id, up: action.up};
                    }
                    if (action.kind === 'highlight') selections = action.selectors;
                    if (action.kind === 'isolation') {
                        isolationSelections = action.selectors.length ? action.selectors : undefined;
                    }
                    if (action.kind === 'annotation') notes = [...notes, {
                        selector: action.selector,
                        text: action.text,
                    }];
                    let resolvedFocus = focus ?? {id: holding.front, up: holding.up};
                    if (focus && !puzzle.faces.some((face) => face.id === focus!.id)) {
                        const pieceIndex = puzzle.pieces.findIndex((piece) => piece.id === focus!.id);
                        const slotIndex = state.piecesBySlot.findIndex((placed) => placed.pieceIndex === pieceIndex);
                        resolvedFocus = {...focus, id: puzzle.slots[slotIndex].id};
                    }
                    viewState = {
                        highlights: selections.flatMap((selector) => resolveSelector(state, selector)),
                        isolation: resolveIsolation(state, isolationSelections),
                        annotations: notes.map((note) => ({
                            stickers: resolveSelector(state, note.selector),
                            text: note.text,
                        })),
                        focus: resolvedFocus,
                    };
                } catch (error) {
                    throw new GuideError(action.line, (error as Error).message);
                }
                moves.push(move);
                boundaries.push({state, viewState});
            }
            blocks.push({block, sectionPath, boundaries, moves});
        }
    };
    guide.sections.forEach((section) => compileSection(section, []));
    if (!blocks.length) throw new GuideError(1, 'Guide contains no blocks.');
    return blocks;
}

function resolveIsolation(state: PuzzleState, selectors: StickerSelector[] | undefined) {
    return selectors?.flatMap((selector) => resolveSelector(state, selector));
}
