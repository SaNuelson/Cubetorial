import {
  type Guide,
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

const actionNames = new Set(['move', 'focus', 'show', 'isolate', 'text']);
const legacyActionNames = new Set([...actionNames, 'face']);

function appendBlockText(block: GuideBlock, text: string, line: number) {
    const separator = block.body ? '\n' : '';
    const lineStart = block.body.length + separator.length;
    block.body += separator + text;

    for (const match of text.matchAll(/`([^`\n]+)`/g)) {
        const sourceText = match[1];
        const sourceStart = lineStart + match.index + 1;
        const sourceEnd = sourceStart + sourceText.length;
        const command = /^(\S+)(?:\s+(.*))?$/.exec(sourceText);
        const name = command?.[1] ?? '';
        const rawPayload = command?.[2] ?? '';

        if (!actionNames.has(name)) {
            console.warn(`Line ${line}: unknown inline guide directive '${name || sourceText}'.`);
            continue;
        }

        try {
            if (!rawPayload) throw new Error(`Directive '${name}' needs a value.`);
            const alias = /^(.*?)\s+as\s+("(?:\\.|[^"\\])*")$/.exec(rawPayload);
            const payload = (alias?.[1] ?? rawPayload).trim();
            const label = alias ? JSON.parse(alias[2]) as string : undefined;
            if (!payload) throw new Error(`Directive '${name}' needs a value.`);
            const sharedSource = {
                start: sourceStart,
                end: sourceEnd,
                tokenStart: sourceStart,
                tokenEnd: sourceEnd,
                text: sourceText,
            };

            if (name === 'move') {
                const payloadStart = sourceText.indexOf(payload);
                for (const token of payload.matchAll(/\S+/g)) {
                    const tokenStart = sourceStart + payloadStart + token.index;
                    block.actions.push({
                        kind: 'move',
                        notation: token[0],
                        label,
                        line,
                        source: {...sharedSource, tokenStart, tokenEnd: tokenStart + token[0].length},
                    });
                }
            }
            if (name === 'focus') {
                const parts = payload.split(/\s+/);
                if (parts.length > 2) throw new Error('Focus accepts a target and optional up direction.');
                block.actions.push({kind: 'focus', id: parts[0], up: parts[1], label, line, source: sharedSource});
            }
            if (name === 'show') {
                block.actions.push({
                    kind: 'highlight',
                    selectors: payload.split(/\s+/).map(parseSelector),
                    label,
                    line,
                    source: sharedSource,
                });
            }
            if (name === 'isolate') {
                block.actions.push({
                    kind: 'isolation',
                    selectors: payload === 'none' ? [] : payload.split(/\s+/).map(parseSelector),
                    label,
                    line,
                    source: sharedSource,
                });
            }
            if (name === 'text') {
                const annotation = /^(\S+)\s+("(?:\\.|[^"\\])*")$/.exec(payload);
                if (!annotation) throw new Error('Annotation requires a selector and quoted text.');
                block.actions.push({
                    kind: 'annotation',
                    selector: parseSelector(annotation[1]),
                    text: JSON.parse(annotation[2]) as string,
                    label,
                    line,
                    source: sharedSource,
                });
            }
        } catch (error) {
            throw new GuideError(line, error instanceof Error ? error.message : String(error));
        }
    }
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
            const [name] = directive.split(/\s+/);
            try {
                if (legacyActionNames.has(name)) {
                    throw new Error(`Action '${name}' must be embedded in the block text.`);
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
            appendBlockText(block, text, line);
        } else if (text) throw new GuideError(line, 'Paragraphs require a block heading.');
    }
    guide.sections.forEach((entry) => entry.blocks.forEach((item) => {
        item.body = item.body.trimEnd();
    }));
    return guide;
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
            lines.push('', block.body, '');
        }
    }
    return lines.join('\n');
}
