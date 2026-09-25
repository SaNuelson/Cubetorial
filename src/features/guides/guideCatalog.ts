import rubikText from '../../content/3x3-first-moves.md?raw';
import beginnerText from '../../content/3x3-beginner.md?raw';
import whiteCrossText from '../../content/3x3-white-cross.md?raw';
import skewbText from '../../content/skewb-first-moves.md?raw';
import { parseGuide } from '../../domain/guides/markdown';

export const guideCatalog = [
    {puzzleId: '3x3', slug: 'beginner', language: 'en', guide: parseGuide(beginnerText)},
    {puzzleId: '3x3', slug: 'white-cross', language: 'en', guide: parseGuide(whiteCrossText)},
    {puzzleId: '3x3', slug: 'first-moves', language: 'en', guide: parseGuide(rubikText)},
    {puzzleId: 'skewb', slug: 'first-moves', language: 'en', guide: parseGuide(skewbText)},
];

export function guidesFor(puzzleId: string, language: string) {
    return guideCatalog.filter((entry) => entry.puzzleId === puzzleId && entry.language === language);
}
