import type { ReactNode } from 'react';
import type { GuideAction, GuideBlock, StickerSelector } from '../../domain/guides/types';

type IndexedAction = {
    action: GuideAction;
    index: number;
};

type GuideBlockBodyProps = {
    block: GuideBlock;
    activeAction?: number;
};

export function GuideBlockBody({block, activeAction}: GuideBlockBodyProps) {
    return splitParagraphs(block.body).map((paragraph, index) => {
        const rendered = renderInlineContent(block, paragraph.text, paragraph.start, activeAction);
        return rendered.visible ? <p key={index}>{rendered.content}</p> : null;
    });
}

function renderInlineContent(
    block: GuideBlock,
    text: string,
    paragraphStart: number,
    activeAction?: number,
) {
    const content: ReactNode[] = [];
    let cursor = 0;
    let visible = false;

    for (const match of text.matchAll(/`([^`\n]+)`/g)) {
        const codeStart = paragraphStart + match.index + 1;
        const codeEnd = codeStart + match[1].length;
        const actions = block.actions
            .map((action, index) => ({action, index}))
            .filter(({action}) => action.source.start === codeStart && action.source.end === codeEnd);
        const active = actions.find(({index}) => index === activeAction);
        const precedingText = text.slice(cursor, match.index);

        content.push(precedingText);
        visible ||= !!precedingText.trim();
        const hidden = actions.length > 0 && actions.every(({action}) => action.label === '');
        if (!hidden) {
            content.push(
                <code
                    key={codeStart}
                    className={`${actions.length ? 'guide-inline-action' : ''} ${active ? 'is-active' : ''}`.trim()}
                >
                    {actions.length ? renderAction(actions, activeAction) : match[1]}
                </code>,
            );
            visible = true;
        }
        cursor = match.index + match[0].length;
    }

    const trailingText = text.slice(cursor);
    content.push(trailingText);
    visible ||= !!trailingText.trim();
    return {content, visible};
}

function renderAction(actions: IndexedAction[], activeAction?: number) {
    const first = actions[0].action;

    if (first.label !== undefined) {
        return actions.some(({index}) => index === activeAction)
            ? <span className="guide-action-token">{first.label}</span>
            : first.label;
    }

    if (first.kind === 'move') {
        return actions.map(({action, index}, position) => {
            if (action.kind !== 'move') return null;
            return (
                <span key={index}>
                    {position > 0 && ' '}
                    <span className={index === activeAction ? 'guide-action-token' : undefined}>
                        {action.notation}
                    </span>
                </span>
            );
        });
    }

    const label = formatAction(first);
    return actions.some(({index}) => index === activeAction)
        ? <span className="guide-action-token">{label}</span>
        : label;
}

function formatAction(action: GuideAction) {
    switch (action.kind) {
        case 'move':
            return action.notation;
        case 'focus':
            return action.id.startsWith('@')
                ? `follow piece ${action.id.slice(1)}`
                : `face ${action.id}`;
        case 'hold':
            return `${action.up} up, ${action.front} front`;
        case 'highlight':
            return action.label ?? formatSelectorList(action.selectors);
        case 'isolation':
            return action.label ?? (action.selectors.length
                ? `isolate ${formatSelectorList(action.selectors)}`
                : 'show all pieces');
        case 'annotation':
            return `label ${action.text}`;
    }
}

function formatSelectorList(selectors: StickerSelector[]) {
    const groups = new Map<StickerSelector['target'], StickerSelector[]>();
    for (const selector of selectors) {
        groups.set(selector.target, [...(groups.get(selector.target) ?? []), selector]);
    }
    return [...groups].map(([target, entries]) =>
        `${target} ${entries.map(formatSelectorLabel).join(', ')}`,
    ).join('; ');
}

function formatSelectorLabel(selector: StickerSelector) {
    const identity = selector.pattern
        ? `${selector.pattern}${selector.extra ? '...' : ''}`
        : 'all';
    if (!selector.faces.length || (
        !selector.extra && selector.faces.length === 1 && selector.faces[0] === selector.pattern
    )) return identity;
    return `${identity} (${selector.faces.join('/')})`;
}

function splitParagraphs(body: string) {
    const paragraphs: {text: string; start: number}[] = [];
    const separator = /\n\s*\n/g;
    let start = 0;
    let match: RegExpExecArray | null;

    while ((match = separator.exec(body))) {
        paragraphs.push({text: body.slice(start, match.index), start});
        start = match.index + match[0].length;
    }
    paragraphs.push({text: body.slice(start), start});
    return paragraphs.filter((paragraph) => paragraph.text);
}
