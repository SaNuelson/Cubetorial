import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, ChevronLeft, ChevronRight, SkipBack, SkipForward, Play, Pause, RotateCcw } from 'lucide-react';
import type { Guide } from '../../domain/guides/types';
import { PuzzleSession } from '../puzzleSession';
import type { PuzzleEntry } from '../puzzleCatalog';
import { compileGuide } from './compileGuide';
import { GuideController } from './guideController';
import PuzzleViewer from '../../components/PuzzleViewer';
import { IconButton } from '../../components/IconButton';

export function GuidePlayer({ entry, guide }: { entry: PuzzleEntry; guide: Guide }) {
  const compiled = useMemo(() => {
    try {
      const session = new PuzzleSession(entry.create());
      const controller = new GuideController(session, compileGuide(guide, session.puzzle));
      return { session, controller };
    } catch (error) { return { error: (error as Error).message }; }
  }, [entry, guide]);
  if ('error' in compiled) return <main className="catalog-shell"><h1>Guide unavailable</h1><p role="alert">{compiled.error}</p><Link to={`/guides/${entry.id}`}>Back to guides</Link></main>;
  return <Player entry={entry} guide={guide} session={compiled.session} controller={compiled.controller} />;
}

function Player({ entry, guide, session, controller }: { entry: PuzzleEntry; guide: Guide; session: PuzzleSession; controller: GuideController }) {
  const snapshot = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot);
  const reader = useRef<HTMLDivElement>(null);
  const elements = useRef<(HTMLElement | null)[]>([]);
  const suppressScroll = useRef(false);
  const scrollTimer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => { controller.dispose(); clearTimeout(scrollTimer.current); }, [controller]);
  const block = controller.blocks[snapshot.block];
  function navigate(index: number) {
    const next = Math.max(0, Math.min(controller.blocks.length - 1, index));
    suppressScroll.current = true;
    controller.seek(next);
    controller.play();
    const element = elements.current[next];
    if (element && reader.current) reader.current.scrollTop = element.offsetTop - reader.current.offsetTop - 12;
    clearTimeout(scrollTimer.current);
    scrollTimer.current = setTimeout(() => { suppressScroll.current = false; }, 150);
  }
  function onScroll() {
    if (suppressScroll.current || !reader.current) return;
    const top = reader.current.getBoundingClientRect().top + 45;
    let closest = 0; let distance = Infinity;
    elements.current.forEach((element, index) => {
      if (!element) return;
      const candidate = Math.abs(element.getBoundingClientRect().top - top);
      if (candidate < distance) { closest = index; distance = candidate; }
    });
    if (closest !== controller.getSnapshot().block) { controller.seek(closest); controller.play(); }
  }
  return <main className="player-shell guide-shell">
    <header className="page-header"><Link className="back-link" to={`/guides/${entry.id}`}><ArrowLeft size={20} />Guides</Link><h1>{guide.title}</h1><span className="mode-label">{entry.name}</span></header>
    <div className="guide-layout">
      <div className="guide-stage">
        <PuzzleViewer session={session} definition={entry.view} effects={snapshot.effects} viewKey={String(snapshot.revision)} />
        <div className="playback">
          <div className="toolbar">
            <IconButton label="Previous block" disabled={snapshot.block === 0} onClick={() => navigate(snapshot.block - 1)}><SkipBack /></IconButton>
            <IconButton label="Previous action" disabled={snapshot.action === 0 && !snapshot.busy} onClick={() => controller.previous()}><ChevronLeft /></IconButton>
            <IconButton label={snapshot.playing ? 'Pause' : 'Play'} onClick={() => snapshot.playing ? controller.pause() : controller.play()}><>{snapshot.playing ? <Pause /> : <Play />}</></IconButton>
            <IconButton label="Next action" disabled={snapshot.busy || snapshot.action >= block.moves.length} onClick={() => void controller.next()}><ChevronRight /></IconButton>
            <IconButton label="Next block" disabled={snapshot.block === controller.blocks.length - 1} onClick={() => navigate(snapshot.block + 1)}><SkipForward /></IconButton>
            <IconButton label="Replay block" onClick={() => controller.replay()}><RotateCcw /></IconButton>
          </div>
          <span className="playback-position" role="status">Block {snapshot.block + 1} of {controller.blocks.length} · Action {snapshot.action} of {block.moves.length}</span>
        </div>
      </div>
      <section className="guide-reading">
        <div className="section-picker"><label htmlFor="section">Section</label><select id="section" value={block.section} onChange={(event) => navigate(controller.blocks.findIndex((item) => item.section === event.target.value))}>{[...new Set(controller.blocks.map((item) => item.section))].map((section) => <option key={section}>{section}</option>)}</select></div>
        <div className="guide-blocks" ref={reader} onScroll={onScroll}>
          {controller.blocks.map((item, index) => <article ref={(element) => { elements.current[index] = element; }} key={index} className={`guide-block ${index === snapshot.block ? 'is-active' : ''}`} aria-current={index === snapshot.block ? 'step' : undefined}>
            {(index === 0 || controller.blocks[index - 1].section !== item.section) && <p className="section-label">{item.section}</p>}
            <button className="block-title" onClick={() => navigate(index)}><span className="block-number">{String(index + 1).padStart(2, '0')}</span><h2>{item.block.title}</h2></button>
            {item.block.body.split(/\n\s*\n/).map((paragraph, i) => <p key={i}>{paragraph}</p>)}
          </article>)}
        </div>
      </section>
    </div>
  </main>;
}
