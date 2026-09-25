import type { ReactNode } from 'react';
import type { GuideBlock } from '../../domain/guides/types';

type GuideBlockBodyProps = {
    block: GuideBlock;
    activeAction?: number;
};

export function GuideBlockBody({block, activeAction}: GuideBlockBodyProps) {
    return splitParagraphs(block.body).map((paragraph, index) => (
        <p key={index}>{renderInlineContent(block, paragraph.text, paragraph.start, activeAction)}</p>
    ));
}

function renderInlineContent(
    block: GuideBlock,
    text: string,
    paragraphStart: number,
    activeAction?: number,
) {
    const content: ReactNode[] = [];
    let cursor = 0;

    for (const match of text.matchAll(/`([^`\n]+)`/g)) {
        const codeStart = paragraphStart + match.index + 1;
        const codeEnd = codeStart + match[1].length;
        const actions = block.actions
            .map((action, index) => ({action, index}))
            .filter(({action}) => action.source.start === codeStart && action.source.end === codeEnd);
        const active = actions.find(({index}) => index === activeAction);

        content.push(text.slice(cursor, match.index));
        content.push(
            <code
                key={codeStart}
                className={`${actions.length ? 'guide-inline-action' : ''} ${active ? 'is-active' : ''}`.trim()}
            >
                {renderActionText(match[1], codeStart, active?.action.source.tokenStart, active?.action.source.tokenEnd)}
            </code>,
        );
        cursor = match.index + match[0].length;
    }

    content.push(text.slice(cursor));
    return content;
}

function renderActionText(text: string, start: number, tokenStart?: number, tokenEnd?: number) {
    if (tokenStart === undefined || tokenEnd === undefined) return text;
    const localStart = tokenStart - start;
    const localEnd = tokenEnd - start;

    return (
        <>
            {text.slice(0, localStart)}
            <span className="guide-action-token">{text.slice(localStart, localEnd)}</span>
            {text.slice(localEnd)}
        </>
    );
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
