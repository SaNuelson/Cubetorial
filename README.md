# Cubetorial

Cubetorial helps people learn twisty puzzles through authored explanations and synchronized puzzle visualization. This
repository is the early TypeScript/web port of the Unity app, targeting phones first.

## Stack and status

- React 18 and TypeScript, with React Router 7 framework mode and Vite.
- Client-side app (`ssr: false`), with Three.js, React Three Fiber, and Drei for presentation.
- Plain TypeScript puzzle model with Rubik3, generated Rubik4, and Skewb factories.
- Procedural 3x3, 4x4, and Skewb geometry, stickers, orientation, and animated turns.
- Sandbox with orbit, inverse moves, undo/redo, scramble, and reset.
- Markdown guide interpreter and deterministic guide player.

Try `/sandbox/3x3`, `/sandbox/4x4`, `/sandbox/skewb`, or the English guides under `/guides`. Translations, complete beginner
curricula, and piece-drag gestures remain future work.

## Development

```bash
npm ci
npm run dev
```

Use the URL printed by the server (normally <http://127.0.0.1:5173/>). For a phone on the same WiFi, run
`npm run dev:lan` and open `http://<your-PC-LAN-IP>:5174`. The PC must remain awake and its firewall must allow the
connection.

`npm run build` generates route types, checks TypeScript, and builds the app. `npm run preview` serves `build/client`.
Deploy that directory with SPA fallback to `index.html` for deep links.

### GitHub Pages

The [Pages workflow](.github/workflows/pages.yml) runs the unit tests, lint, TypeScript build and a Chromium smoke
test against the compiled app. Only successful builds on `main` are deployed; pull requests run checks without
publishing. GitHub Pages needs to be enabled once under **Settings → Pages → Source → GitHub Actions**.

The default development URL stays at `/`. The workflow sets `CUBETORIAL_BASE_PATH=/Cubetorial/` for the
repository-specific URL (both the router and asset paths). It copies `index.html` to `404.html` so direct links and
reloads work on static hosting; these initial deep-link requests return HTTP 404 before the client router renders
the requested page. A root custom domain would need the base set to `/` instead.

Expected site: <https://sanuelson.github.io/Cubetorial/>.

`npm test` runs unit tests; `npm run lint` checks the source. `npm run test:e2e` runs desktop and phone tests using
installed Microsoft Edge, starting a LAN server if necessary. Screenshots go to the ignored `test-results/` directory.

[C# parity fixtures](tools/model-fixtures/README.md) make normal tests independent of Unity and .NET. Regenerate catalog
thumbnails from the actual models with `node tools/render-thumbnails.mjs` while the LAN server is running.

## Documentation

The [guide authoring kit](tools/guide-kit/README.md) generates exact 3x3 setup scrambles and bridges between states
using two-phase or bounded optimal search. It runs separately from the app.

Use [TODO.md](TODO.md) for ideas, agreed tasks, and changes awaiting review.

Start with the [documentation index](docs/index.md)
and [current versus target assessment](docs/architecture/current-vs-target.md). [CONTEXT.md](CONTEXT.md) defines the
domain vocabulary.

`app/` owns routing and the app shell. `src/` contains the puzzle model, reusable presentation, and features. Temporary
procedural visuals live under `src/presentation/procedural/`.
