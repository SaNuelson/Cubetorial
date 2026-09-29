# Architecture

Retain the Unity project's domain boundaries while replacing its runtime and UI with TypeScript, React, React Router,
and React Three Fiber.

## Puzzle model

`src/domain/model/` owns topology, pieces, slots, orientation, state, and moves. Keep it independent of React, Three.js,
browser objects, and guide data. Model operations return the next puzzle state; animation timing must not define puzzle
rules. Validation, queries, and serialization belong here as they are ported.

Tests compare definitions and mixed-sequence states with C#-generated fixtures for both families. Structural validation
is intentionally stricter; physical reachability checking is future work.

## Puzzle presentation

`src/presentation/` consumes model state and owns rendering, animation, camera, highlights, and input affordances.
`puzzleViewDefinition.ts` describes move pivots, axes, and angles using tuple values. Keep disposable generators and
placeholder meshes in `src/presentation/procedural/`.

Procedural geometry or imported assets can implement the same presentation boundary. A future asset-backed view must
bind meshes and stickers to model identities, resolve orientations, and supply correct move geometry. Unity prefabs and
materials do not become browser assets automatically; no imported asset pipeline exists yet.

## Guide data and player

`src/domain/guides/` owns sections, blocks, setup, text, actions, and Markdown import/export. Its symbolic references
contain no model instances, Three.js objects, or React elements. The application compiler resolves them against the
selected puzzle.

The guide player coordinates guide content, model operations, and presentation. It owns active-block navigation,
deterministic replay, and action sequencing, including cancellation when navigating during playback. Presentation must
remain usable by sandbox without importing guide types.

```text
Puzzle Presentation -> Puzzle Model
Guide Player -> Guide Data
Guide Player -> Puzzle Model
Guide Player -> Puzzle Presentation
Guide Data -> neither model nor presentation types
Puzzle Model -> no UI or rendering framework
```

The compiler/controller live in `src/features/guides/`. The shared `PuzzleSession` owns animation progress and committed
state. Presentation ticks it; tests can advance it without rendering. Browser synchronization for reader scrolling and
persisted options stays in focused React hooks rather than leaking into the controller. See
the [orchestration decision](../adr/0001-guide-player-orchestrates-guide-and-presentation.md).

## Application structure

`app/` contains root document, styles, route configuration, and route modules. `src/` contains reusable components,
features, domain code, and presentation. Both directories are intentional. Route modules should resolve navigation
context and compose features; puzzle rules stay outside them.

Routes are explicitly registered in `app/routes.ts`. A `$puzzle` filename is descriptive here; the configured `:puzzle`
segment creates the parameter. Nested route components must render `Outlet` when showing children. Reusing one module at
two paths currently requires distinct route IDs.

Use PascalCase for React components and types, camelCase for ordinary TypeScript modules and values, and kebab-case for
feature folders. Existing parameter-bearing route filenames can remain while routing is explicit.
