# Current versus target

Assessment on 2026-09-24 against this repository and the local Unity README and Docs/. This describes source inspection, not verified behavioral parity with Unity.

The port retains the intended model/presentation separation. Its main gap is implementation coverage: navigation has replaced access to the earlier workbench, while the guide system has not been ported. Unity's implemented-feature list must not be read as this repository's status.

| Area | Current port | Target or gap |
| --- | --- | --- |
| Runtime | React Router framework mode, React, TypeScript, Vite; SPA mode | Browser replaces Unity; phone-first experience remains the goal |
| Puzzle model | `src/domain/model/base.ts`, Rubik3 and Skewb factories; moves transfer pieces and update orientation | Preserve C# semantics; add parity and invariant tests before claiming a complete port |
| Validation | State length, piece/slot count, solved kind compatibility, lookup errors | Full state/move validity and serialization are not implemented |
| Puzzle view | `PuzzleScene.tsx` places labeled boxes by slot and colors each by its first sticker | Correct geometry, individual stickers, and visible orientation are missing |
| Animation | Move metadata includes pivots, axes, and angles | Scene does not consume that metadata for animated turns; state changes immediately |
| Workbench | `PuzzleWorkbench.tsx` contains family selection, move buttons, reset, and orbit camera | `guide.tsx` and `sandbox.tsx` wrappers are not in the active route config |
| Navigation | Home, shared picker, guide list, dynamic player routes | Player routes currently show headings only |
| Catalog | Hardcoded `3x3`, `Skewb`, `Pyraminx`, and `beginner` entries | No catalog, language filter, or unavailable-ID validation; Pyraminx has no model factory |
| Guides | Placeholder `GuideViewer` and guide route | No guide types, content loader, Markdown parser, player, setup execution, or annotations |
| Controls | OrbitControls and buttons in disconnected workbench | Slot-based pointer selection and touch gestures are unimplemented |
| Verification | Build script generates route types and checks TypeScript | No automated model, guide, or browser test suite |

## Practical drift

- Rendering ignores `PlacedPiece.orientation`; permutation changes alone do not establish a correct puzzle visualization.
- Guide availability cannot yet be inferred from the placeholder lists. The shared picker is aligned with the desired UX, but both contexts currently expose the same entries.
- The old workbench's `guide` mode is a boundary demonstration, not authored guide playback.
- URL puzzle values (`3x3`, `Skewb`) and model family IDs (`Rubik3`, `Skewb`) need explicit catalog mapping when wired up.
- Route comments still mention `/puzzles` although the configured public prefix is `/guides`.
- `src/components/ PuzzleViewer.tsx` has a leading space in its filename and is a placeholder.
- `preview` targets a server artifact despite SPA configuration; `lint` has no local ESLint setup. Neither should be advertised as a verified workflow.

## Suggested migration order

1. Verify model parity with move/inverse, move-order, orientation, and invalid-state cases; use C# fixtures where possible.
2. Connect catalog-backed player routes to reusable presentation, with explicit invalid-ID handling.
3. Render individual stickers and orientation, then animate moves using view definitions.
4. Port guide data and authoring format, resolving symbolic references in a separate player coordinator.
5. Deliver one short replayable guide, then implement language filtering and the specified touch controls.

This documentation update does not change runtime behavior or repair these gaps.
