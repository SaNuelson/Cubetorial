# Guide Markdown compatibility

The TypeScript parser/exporter uses Markdown headings, setup directives, and inline guide actions. Bundled Markdown lives
in `src/content/`; catalog entries supply puzzle URL ID, guide slug, and language. An in-app authoring editor is not
implemented.

## Metadata and structure

Optional metadata `holding: D F` sets the canonical faces held up and front (yellow up, green front in the current
color scheme). The two faces must be perpendicular. Without it the frame is `U F`.
Moves and setup sequences use this frame. Inline `hold D F` changes it explicitly; `move x`, `move y`, and `move z`
rotate the holding frame using standard cube rotation directions, with prime and half-turn suffixes supported.
These changes persist across blocks and are restored by guide navigation. Camera orbit does not change move meanings.
Focus targets and piece/slot selectors retain canonical identities. An empty alias can hide a holding action, for
example `hold D F as ""`.

```markdown
---
guideId: 3x3.beginner
family: Rubik3
---

# Beginner Method

Learn a practical first method for solving a 3x3 cube.

## First layer

### Corner cases

#### White on the side

Find an edge that belongs in the white cross.
```

`guideId` identifies the guide concept across language variants; `family` is a symbolic family reference. The first H1
is the title, with following text as description. H2 creates top-level sections. Deeper headings follow normal Markdown
hierarchy: a heading with child headings becomes a nested section, while a leaf heading becomes a block. Block
paragraphs become explanation text. Sections may contain blocks and subsections to any Markdown-supported depth.

The Guide Player opens on the top-level section index. Entering a section replaces the reader with that section's direct
blocks and subsection links. A subsection opens the same way, and its sticky title returns to the parent section.

Language is catalog metadata. Selection defaults to English and persists locally; unavailable languages show no guides
rather than silently falling back.

## State setup

Quoted directive lines establish a section or block's starting state:

| Directive       | Meaning                                   |
|-----------------|-------------------------------------------|
| `> # R U R' U'` | Load solved state, then apply setup moves |
| `> R U R' U'`   | Apply setup moves to the preceding state  |

With no setup, continue the inherited state. The player validates and resolves references; parsing needs no
model/rendering instances.

## Inline actions

Executable actions are embedded in the explanation as Markdown code spans. They remain visible to the reader and run in
the order in which they occur in the text.

```markdown
To follow the corner, `focus URF U`, keep `show @URF` on it, then use `move R U R2`.
```

| Inline action                                           | Meaning                                      |
|---------------------------------------------------------|----------------------------------------------|
| `` `move R U R2` ``                                     | Apply one or more moves in sequence          |
| `` `focus F U` ``                                       | Focus a piece or face, with optional up axis |
| `` `show DF~:F` ``                                      | Highlight selected stickers                  |
| `` `show UF:U UR:U UB:U UL:U as "U edges"` ``          | Highlight selectors using a readable alias  |
| `` `isolate @UF @UR @UB @UL as ""` ``                 | Keep selected pieces colored across blocks  |
| `` `isolate none as ""` ``                            | Clear persistent isolation                   |
| `` `text DF~:F "These faces are next"` ``               | Annotate selected stickers                   |
| `` `focus F U as ""` ``                                | Focus without rendering an inline label      |

A move sequence compiles into atomic turns so playback can highlight the current token. Other actions highlight their
whole code span. Piece focus resolves the occupied slot. A code span without a recognized directive remains ordinary
visible code and emits an authoring warning. Hidden action directives such as `> move R` are invalid.

The guide player formats executable spans for readers rather than displaying their source syntax. Moves show only their
notation; focus reads as `face ...`; highlights use compact grouped labels such as `piece U, D, L, R, F, B`; annotations
read as `label ...`. Any action may end with `as "..."` to supply an Action Alias when generated text would be clumsy.
An empty alias executes the action but omits it from the explanation; a standalone hidden action does not leave an empty
paragraph. State Setup retains its quoted-line syntax. The Markdown source remains unchanged for round trips and
authoring diagnostics.

Isolation persists across blocks until another `isolate` action replaces it or `isolate none` clears it. Physical-piece
selectors follow their pieces through moves; slot selectors continue to describe positions. Isolation removes color
from unrelated stickers, while `show` remains a temporary outline and lighter dimming for the current explanation.

## Sticker selectors

Selectors use `slot:faces` by default; `@` changes the target to physical piece identity. `~` permits extra face letters
in the target ID.

| Selector          | Meaning                                                      |
|-------------------|--------------------------------------------------------------|
| `URF:UR`          | U and R stickers at the exact URF slot                       |
| `@URF:UR`         | Physical URF piece's U and R stickers wherever it is         |
| `URF` or `URF:`   | Whole URF slot                                               |
| `@URF` or `@URF:` | Whole physical URF piece                                     |
| `:UR`             | U and R stickers by current slot position                    |
| `@:UR`            | Physical stickers whose home faces include U or R            |
| `UR~:U`           | U stickers at slots containing U and R, such as UR, URF, URB |
| `@UR~:U`          | U stickers on physical pieces whose home IDs contain U and R |
| `DF~:F`           | F stickers at slots containing D and F                       |
| `@DF~:F`          | F stickers on physical pieces whose home IDs contain D and F |

`U~:U` is the whole U-facing layer, including corners, edges, and the center. Use the four exact edge selectors when a
guide needs only the cross edges, and add an Action Alias when that selector list should have a short reader-facing name.

These examples come from cube notation. Preserve family-specific reference resolution instead of assuming every puzzle
uses the same face letters.

## Migration checks

Tests cover the migrated Unity fixture, bundled-guide round trips, source-bound move sequences, unknown-code warnings,
quoted annotations, focus up direction, multiple highlights, selector resolution, and playback cancellation. Malformed
actions and unresolved references report source lines. Only recognized inline directives are executable.
