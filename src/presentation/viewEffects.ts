export type ViewEffects = {
    highlights: readonly string[];
    isolation?: readonly string[];
    annotations: readonly { stickers: readonly string[]; text: string }[];
    focus?: { id: string; up?: string };
};
export const emptyEffects: ViewEffects = {highlights: [], annotations: []};
