import rubikText from '../../content/3x3-first-moves.md?raw';
import beginnerText from '../../content/3x3-beginner.md?raw';
import whiteCrossText from '../../content/3x3-white-cross.md?raw';
import nestingDemoText from '../../content/3x3-nesting-demo.md?raw';
import holdingDemoText from '../../content/3x3-holding-demo.md?raw';
import skewbText from '../../content/skewb-first-moves.md?raw';
import { parseGuide } from '../../domain/guides/markdown';

export const guideCatalog = [
    {puzzleId: '3x3', slug: 'beginner', language: 'en', guide: parseGuide(beginnerText)},
    {puzzleId: '3x3', slug: 'white-cross', language: 'en', guide: parseGuide(whiteCrossText)},
    {puzzleId: '3x3', slug: 'first-moves', language: 'en', guide: parseGuide(rubikText)},
    {puzzleId: '3x3', slug: 'nesting-demo', language: 'en', guide: parseGuide(nestingDemoText)},
    {puzzleId: '3x3', slug: 'holding-demo', language: 'en', guide: parseGuide(holdingDemoText)},
    {puzzleId: 'skewb', slug: 'first-moves', language: 'en', guide: parseGuide(skewbText)},
];

export function guidesFor(puzzleId: string, language: string) {
    return guideCatalog.filter((entry) => entry.puzzleId === puzzleId && entry.language === language);
}
