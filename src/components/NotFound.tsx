import { Link } from 'react-router';

export function NotFound() {
    return <main className="catalog-shell"><h1>Not found</h1><p>This puzzle or guide is not available.</p><Link to="/">Back
        to Cubetorial</Link></main>;
}
