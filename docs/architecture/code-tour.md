# Code tour

Cubetorial has a functional core around immutable data and two stateful coordinators for interactive playback. React
stays at the application edge: routes choose features, components render snapshots, and hooks synchronize those
components with browser APIs.

## Follow one guide action

1. `src/content/` contains the authored Markdown.
2. `domain/guides/markdown.ts` parses its heading hierarchy into recursive sections and leaf blocks defined in
   `domain/guides/types.ts`.
3. `features/guides/compileGuide.ts` resolves symbolic selectors and calculates the puzzle state and view state after
   every action.
4. `GuideController` moves through those precomputed boundaries and asks `PuzzleSession` to animate puzzle moves.
5. `GuidePlayer` subscribes to the controller and renders the current snapshot.
6. `PuzzleViewer` passes model and view state into the React Three Fiber scene.
7. `PuzzleScene` derives each piece pose from the model state; `PuzzlePiece` renders its body, stickers, and emphasis.

The compiler is deliberately a pure transformation. `GuideController` and `PuzzleSession` are classes because they own
changing state, subscriptions, cancellation, and playback lifecycles.

## Main ownership boundaries

| Area | Owns | Does not own |
|---|---|---|
| `domain/model` | Puzzle topology, pieces, slots, orientation, moves, immutable states | Animation or UI |
| `domain/guides` | Guide document structure and Markdown syntax | Puzzle instances or rendering |
| `features/puzzleSession` | Animated transitions, history, pause, playback rate | Guide navigation |
| `features/guides` | Guide compilation, playback, reader navigation, options | Three.js geometry |
| `presentation` | Camera, piece poses, geometry, animation, `PuzzleViewState` | Guide syntax |
| `app` | URLs, route parameters, page composition | Puzzle rules |

## Guide feature files

- `GuidePlayer.tsx` composes the guide screen and connects its collaborators.
- `guideController.ts` owns playback commands and publishes the current guide snapshot.
- `compileGuide.ts` calculates deterministic action boundaries before playback starts.
- `useGuideReaderNavigation.ts` contains only DOM scrolling and resize synchronization.
- `useGuideOptions.ts` contains only persisted browser preferences.
- `GuideBlockBody.tsx`, `GuideOptions.tsx`, and `PlaybackControls.tsx` render focused pieces of the interface.

## Useful entry points

Start with `domain/model/base.ts` to understand puzzle vocabulary, then inspect one concrete definition such as
`domain/model/rubik3.ts`. `domain/model/cubeNxN.ts` shows how repeated pieces and move permutations are generated from
coordinates for larger cube orders. For guide behavior, read `domain/guides/types.ts`, `compileGuide.ts`, and
`guideController.ts` in that order. Read React components afterward; they should reveal wiring rather than hidden puzzle
rules.

Long files are not automatically refactoring targets. Puzzle definitions are mostly declarative data. A file deserves
splitting when it owns unrelated reasons to change, hides a state transition, or exposes internal machinery to callers.
