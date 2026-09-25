# Product vision

Cubetorial pairs authored explanations with synchronized puzzle animation so learners can understand each solving idea
while holding a physical puzzle. The primary experience is a mobile-first guide player delivered through the browser.

## Priorities

1. Guide player experience.
2. Puzzle visualization and animation.
3. Framework-independent puzzle model.
4. Sandbox interaction.
5. Rule-based interactive guides.
6. Solvers and image recognition.

## Guide experience

Keep the puzzle visible above the reading area, with reachable playback controls between them. A block contains a
coherent explanation, not necessarily a single move. Moves, view focus, highlights, and annotations appear inline in its
prose so the active instruction can be tied to playback. A block or section may carry separate state setup.

Scrolling activates the block nearest the reading position and executes its actions; scroll percentage does not directly
scrub animation. Provide previous/next block, previous/next action, and play/pause or replay. Sections should form a
continuous reading experience with sticky headings and an optional section navigator.

Sections or blocks may establish a known initial state. Without setup they continue from the preceding context. Case
catalogues may depart from that continuous state to demonstrate independent cases. Revisiting a block must reconstruct
its intended state deterministically rather than repeatedly applying actions to whatever state happens to remain.

## Selection and language

Home offers Guides and Sandbox. Both reuse a puzzle picker: sandbox shows playable puzzles; guides shows puzzles with
content in the selected language. Guide identity is shared across language variants. Language defaults to English and
persists locally, without silent fallback. Only English demos currently ship.

## Scope

Start with a short authored guide that makes its explanation visible. Support multiple puzzle families without adding
abstractions solely for hypothetical puzzles. Rubik3 and Skewb have model factories today; 4x4, Pyraminx, and shapemods
are future scope.

Pattern queries, completion checks, arbitrary-scramble adaptation, solver integration, and image import are future
capabilities. The port demonstrates playback with one short guide per puzzle, a substantial 3x3 White Cross lesson, and
a complete draft of the 3x3 beginner layer method. Additional learning paths and translations still need authoring.
