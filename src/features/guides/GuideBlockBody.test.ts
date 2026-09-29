import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { parseGuide } from '../../domain/guides/markdown';
import { guideBlocks } from '../../domain/guides/types';
import { GuideBlockBody } from './GuideBlockBody';

it('omits hidden actions and their empty paragraphs from guide text', () => {
    const guide = parseGuide(`# Hidden actions
Test hidden presentation actions.
## Section
### Block
\`focus F U as ""\`

Keep reading while \`show F as "front"\` remains visible.
`);
    const block = guideBlocks(guide.sections[0].nodes)[0];
    const markup = renderToStaticMarkup(createElement(GuideBlockBody, {block}));

    expect(markup).toBe('<p>Keep reading while <code class="guide-inline-action">front</code> remains visible.</p>');
    expect(block.actions).toHaveLength(2);
});
