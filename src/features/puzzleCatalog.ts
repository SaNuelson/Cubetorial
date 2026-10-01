import { createRubik3Puzzle, createRubik4Puzzle, createSkewbPuzzle } from '../domain/model';
import { rubik3ViewDefinition, rubik4ViewDefinition, skewbViewDefinition } from '../presentation/procedural/proceduralViewDefinitions';

export const puzzleCatalog = [
    {
        id: '3x3',
        name: '3x3 Cube',
        description: 'Six faces. One familiar challenge.',
        create: createRubik3Puzzle,
        view: rubik3ViewDefinition,
    },
    {
        id: '4x4',
        name: '4x4 Cube',
        description: 'More pieces, inner layers, and wide turns.',
        create: createRubik4Puzzle,
        view: rubik4ViewDefinition,
    },
    {
        id: 'skewb',
        name: 'Skewb',
        description: 'A different perspective on every turn.',
        create: createSkewbPuzzle,
        view: skewbViewDefinition,
    },
] as const;
export type PuzzleEntry = typeof puzzleCatalog[number];

export function findPuzzle(id: string | undefined) {
    return puzzleCatalog.find((entry) => entry.id.toLowerCase() === id?.toLowerCase());
}
