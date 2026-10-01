# Cubetorial

Cubetorial is an educational twisty-puzzle app centered on authored guides, puzzle state, and visual explanation.

## Language

**Guide**:
An authored learning path for a puzzle, such as a beginner method or a case catalogue. A guide is educational content,
not solver output. _Avoid_: Tutorial, lesson, walkthrough

**Guide Player**:
The surface where a user reads a guide while the puzzle view demonstrates the active explanation. _Avoid_: Sandbox,
tutorial screen

**Guide Section**:
A hierarchical division of a guide that organizes blocks and may establish an initial puzzle state. A top-level Guide
Section is normally a solving phase, such as the White Cross or middle layer. _Avoid_: Chapter, module

**Guide Subsection**:
A Guide Section nested inside another Guide Section, usually grouping configuration cases within a solving phase. The
term is relative to its parent; it uses the same underlying model as any other Guide Section. _Avoid_: Block, step

**Guide Block**:
One leaf explanation unit with optional actions. It can be text-only, visual-only, or contain multiple moves, but does
not contain sections or other blocks.
_Avoid_: Step, slide, move

**Guide Action**:
An authored instruction in a guide block, such as a move, view focus, sticker highlight, or annotation. Actions are
visible inline parts of the explanation rather than an invisible script. _Avoid_: Command, animation, hidden directive

**Action Label**:
A reader-facing description of a guide action. It communicates intent without exposing authoring syntax or symbolic
punctuation. _Avoid_: Directive, source text

**Action Alias**:
An author-supplied Action Label used when an automatically generated label would be awkward or overly technical. It
changes only how the action reads, never what the action does. An empty Action Alias makes the action invisible in the
explanation without preventing its execution. _Avoid_: Alternate action, display command

**State Setup**:
An optional starting state for a section or block, established from solved or by continuing from the preceding state.
_Avoid_: Scramble, reset

**White Cross**:
The four white edge pieces solved around the white center, with each second sticker also matching its adjacent center.
It is a solving phase, not merely a white plus on one face.

**Daisy**:
A temporary arrangement with the four white edge stickers surrounding the yellow center. It is an intermediate technique
for building the White Cross, not a solved state.

**Layer**:
The pieces and stickers associated with one outer slice of a puzzle. A layer is solved only when its face color and the
adjacent rows both match their centers.

**Algorithm**:
An ordered Move sequence used to transform a recognized case while preserving puzzle structure already solved in an
earlier phase. _Avoid_: Formula, magic sequence

**Orientation**:
Which directions a Piece's stickers face, independent of whether that Piece occupies its correct Slot.

**Position**:
The Slot occupied by a Piece, independent of whether that Piece has the correct Orientation.

**Puzzle**:
A twisty puzzle with faces, pieces, slots, stickers, legal moves, and solved-state rules. _Avoid_: Cube (except for
cube-specific discussion)

**Puzzle Family**:
A concrete supported kind of puzzle with its own topology and move set, such as Rubik3, Rubik4, or Skewb. Cube orders
may share a generator while remaining distinct families for guide compatibility. _Avoid_: Cube type

**Puzzle Reference**:
A symbolic name in guide content identifying a puzzle family, move, slot, piece, sticker, or face. _Avoid_: Scene
reference

**Puzzle Model**:
The definition of puzzle topology, state, legal moves, and validity rules. _Avoid_: Visual model

**Puzzle State**:
A particular arrangement and orientation of pieces in slots. _Avoid_: Scramble

**Move**:
A legal puzzle-native transformation expressed as transfers between slots and orientation changes. _Avoid_: Animation,
view rotation

**Piece**:
A physical puzzle part that moves between slots and carries stickers. _Avoid_: Cubie, cubelet

**Slot**:
A position on the puzzle that can be occupied by a piece. Its identity stays fixed when a different piece occupies it.
_Avoid_: Cell

**Spatial Position**:
Optional coordinates attached to generated pieces and slots for presentation. They locate repeated centers and edge
pieces without making coordinates their logical identity or adding rendering concerns to move definitions.

**Sticker**:
A visible facelet on a piece, selectable by current slot or physical piece identity. _Avoid_: Color square

**Face**:
A named puzzle side or direction used by stickers, moves, and notation. _Avoid_: Side

**Puzzle View**:
The visible representation of a puzzle, including its movement and explanatory highlights. _Avoid_: Puzzle model

**Visual Annotation**:
A temporary visual explanation, such as a highlight, arrow, marker, ghost target, or text callout. _Avoid_: Decoration,
gizmo

**Isolation**:
A persistent visual context that keeps selected puzzle stickers colored while making everything else colorless. It is
replaced by a later Isolation or explicitly cleared, and remains independent from temporary highlights.

**Sandbox**:
A secondary surface for exploring a puzzle freely outside a guide. _Avoid_: Main mode
