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

- [ ] Replace hidden block actions with inline guide actions embedded in prose.
  Proposed syntax uses recognized commands inside Markdown code spans, such as
  `` `focus URF` `` and `` `move R U R2` ``. A visible move sequence should
  compile into atomic turns so the currently animating rotation can be
  highlighted within the sentence. Decide how focus, highlights, annotations,
  setup directives, and reverse playback should appear and behave before
  migrating the parser and bundled guides.

## Ready

## In Progress

## Review

- [ ] Tutorial scrolling: activate the block nearest the reader's midpoint,
  with enough space above and below to center the first and last blocks.
- [ ] Backward tutorial navigation: animate inverse rotations while scrolling
  to earlier blocks instead of jumping directly to their state. The destination
  block becomes active before reconstruction begins.

## Done

<!-- Move accepted items here and mark them with [x]. -->
