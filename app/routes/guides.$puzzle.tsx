import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { Link, Outlet, useMatch, useParams } from 'react-router';
import { NotFound } from '../../src/components/NotFound';
import { guidesFor } from '../../src/features/guides/guideCatalog';
import { LanguageSelect, useLanguage } from '../../src/features/Language';
import { findPuzzle } from '../../src/features/puzzleCatalog';

export default function PuzzleGuideSelection() {
    const {puzzle} = useParams();
    const exact = useMatch({path: '/guides/:puzzle', end: true});
    const {language} = useLanguage();
    const entry = findPuzzle(puzzle);
    if (!entry) return <NotFound/>;
    if (!exact) return <Outlet/>;
    const guides = guidesFor(entry.id, language);
    return <main className="catalog-shell">
        <header className="page-header"><Link className="back-link" to="/guides"><ArrowLeft
            size={20}/>Puzzles</Link><LanguageSelect/></header>
        <p className="eyebrow">{entry.name}</p><h1>Choose a guide</h1>
        <div className="mode-list">{guides.map((item) => <Link key={item.slug} to={`/guides/${entry.id}/${item.slug}`}>
            <div><h2>{item.guide.title}</h2><p>{item.guide.description}</p></div>
            <ArrowUpRight/></Link>)}</div>
        {!guides.length && <p role="status">No guides are available in this language yet.</p>}
    </main>;
}
