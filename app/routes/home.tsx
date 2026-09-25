import { ArrowUpRight, BookOpen, Box } from 'lucide-react';
import { Link } from 'react-router';

export function meta() {
    return [{title: 'Cubetorial'}];
}

export default function HomeRoute() {
    return <main className="catalog-shell home-shell">
        <header className="brand"><span className="brand-mark" aria-hidden="true"><i/><i/><i/><i/></span>Cubetorial
        </header>
        <h1>A new turn.</h1><p className="intro">Choose a puzzle. Find your next idea.</p>
        <nav className="mode-list" aria-label="Modes">
            <Link to="/guides"><BookOpen/>
                <div><h2>Guides</h2><p>Small discoveries, one move at a time.</p></div>
                <ArrowUpRight/></Link>
            <Link to="/sandbox"><Box/>
                <div><h2>Sandbox</h2><p>Turn, explore, and start again.</p></div>
                <ArrowUpRight/></Link>
        </nav>
    </main>;
}
