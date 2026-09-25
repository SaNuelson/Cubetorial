# Navigation and player flow

Routes are explicitly registered in `app/routes.ts`. The shared puzzle picker renders its outlet when a child is active.

| URL                      | Screen                                       |
|--------------------------|----------------------------------------------|
| `/`                      | Guides or Sandbox                            |
| `/guides`                | Puzzles with guides in the selected language |
| `/guides/:puzzle`        | Available guides for the puzzle and language |
| `/guides/:puzzle/:guide` | Guide player                                 |
| `/sandbox`               | All playable puzzles                         |
| `/sandbox/:puzzle`       | Sandbox player                               |

Canonical puzzle IDs are `3x3` and `skewb`; the original capitalized `Skewb` URL is also accepted. Both demos use
`first-moves`. Unsupported IDs and paths show a not-found view.

Language defaults to English and persists in local storage when available. Unavailable languages produce an empty
picker, without silent fallback. Only English content ships.

Sandbox supports base/inverse moves, orbit, undo/redo, scramble, and reset. Move controls lock during animation; reset
cancels it. Scramble starts a new state and clears history.

The guide player keeps puzzle and controls visible alongside desktop text or above phone text. Explicit block navigation
scrolls without duplicate activation; reading-position scrolling activates and plays a block. Section selection jumps to
its first block. Playback stays within the active block instead of automatically scrolling onward.

The disconnected workbench wrappers and empty viewer placeholders have been replaced by shared session/presentation
components.
