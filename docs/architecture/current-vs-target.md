# Current versus target

Updated 2026-09-25. The reference is actual Unity source, which has evolved beyond its older docs.

## Implemented

| Area         | Current behavior                                                                                                           |
|--------------|----------------------------------------------------------------------------------------------------------------------------|
| Model        | Rubik3/Skewb topology, moves, state transitions, structural validation, inverse/double moves and sequences                 |
| Parity       | C#-generated move-table fixtures and 30 intermediate mixed-sequence states per family, plus known-move and invariant tests |
| Presentation | Procedural bodies and individually identified stickers; poses derived from slot/orientation; animated turns                |
| Session      | Committed state separate from animation, pause/resume, cancellation, reset, scramble, atomic undo/redo                     |
| Navigation   | Catalog-backed puzzle/guide pickers, working players, invalid-ID handling                                                  |
| Guides       | Markdown import/export, source-line errors, symbolic-reference resolution, deterministic action boundaries                 |
| Playback     | Action/block navigation, play/pause, replay, persistent auto-play and speed options, timed visual actions                 |
| Content      | Two short English demonstrations, language filtering and persistent selection                                              |
| Checks       | Unit tests, TypeScript build, ESLint, desktop/mobile Playwright and canvas-pixel checks                                    |

## Differences and limits

- Validation is stricter than C#: duplicate IDs/pieces, malformed permutations, incompatible slots, and invalid
  orientations are rejected. Physical reachability is not checked.
- Current C# IDs are `Rubik3` and `Skewb`; some older Unity tests expect obsolete IDs. URL IDs are separately mapped to
  `3x3` and `skewb`.
- Skewb views use -120 degrees around the outward corner axis, matching the move table; the original web placeholder's
  +120 was incorrect.
- Centers have one logical orientation. Generated center geometry is rotationally symmetric, so no artificial center
  twists are added to the model.
- Guide actions use a TypeScript union instead of reflection/ScriptableObjects. The grammar preserves headings, state
  setup, and source-bound inline actions, not arbitrary nested sections or rich HTML.
- Camera focus uses a short eased orbit, respects reduced-motion preferences, and yields to manual dragging.
  Highlights outline stickers without replacing their colors; annotations and highlights reset at block boundaries.
- Piece selectors follow physical pieces. Slot selectors resolve current occupants at each action boundary; during
  animation, selected stickers travel with their pieces until the next boundary.
- Pointer dragging orbits the camera. Piece-drag moves, candidate arrows, and saved progress are deferred.
- Geometry represents external pieces/stickers, not a manufacturer's internal mechanism or polished imported artwork.

## Next work

Review guide pacing on a physical phone, expand the White Cross vertical slice into complete guides and translations,
then add data-driven touch moves. New
puzzle families should arrive with parity fixtures and visual endpoint tests. Solvers, pattern matching, image import, a
backend, and a guide editor remain future scope.
