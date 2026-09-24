# Architecture

Retain the Unity project's domain boundaries while replacing its runtime and UI with TypeScript, React, React Router, and React Three Fiber.

## Puzzle model

`src/domain/model/` owns topology, pieces, slots, orientation, state, and moves. Keep it independent of React, Three.js, browser objects, and guide data. Model operations return the next puzzle state; animation timing must not define puzzle rules. Validation, queries, and serialization belong here as they are ported.

The port aims to preserve model semantics one-to-one, allowing idiomatic TypeScript representation. That is a goal, not a verified parity claim: migration tests must compare definitions, move results, orientation conventions, and invalid-input behavior with the Unity-free C# package.

## Puzzle presentation

`src/presentation/` consumes model state and owns rendering, animation, camera, highlights, and input affordances. `puzzleViewDefinition.ts` describes move pivots, axes, and angles using tuple values. Keep disposable generators and placeholder meshes in `src/presentation/procedural/`.

Procedural geometry or imported assets can implement the same presentation boundary. A future asset-backed view must bind meshes and stickers to model identities, resolve orientations, and supply correct move geometry. Unity prefabs and materials do not become browser assets automatically; no imported asset pipeline exists yet.

## Guide data and player

The planned guide layer owns authored sections, blocks, setup, text, and actions. Store guide-owned symbolic references, not model instances, Three.js objects, or React elements. A guide parser should preserve those references; runtime resolution belongs to the player.

The guide player coordinates guide content, model operations, and presentation. It owns active-block navigation, deterministic replay, and action sequencing, including cancellation when navigating during playback. Presentation must remain usable by sandbox without importing guide types.

```text
Puzzle Presentation -> Puzzle Model
Guide Player -> Guide Data
Guide Player -> Puzzle Model
Guide Player -> Puzzle Presentation
Guide Data -> neither model nor presentation types
Puzzle Model -> no UI or rendering framework
```

These guide boundaries are inherited design direction, not existing modules. See the [orchestration decision](../adr/0001-guide-player-orchestrates-guide-and-presentation.md).

## Application structure

`app/` contains root document, styles, route configuration, and route modules. `src/` contains reusable components, features, domain code, and presentation. Both directories are intentional. Route modules should resolve navigation context and compose features; puzzle rules stay outside them.

Routes are explicitly registered in `app/routes.ts`. A `$puzzle` filename is descriptive here; the configured `:puzzle` segment creates the parameter. Nested route components must render `Outlet` when showing children. Reusing one module at two paths currently requires distinct route IDs.

Use PascalCase for React components and types, camelCase for ordinary TypeScript modules and values, and kebab-case for feature folders. Existing parameter-bearing route filenames can remain while routing is explicit.
