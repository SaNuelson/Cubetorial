import { expect, it } from 'vitest';
import { parseGuide } from '../../domain/guides/markdown';
import { createRubik3Puzzle } from '../../domain/model';
import { compileGuide } from './compileGuide';

it('keeps slot highlights at their position and piece highlights on the physical piece', () => {
    const compile = (selector: string) => compileGuide(parseGuide(
        `---\nfamily: Rubik3\n---\n# Guide\n## Section\n### Block\nUse \`show ${selector}\`, then \`move R\`.`,
    ), createRubik3Puzzle())[0];
    expect(compile('URF:U').boundaries[2].viewState.highlights).toEqual(['DFR:F']);
    expect(compile('@URF:U').boundaries[2].viewState.highlights).toEqual(['URF:U']);
});
