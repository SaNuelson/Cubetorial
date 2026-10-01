import { PuzzleFamily } from '../../domain/model';
import type { PuzzleViewDefinition } from '../puzzleViewDefinition';

export const rubik3ViewDefinition: PuzzleViewDefinition = {
    family: PuzzleFamily.Rubik3,
    moves: [
        {moveNotation: 'R', title: 'Right', localPivot: [1, 0, 0], localAxis: [1, 0, 0], angleDegrees: -90},
        {moveNotation: 'L', title: 'Left', localPivot: [-1, 0, 0], localAxis: [1, 0, 0], angleDegrees: 90},
        {moveNotation: 'U', title: 'Up', localPivot: [0, 1, 0], localAxis: [0, 1, 0], angleDegrees: -90},
        {moveNotation: 'D', title: 'Down', localPivot: [0, -1, 0], localAxis: [0, 1, 0], angleDegrees: 90},
        {moveNotation: 'F', title: 'Front', localPivot: [0, 0, 1], localAxis: [0, 0, 1], angleDegrees: -90},
        {moveNotation: 'B', title: 'Back', localPivot: [0, 0, -1], localAxis: [0, 0, 1], angleDegrees: 90},
    ],
};

const cubeMoveViews = [
    ['R', 'Right', [1, 0, 0], -90], ['L', 'Left', [1, 0, 0], 90],
    ['U', 'Up', [0, 1, 0], -90], ['D', 'Down', [0, 1, 0], 90],
    ['F', 'Front', [0, 0, 1], -90], ['B', 'Back', [0, 0, 1], 90],
    ['r', 'Inner right', [1, 0, 0], -90], ['l', 'Inner left', [1, 0, 0], 90],
    ['u', 'Inner up', [0, 1, 0], -90], ['d', 'Inner down', [0, 1, 0], 90],
    ['f', 'Inner front', [0, 0, 1], -90], ['b', 'Inner back', [0, 0, 1], 90],
    ['Rw', 'Wide right', [1, 0, 0], -90], ['Lw', 'Wide left', [1, 0, 0], 90],
    ['Uw', 'Wide up', [0, 1, 0], -90], ['Dw', 'Wide down', [0, 1, 0], 90],
    ['Fw', 'Wide front', [0, 0, 1], -90], ['Bw', 'Wide back', [0, 0, 1], 90],
] as const;

export const rubik4ViewDefinition: PuzzleViewDefinition = {
    family: PuzzleFamily.Rubik4,
    cubieSize: 0.72,
    moves: cubeMoveViews.map(([moveNotation, title, localAxis, angleDegrees]) => ({
        moveNotation,
        title,
        localPivot: [0, 0, 0],
        localAxis,
        angleDegrees,
    })),
};

export const skewbViewDefinition: PuzzleViewDefinition = {
    family: PuzzleFamily.Skewb,
    moves: [
        {moveNotation: 'URF', title: 'Up Right Front', localPivot: [0, 0, 0], localAxis: [1, 1, 1], angleDegrees: -120},
        {moveNotation: 'UBR', title: 'Up Back Right', localPivot: [0, 0, 0], localAxis: [1, 1, -1], angleDegrees: -120},
        {moveNotation: 'ULB', title: 'Up Left Back', localPivot: [0, 0, 0], localAxis: [-1, 1, -1], angleDegrees: -120},
        {moveNotation: 'UFL', title: 'Up Front Left', localPivot: [0, 0, 0], localAxis: [-1, 1, 1], angleDegrees: -120},
        {
            moveNotation: 'DFR',
            title: 'Down Front Right',
            localPivot: [0, 0, 0],
            localAxis: [1, -1, 1],
            angleDegrees: -120,
        },
        {
            moveNotation: 'DRB',
            title: 'Down Right Back',
            localPivot: [0, 0, 0],
            localAxis: [1, -1, -1],
            angleDegrees: -120,
        },
        {
            moveNotation: 'DBL',
            title: 'Down Back Left',
            localPivot: [0, 0, 0],
            localAxis: [-1, -1, -1],
            angleDegrees: -120,
        },
        {
            moveNotation: 'DLF',
            title: 'Down Left Front',
            localPivot: [0, 0, 0],
            localAxis: [-1, -1, 1],
            angleDegrees: -120,
        },
    ],
};
