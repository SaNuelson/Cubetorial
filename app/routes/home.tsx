import { NavLink } from 'react-router';

export function meta() {
  return [{ title: 'Cubetorial' }];
}

export default function HomeRoute() {
  return (
    <main className="menu-shell">
      <section className="menu-panel">
        <p className="eyebrow">Cubetorial</p>
        <h1>Choose a mode</h1>
        <nav className="mode-list" aria-label="Cubetorial modes">
          <NavLink to="/sandbox">Sandbox</NavLink>
          <NavLink to="/guide">Guide</NavLink>
        </nav>
      </section>
    </main>
  );
}
