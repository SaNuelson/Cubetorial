import { ArrowLeft } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router';
import PuzzleViewer from '../../components/PuzzleViewer';
import type { Guide } from '../../domain/guides/types';
import { playbackRates, type PlaybackRate } from '../../playback';
import type { PuzzleEntry } from '../puzzleCatalog';
import { PuzzleSession } from '../puzzleSession';
import { compileGuide } from './compileGuide';
import { GuideBlockBody } from './GuideBlockBody';
import { GuideController } from './guideController';
import { GuideOptions, type GuideOptionsValue } from './GuideOptions';
import { PlaybackControls } from './PlaybackControls';

type GuidePlayerProps = {
    entry: PuzzleEntry;
    guide: Guide;
};

type PlayerProps = GuidePlayerProps & {
    session: PuzzleSession;
    controller: GuideController;
};

const defaultOptions: GuideOptionsValue = {autoPlay: true, playbackRate: 1};
const optionsStorageKey = 'cubetorial.guide-options';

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
    const navigationTarget = useRef<number>();
    const scrollTimer = useRef<ReturnType<typeof setTimeout>>();
    const [options, setOptions] = useState(defaultOptions);

    const activeBlock = controller.blocks[snapshot.block];
    const sections = [...new Set(controller.blocks.map((block) => block.section))];

    useEffect(() => {
        const saved = localStorage.getItem(optionsStorageKey);
        if (!saved) return;
        try {
            const stored = JSON.parse(saved) as Partial<GuideOptionsValue>;
            const playbackRate = playbackRates.includes(stored.playbackRate as PlaybackRate)
                ? stored.playbackRate as PlaybackRate
                : defaultOptions.playbackRate;
            const next = {
                autoPlay: stored.autoPlay ?? defaultOptions.autoPlay,
                playbackRate,
            };
            setOptions(next);
            session.setPlaybackRate(next.playbackRate);
        } catch {
            localStorage.removeItem(optionsStorageKey);
        }
    }, [session]);

    useEffect(() => {
        return () => {
            controller.dispose();
            clearTimeout(scrollTimer.current);
        };
    }, [controller]);

    function updateOptions(next: GuideOptionsValue) {
        setOptions(next);
        session.setPlaybackRate(next.playbackRate);
        localStorage.setItem(optionsStorageKey, JSON.stringify(next));
    }

    useEffect(() => {
        const container = reader.current;
        if (!container) return;

        // Keep both end blocks centerable, even when wrapping or resizing changes their height.
        const observer = new ResizeObserver(() => {
            const elements = blockElements.current;
            const first = elements[0];
            const last = elements[elements.length - 1];
            if (!first || !last) return;

            const halfHeight = container.clientHeight / 2;
            container.style.setProperty('--start-buffer', `${Math.max(0, halfHeight - first.offsetHeight / 2)}px`);
            container.style.setProperty('--end-buffer', `${Math.max(0, halfHeight - last.offsetHeight / 2)}px`);

            suppressScroll.current = true;
            centerBlock(container, elements[controller.getSnapshot().block]);
            clearTimeout(scrollTimer.current);
            scrollTimer.current = setTimeout(() => {
                suppressScroll.current = false;
            }, 150);
        });

        observer.observe(container);
        blockElements.current.forEach((element) => {
            if (element) observer.observe(element);
        });
        return () => observer.disconnect();
    }, [controller]);

    function navigateToBlock(index: number) {
        const nextIndex = Math.max(0, Math.min(controller.blocks.length - 1, index));

        // Explicit navigation also scrolls the reader; ignore its resulting scroll event.
        suppressScroll.current = true;
        navigationTarget.current = nextIndex;
        void controller.navigate(nextIndex, options.autoPlay).finally(() => {
            if (navigationTarget.current === nextIndex) navigationTarget.current = undefined;
        });

        const element = blockElements.current[nextIndex];
        if (element && reader.current) {
            centerBlock(reader.current, element);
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

        const readingPosition = reader.current.getBoundingClientRect().top + reader.current.clientHeight / 2;
        const closestBlockIndex = findClosestBlock(blockElements.current, readingPosition);

        if (
            closestBlockIndex !== controller.getSnapshot().block &&
            closestBlockIndex !== navigationTarget.current
        ) {
            navigationTarget.current = closestBlockIndex;
            void controller.navigate(closestBlockIndex, options.autoPlay).finally(() => {
                if (navigationTarget.current === closestBlockIndex) navigationTarget.current = undefined;
            });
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
                <GuideOptions value={options} onChange={updateOptions}/>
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
                            const activeAction = isActive
                                ? snapshot.busy ? snapshot.action : snapshot.action > 0 ? snapshot.action - 1 : undefined
                                : undefined;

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

                                    <GuideBlockBody block={item.block} activeAction={activeAction}/>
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

        const bounds = element.getBoundingClientRect();
        const distance = Math.abs(bounds.top + bounds.height / 2 - readingPosition);
        if (distance < closestDistance) {
            closestIndex = index;
            closestDistance = distance;
        }
    });

    return closestIndex;
}

function centerBlock(container: HTMLElement, element: HTMLElement | null) {
    if (!element) return;

    const bounds = element.getBoundingClientRect();
    const readingPosition = container.getBoundingClientRect().top + container.clientHeight / 2;
    container.scrollTop += bounds.top + bounds.height / 2 - readingPosition;
}
