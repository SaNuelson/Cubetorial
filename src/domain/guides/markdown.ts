import {
  type Guide,
  type GuideAction,
  type GuideBlock,
  GuideError,
  type GuideSection,
  type StickerSelector,
} from './types';

export function parseSelector(text: string): StickerSelector {
    const match = /^(@)?([A-Za-z]*)(~)?(?::([A-Za-z,]*))?$/.exec(text);
    if (!match || !text || text === '@') throw new Error(`Invalid sticker selector '${text}'.`);
    return {
        target: match[1] ? 'piece' : 'slot',
        pattern: match[2],
        extra: !!match[3],
        faces: [...(match[4] ?? '').replace(/,/g, '')],
    };
}

export function formatSelector(selector: StickerSelector) {
    return `${selector.target === 'piece' ? '@' : ''}${selector.pattern}${selector.extra ? '~' : ''}${selector.faces.length || !selector.pattern ? ':' : ''}${selector.faces.join('')}`;
}

export function parseGuide(markdown: string): Guide {
    const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
    const guide: Guide = {guideId: '', family: '', title: '', description: '', sections: []};
    let index = 0;
    while (!lines[index]?.trim() && index < lines.length) index++;
    if (lines[index]?.trim() === '---') {
        index++;
        while (index < lines.length && lines[index].trim() !== '---') {
            const match = /^(\w+):\s*(.*)$/.exec(lines[index].trim());
            if (match?.[1] === 'guideId') guide.guideId = match[2];
            if (match?.[1] === 'family') guide.family = match[2];
            index++;
        }
        if (index === lines.length) throw new GuideError(index, 'Unclosed metadata header.');
        index++;
    }
    while (!lines[index]?.trim() && index < lines.length) index++;
    const heading = /^# (.+)$/.exec(lines[index]?.trim() ?? '');
    if (!heading) throw new GuideError(index + 1, 'Expected a guide title.');
    guide.title = heading[1].trim();
    index++;
    const description: string[] = [];
    while (index < lines.length && !/^#+ /.test(lines[index].trim())) {
        if (lines[index].trim().startsWith('>')) throw new GuideError(index + 1, 'Directives belong under sections or blocks.');
        description.push(lines[index++].trim());
    }
    guide.description = description.join('\n').trim();
    let section: GuideSection | undefined;
    let block: GuideBlock | undefined;
    const ensureSection = () => {
        if (!section) {
            section = {title: 'Guide', blocks: [], line: index + 1};
            guide.sections.push(section);
        }
        return section;
    };
    for (; index < lines.length; index++) {
        const text = lines[index].trim();
        const line = index + 1;
        const heading = /^(#+) (.+)$/.exec(text);
        if (heading) {
            if (heading[1].length === 1) throw new GuideError(line, 'Only one guide title is allowed.');
            if (heading[1].length === 2) {
                section = {title: heading[2].trim(), blocks: [], line};
                guide.sections.push(section);
                block = undefined;
            } else {
                block = {title: heading[2].trim(), body: '', actions: [], line};
                ensureSection().blocks.push(block);
            }
        } else if (text.startsWith('>')) {
            const directive = text.slice(1).trim();
            if (!directive) continue;
            const [name, ...rest] = directive.split(/\s+/);
            const payload = rest.join(' ');
            try {
                if (['move', 'face', 'show', 'text'].includes(name)) {
                    if (!block) throw new Error('Actions require a block heading.');
                    if (!payload) throw new Error(`Directive '${name}' needs a value.`);
                    if (name === 'move') block.actions.push({kind: 'move', notation: payload, line});
                    if (name === 'face') {
                        if (rest.length > 2) throw new Error('Focus accepts a target and optional up direction.');
                        block.actions.push({kind: 'focus', id: rest[0], up: rest[1], line});
                    }
                    if (name === 'show') block.actions.push({
                        kind: 'highlight',
                        selectors: rest.map(parseSelector),
                        line,
                    });
                    if (name === 'text') {
                        const annotation = /^(\S+)\s+("(?:\\.|[^"\\])*")$/.exec(payload);
                        if (!annotation) throw new Error('Annotation requires a selector and quoted text.');
                        block.actions.push({
                            kind: 'annotation',
                            selector: parseSelector(annotation[1]),
                            text: JSON.parse(annotation[2]) as string,
                            line,
                        });
                    }
                } else {
                    (block ?? ensureSection()).setup = {
                        fromSolved: directive.startsWith('#'),
                        moves: directive.replace(/^#\s*/, ''),
                        line,
                    };
                }
            } catch (error) {
                throw new GuideError(line, error instanceof Error ? error.message : String(error));
            }
        } else if (block) {
            block.body += `${block.body ? '\n' : ''}${text}`;
        } else if (text) throw new GuideError(line, 'Paragraphs require a block heading.');
    }
    guide.sections.forEach((entry) => entry.blocks.forEach((item) => {
        item.body = item.body.trim();
    }));
    return guide;
}

function actionMarkdown(action: GuideAction) {
    switch (action.kind) {
        case 'move':
            return `move ${action.notation}`;
        case 'focus':
            return `face ${action.id}${action.up ? ` ${action.up}` : ''}`;
        case 'highlight':
            return `show ${action.selectors.map(formatSelector).join(' ')}`;
        case 'annotation':
            return `text ${formatSelector(action.selector)} ${JSON.stringify(action.text)}`;
    }
}

export function exportGuide(guide: Guide) {
    const lines = ['---', `guideId: ${guide.guideId}`, `family: ${guide.family}`, '---', '', `# ${guide.title}`, '', guide.description, ''];
    for (const section of guide.sections) {
        lines.push(`## ${section.title}`);
        if (section.setup) lines.push(`> ${section.setup.fromSolved ? '# ' : ''}${section.setup.moves}`.trimEnd());
        lines.push('');
        for (const block of section.blocks) {
            lines.push(`### ${block.title}`);
            if (block.setup) lines.push(`> ${block.setup.fromSolved ? '# ' : ''}${block.setup.moves}`.trimEnd());
            lines.push('', block.body, ...block.actions.map((action) => `> ${actionMarkdown(action)}`), '');
        }
    }
    return lines.join('\n');
}
