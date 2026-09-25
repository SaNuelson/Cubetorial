export type StateSetup = { fromSolved: boolean; moves: string; line: number };
export type StickerSelector = { target: 'slot' | 'piece'; pattern: string; extra: boolean; faces: string[] };
export type GuideActionSource = {
    start: number;
    end: number;
    tokenStart: number;
    tokenEnd: number;
    text: string;
};
export type GuideAction = (
    | { kind: 'move'; notation: string }
    | { kind: 'focus'; id: string; up?: string }
    | { kind: 'highlight'; selectors: StickerSelector[] }
    | { kind: 'isolation'; selectors: StickerSelector[] }
    | { kind: 'annotation'; selector: StickerSelector; text: string }
    ) & { line: number; source: GuideActionSource; label?: string };
export type GuideBlock = { title: string; body: string; setup?: StateSetup; actions: GuideAction[]; line: number };
export type GuideSection = { title: string; setup?: StateSetup; blocks: GuideBlock[]; line: number };
export type Guide = { guideId: string; family: string; title: string; description: string; sections: GuideSection[] };

export class GuideError extends Error {
    constructor(readonly line: number, message: string) {
        super(`Line ${line}: ${message}`);
    }
}
