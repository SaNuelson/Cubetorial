import { ArrowLeft } from 'lucide-react';
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { Link } from 'react-router';
import PuzzleViewer from '../../components/PuzzleViewer';
import type { Guide } from '../../domain/guides/types';
import type { PuzzleEntry } from '../puzzleCatalog';
import { PuzzleSession } from '../puzzleSession';
import { compileGuide } from './compileGuide';
import { GuideController } from './guideController';
import { PlaybackControls } from './PlaybackControls';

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
    const reader = useRef<HTMLDivElement>(null);
    const blockElements = useRef<(HTMLElement | null)[]>([]);
    const suppressScroll = useRef(false);
    const scrollTimer = useRef<ReturnType<typeof setTimeout>>();

    const activeBlock = controller.blocks[snapshot.block];
    const sections = [...new Set(controller.blocks.map((block) => block.section))];

    useEffect(() => {
        return () => {
            controller.dispose();
            clearTimeout(scrollTimer.current);
        };
    }, [controller]);

    function navigateToBlock(index: number) {
        const nextIndex = Math.max(0, Math.min(controller.blocks.length - 1, index));

        // Explicit navigation also scrolls the reader; ignore its resulting scroll event.
        suppressScroll.current = true;
        controller.seek(nextIndex);
        controller.play();

        const element = blockElements.current[nextIndex];
        if (element && reader.current) {
            reader.current.scrollTop = element.offsetTop - reader.current.offsetTop - 12;
        }

        clearTimeout(scrollTimer.current);
        scrollTimer.current = setTimeout(() => {
            suppressScroll.current = false;
        }, 150);
    }

    function navigateToSection(section: string) {
        const firstBlockIndex = controller.blocks.findIndex((block) => block.section === section);
        navigateToBlock(firstBlockIndex);
    }

    function handleReaderScroll() {
        if (suppressScroll.current || !reader.current) {
            return;
        }

        const readingPosition = reader.current.getBoundingClientRect().top + 45;
        const closestBlockIndex = findClosestBlock(blockElements.current, readingPosition);

        if (closestBlockIndex !== controller.getSnapshot().block) {
            controller.seek(closestBlockIndex);
            controller.play();
        }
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
            </header>

            <div className="guide-layout">
                <div className="guide-stage">
                    <PuzzleViewer
                        session={session}
                        definition={entry.view}
                        effects={snapshot.effects}
                        viewKey={String(snapshot.revision)}
                    />
                    <PlaybackControls
                        controller={controller}
                        snapshot={snapshot}
                        onNavigate={navigateToBlock}
                    />
                </div>

                <section className="guide-reading">
                    <div className="section-picker">
                        <label htmlFor="section">Section</label>
                        <select
                            id="section"
                            value={activeBlock.section}
                            onChange={(event) => navigateToSection(event.target.value)}
                        >
                            {sections.map((section) => <option key={section}>{section}</option>)}
                        </select>
                    </div>

                    <div className="guide-blocks" ref={reader} onScroll={handleReaderScroll}>
                        {controller.blocks.map((item, index) => {
                            const isActive = index === snapshot.block;
                            const startsSection = index === 0 ||
                                controller.blocks[index - 1].section !== item.section;
                            const paragraphs = item.block.body.split(/\n\s*\n/);

                            return (
                                <article
                                    key={index}
                                    ref={(element) => { blockElements.current[index] = element; }}
                                    className={`guide-block ${isActive ? 'is-active' : ''}`}
                                    aria-current={isActive ? 'step' : undefined}
                                >
                                    {startsSection && <p className="section-label">{item.section}</p>}

                                    <button className="block-title" onClick={() => navigateToBlock(index)}>
                                        <span className="block-number">
                                            {String(index + 1).padStart(2, '0')}
                                        </span>
                                        <h2>{item.block.title}</h2>
                                    </button>

                                    {paragraphs.map((paragraph, paragraphIndex) => (
                                        <p key={paragraphIndex}>{paragraph}</p>
                                    ))}
                                </article>
                            );
                        })}
                    </div>
                </section>
            </div>
        </main>
    );
}

function findClosestBlock(elements: (HTMLElement | null)[], readingPosition: number) {
    let closestIndex = 0;
    let closestDistance = Infinity;

    elements.forEach((element, index) => {
        if (!element) {
            return;
        }

        const distance = Math.abs(element.getBoundingClientRect().top - readingPosition);
        if (distance < closestDistance) {
            closestIndex = index;
            closestDistance = distance;
        }
    });

    return closestIndex;
}
