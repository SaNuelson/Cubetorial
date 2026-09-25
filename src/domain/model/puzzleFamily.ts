export const PuzzleFamily = {
    Rubik3: 'Rubik3',
    Skewb: 'Skewb',
} as const;

export type PuzzleFamily = (typeof PuzzleFamily)[keyof typeof PuzzleFamily];
