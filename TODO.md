# Project Backlog

Add rough notes or checkbox items under the appropriate heading. Screenshots,
examples, and what you expect to happen are useful, but not required.

## Workflow

- Discuss: questions and ideas to clarify together before implementation.
- Ready: agreed tasks to implement when asked to work through this backlog.
- In progress: tasks currently being worked on.
- Review: implemented changes awaiting your check; keep these unchecked.
- Done: reviewed and accepted items, marked with `[x]`.
- Do not automatically implement every item just because it is listed here.
- Leave changes uncommitted by default so they can be reviewed on the PC.
- When you explicitly say you are remote, cohesive commits are welcome for later review.
- Do not infer whether you are remote from the machine running the app.

## Discuss

- [ ] Add an explicit piece-kind filter to selectors so guides can distinguish
  edges, corners, and centers without overloading `~`. Unqualified partial
  selectors should continue to include every matching kind; settle syntax such
  as `edge U~:U` before implementation.
- [ ] Explore non-action puzzle references such as `` `R` ``. Decide how
  authoring distinguishes faces, moves, pieces, slots, and stickers before
  making references interactive or clickable. Preserve the existing convention
  that `@` identifies a physical piece rather than a slot.

## Ready

## In Progress

## Review

- [ ] Persistent guide isolation: keep relevant pieces colored across blocks,
  make unrelated stickers colorless, and compose isolation with highlights.
- [ ] Full 3x3 beginner guide: review the adapted seven-step layer method,
  especially algorithm holding angles and pacing on a physical cube.
- [ ] Guide highlights: mute non-selected stickers toward grey so selected
  stickers remain readable when the cyan outline blends into the puzzle.
- [ ] 3x3 White Cross guide: teach edge recognition, the daisy technique,
  center matching, representative insertions, and a final two-part check.

- [ ] Tutorial scrolling: activate the block nearest the reader's midpoint,
  with enough space above and below to center the first and last blocks.
- [ ] Backward tutorial navigation: animate inverse rotations while scrolling
  to earlier blocks instead of jumping directly to their state. The destination
  block becomes active before reconstruction begins.
- [ ] Inline guide actions: execute recognized Markdown code spans, show every
  action in its explanatory sentence, and highlight the current atomic move.
  Unknown spans remain visible and emit an authoring warning.
- [ ] Guide options: persist an auto-play toggle and 0.5x-2x playback speed,
  applying timing consistently to moves, reverse playback, and camera focus.

## Done

<!-- Move accepted items here and mark them with [x]. -->
