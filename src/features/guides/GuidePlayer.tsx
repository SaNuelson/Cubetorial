import { ArrowLeft, ArrowRight, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router';
import PuzzleViewer from '../../components/PuzzleViewer';
import { type Guide, type GuideBlock, type GuideSection, isGuideSection } from '../../domain/guides/types';
import type { PuzzleEntry } from '../puzzleCatalog';
import { PuzzleSession } from '../puzzleSession';
import { compileGuide } from './compileGuide';
import { GuideBlockBody } from './GuideBlockBody';
import { GuideController } from './guideController';
import { GuideOptions } from './GuideOptions';
import { PlaybackControls } from './PlaybackControls';
import { useGuideOptions } from './useGuideOptions';
import { useGuideReaderNavigation } from './useGuideReaderNavigation';

type GuidePlayerProps = {
    entry: PuzzleEntry;
    guide: Guide;
};

type PlayerProps = GuidePlayerProps & {
    session: PuzzleSession;
    controller: GuideController;
};

export function GuidePlayer({entry, guide}: GuidePlayerProps) {
    const compiled = useMemo(() => {
        try {
            const session = new PuzzleSession(entry.create());
            const blocks = compileGuide(guide, session.puzzle);
            const controller = new GuideController(session, blocks);
            return {session, controller};
        } catch (error) {
            return {error: (error as Error).message};
        }
    }, [entry, guide]);

    if ('error' in compiled) {
        return (
            <main className="catalog-shell">
                <h1>Guide unavailable</h1>
                <p role="alert">{compiled.error}</p>
                <Link to={`/guides/${entry.id}`}>Back to guides</Link>
            </main>
        );
    }

    return (
        <Player
            entry={entry}
            guide={guide}
            session={compiled.session}
            controller={compiled.controller}
        />
    );
}

function Player({entry, guide, session, controller}: PlayerProps) {
    const snapshot = useSyncExternalStore(
        controller.subscribe,
        controller.getSnapshot,
        controller.getSnapshot,
    );
    const {options, updateOptions} = useGuideOptions(session);
    const [sectionPath, setSectionPath] = useState<readonly GuideSection[]>([]);
    const navigation = useGuideReaderNavigation(
        controller,
        options.autoPlay,
        sectionPath.map((section) => section.line).join('/'),
    );
    useEffect(() => {
        return () => controller.dispose();
    }, [controller]);

    function showSection(path: readonly GuideSection[]) {
        setSectionPath(path);
        const firstBlock = controller.blocks.findIndex((block) => startsWithPath(block.sectionPath, path));
        if (firstBlock >= 0) navigation.navigateToBlock(firstBlock);
    }

    function navigateToBlock(index: number) {
        const block = controller.blocks[index];
        if (block) setSectionPath(block.sectionPath);
        navigation.navigateToBlock(index);
    }

    return (
        <main className="player-shell guide-shell">
            <header className="page-header">
                <Link className="back-link" to={`/guides/${entry.id}`}>
                    <ArrowLeft size={20}/>
                    Guides
                </Link>
                <h1>{guide.title}</h1>
                <span className="mode-label">{entry.name}</span>
                <GuideOptions value={options} onChange={updateOptions}/>
            </header>

            <div className="guide-layout">
                <div className="guide-stage">
                    <PuzzleViewer
                        session={session}
                        definition={entry.view}
                        viewState={snapshot.viewState}
                        viewKey={String(snapshot.revision)}
                    />
                    <PlaybackControls
                        controller={controller}
                        snapshot={snapshot}
                        onNavigate={navigateToBlock}
                    />
                </div>

                <section className="guide-reading">
                    {sectionPath.length === 0 ? (
                        <GuideRoot sections={guide.sections} onOpen={(section) => showSection([section])}/>
                    ) : (
                        <SectionReader
                            guide={guide}
                            sectionPath={sectionPath}
                            controller={controller}
                            snapshot={snapshot}
                            navigation={navigation}
                            onBack={() => setSectionPath(sectionPath.slice(0, -1))}
                            onOpen={(section) => showSection([...sectionPath, section])}
                            onOpenSibling={(section) => showSection([...sectionPath.slice(0, -1), section])}
                        />
                    )}
                </section>
            </div>
        </main>
    );
}

function GuideRoot({sections, onOpen}: { sections: readonly GuideSection[]; onOpen: (section: GuideSection) => void }) {
    return (
        <div className="guide-index">
            <header className="guide-index-header">
                <span>Guide contents</span>
                <strong>Choose a step</strong>
            </header>
            <nav className="guide-section-list" aria-label="Guide sections">
                {sections.map((section, index) => (
                    <SectionLink key={`${section.line}/${section.title}`} index={index} section={section} onOpen={onOpen}/>
                ))}
            </nav>
        </div>
    );
}

type SectionReaderProps = {
    guide: Guide;
    sectionPath: readonly GuideSection[];
    controller: GuideController;
    snapshot: ReturnType<GuideController['getSnapshot']>;
    navigation: ReturnType<typeof useGuideReaderNavigation>;
    onBack: () => void;
    onOpen: (section: GuideSection) => void;
    onOpenSibling: (section: GuideSection) => void;
};

function SectionReader({guide, sectionPath, controller, snapshot, navigation, onBack, onOpen, onOpenSibling}: SectionReaderProps) {
    const section = sectionPath[sectionPath.length - 1];
    const siblings = sectionPath.length === 1
        ? guide.sections
        : sectionPath[sectionPath.length - 2].nodes.filter(isGuideSection);
    const sectionIndex = siblings.indexOf(section);
    const previousSection = siblings[sectionIndex - 1];
    const nextSection = siblings[sectionIndex + 1];

    return (
        <>
            <button className="guide-section-header" type="button" onClick={onBack}>
                <ArrowLeft size={18}/>
                <span>
                    <small>{sectionPath.length === 1 ? 'Guide contents' : sectionPath[sectionPath.length - 2].title}</small>
                    <strong>{section.title}</strong>
                </span>
            </button>
            <div
                className="guide-blocks"
                ref={navigation.reader}
                onScroll={navigation.handleReaderScroll}
            >
                {previousSection && (
                    <SectionShortcut
                        direction="previous"
                        section={previousSection}
                        onOpen={() => onOpenSibling(previousSection)}
                    />
                )}
                {section.nodes.map((node, nodeIndex) => {
                    if (isGuideSection(node)) {
                        return <SectionLink key={`${node.line}/${node.title}`} index={nodeIndex} section={node} onOpen={onOpen}/>;
                    }

                    const index = controller.blocks.findIndex((item) => item.block === node);
                    return (
                        <GuideBlockArticle
                            key={`${node.line}/${node.title}`}
                            block={node}
                            index={index}
                            active={index === snapshot.block}
                            activeAction={index === snapshot.block
                                ? snapshot.busy ? snapshot.action : snapshot.action > 0 ? snapshot.action - 1 : undefined
                                : undefined}
                            setElement={(element) => { navigation.blockElements.current[index] = element; }}
                            onOpen={() => navigation.navigateToBlock(index)}
                        />
                    );
                })}
                {nextSection && (
                    <SectionShortcut
                        direction="next"
                        section={nextSection}
                        onOpen={() => onOpenSibling(nextSection)}
                    />
                )}
            </div>
        </>
    );
}

function SectionShortcut({direction, section, onOpen}: {
    direction: 'previous' | 'next';
    section: GuideSection;
    onOpen: () => void;
}) {
    const previous = direction === 'previous';
    return (
        <button
            className={`guide-section-shortcut is-${direction}`}
            type="button"
            onClick={onOpen}
        >
            {previous && <ArrowLeft size={18}/>} 
            <span>
                <small>{previous ? 'Previous section' : 'Next section'}</small>
                <strong>{section.title}</strong>
            </span>
            {!previous && <ArrowRight size={18}/>} 
        </button>
    );
}

function SectionLink({index, section, onOpen}: {
    index: number;
    section: GuideSection;
    onOpen: (section: GuideSection) => void;
}) {
    return (
        <button className="guide-section-link" type="button" onClick={() => onOpen(section)}>
            <span className="block-number">{String(index + 1).padStart(2, '0')}</span>
            <strong>{section.title}</strong>
            <ChevronRight size={18}/>
        </button>
    );
}

function GuideBlockArticle({block, index, active, activeAction, setElement, onOpen}: {
    block: GuideBlock;
    index: number;
    active: boolean;
    activeAction?: number;
    setElement: (element: HTMLElement | null) => void;
    onOpen: () => void;
}) {
    return (
        <article ref={setElement} className={`guide-block ${active ? 'is-active' : ''}`} aria-current={active ? 'step' : undefined}>
            <button className="block-title" onClick={onOpen}>
                <span className="block-number">{String(index + 1).padStart(2, '0')}</span>
                <h2>{block.title}</h2>
            </button>
            <GuideBlockBody block={block} activeAction={activeAction}/>
        </article>
    );
}

function startsWithPath(candidate: readonly GuideSection[], prefix: readonly GuideSection[]) {
    return prefix.every((section, index) => candidate[index] === section);
}
