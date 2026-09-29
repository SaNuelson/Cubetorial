import { ArrowLeft } from 'lucide-react';
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { Link } from 'react-router';
import PuzzleViewer from '../../components/PuzzleViewer';
import type { Guide } from '../../domain/guides/types';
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
    const navigation = useGuideReaderNavigation(controller, options.autoPlay);

    const activeBlock = controller.blocks[snapshot.block];
    const sections = [...new Set(controller.blocks.map((block) => block.section))];

    useEffect(() => {
        return () => controller.dispose();
    }, [controller]);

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
                        onNavigate={navigation.navigateToBlock}
                    />
                </div>

                <section className="guide-reading">
                    <div className="section-picker">
                        <label htmlFor="section">Section</label>
                        <select
                            id="section"
                            value={activeBlock.section}
                            onChange={(event) => navigation.navigateToSection(event.target.value)}
                        >
                            {sections.map((section) => <option key={section}>{section}</option>)}
                        </select>
                    </div>

                    <div
                        className="guide-blocks"
                        ref={navigation.reader}
                        onScroll={navigation.handleReaderScroll}
                    >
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
                                    ref={(element) => { navigation.blockElements.current[index] = element; }}
                                    className={`guide-block ${isActive ? 'is-active' : ''}`}
                                    aria-current={isActive ? 'step' : undefined}
                                >
                                    {startsSection && <p className="section-label">{item.section}</p>}

                                    <button
                                        className="block-title"
                                        onClick={() => navigation.navigateToBlock(index)}
                                    >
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
