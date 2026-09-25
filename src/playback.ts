export const playbackRates = [0.5, 1, 1.5, 2] as const;
export type PlaybackRate = typeof playbackRates[number];

export const MOVE_DURATION_SECONDS = 0.36;
export const FOCUS_DURATION_SECONDS = 0.55;
export const VISUAL_ACTION_DURATION_SECONDS = 0.3;
