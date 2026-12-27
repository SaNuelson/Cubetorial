import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { Link, Outlet, useLocation, useMatch } from 'react-router';
import { guidesFor } from '../../src/features/guides/guideCatalog';
import { LanguageSelect, useLanguage } from '../../src/features/Language';
import { puzzleCatalog } from '../../src/features/puzzleCatalog';

export default function Puzzles() {
    const location = useLocation();
    const mode = location.pathname.startsWith('/sandbox') ? 'sandbox' : 'guides';
    const exact = useMatch({path: `/${mode}`, end: true});
    const {language} = useLanguage();
    if (!exact) return <Outlet/>;
    const puzzles = puzzleCatalog.filter((entry) => mode === 'sandbox' || guidesFor(entry.id, language).length);
    return <main className="catalog-shell">
        <header className="page-header"><Link className="back-link" to="/"><ArrowLeft
            size={20}/>Cubetorial</Link>{mode === 'guides' && <LanguageSelect/>}</header>
        <p className="eyebrow">{mode}</p><h1>Choose a puzzle</h1>
        <div className="puzzle-list">{puzzles.map((entry) => <Link className="puzzle-entry" key={entry.id}
                                                                   to={`/${mode}/${entry.id}`}>
            <img className="puzzle-thumbnail" src={`${import.meta.env.BASE_URL}images/${entry.id}.png`} alt={entry.name} width={608}
                 height={490}/>
            <div><h2>{entry.name}</h2><p>{entry.description}</p></div>
            <ArrowUpRight/>
        </Link>)}</div>
        {!puzzles.length && <p role="status">No guides are available in this language yet.</p>}
    </main>;
}
