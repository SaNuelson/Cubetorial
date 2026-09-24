# Cubetorial

Cubetorial helps people learn twisty puzzles through authored explanations and synchronized puzzle visualization. This repository is the early TypeScript/web port of the Unity app, targeting phones first.

## Stack and status

- React 18 and TypeScript, with React Router 7 framework mode and Vite.
- Client-side app (`ssr: false`), with Three.js, React Three Fiber, and Drei for presentation.
- Plain TypeScript puzzle model and Rubik3/Skewb factories.
- Navigation prototype and a procedural 3D workbench.

The current navigation reaches placeholder guide and sandbox players. The workbench still exists in source but is not registered in the active routes. Authored guides, localization, realistic puzzle geometry, and move animation are not implemented in this port.

## Development

```bash
npm ci
npm run dev
```

Use the URL printed by the server (normally <http://127.0.0.1:5173/>). For a phone on the same WiFi, run `npm run dev:lan` and open `http://<your-PC-LAN-IP>:5174`. The PC must remain awake and its firewall must allow the connection.

`npm run build` generates route types, checks TypeScript, and builds the app. Deploy `build/client` with SPA fallback to `index.html` for deep links. The current `preview` script targets a server build despite SPA mode; it is not a verified preview workflow. The `lint` script also exists without a configured ESLint dependency or config. There is no automated test suite yet.

## Documentation

Start with the [documentation index](docs/index.md) and [current versus target assessment](docs/architecture/current-vs-target.md). [CONTEXT.md](CONTEXT.md) defines the domain vocabulary.

`app/` owns routing and the app shell. `src/` contains the puzzle model, reusable presentation, and features. Temporary procedural visuals live under `src/presentation/procedural/`.
