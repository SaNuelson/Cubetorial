# Guide Markdown compatibility

This records the Unity guide authoring format as the compatibility target for a future TypeScript parser. No parser, guide assets, or import/export workflow exists in this port yet. Unity used Markdown to edit `TutorialGuide` assets; the web storage and authoring workflow is still undecided.

## Metadata and structure

```markdown
---
guideId: 3x3.beginner
family: Rubik3
---

# Beginner Method

Learn a practical first method for solving a 3x3 cube.

## First layer

### White cross

Find an edge that belongs in the white cross.
```

`guideId` identifies the guide concept across language variants; `family` is a symbolic family reference. The first H1 is the title, with following text as description. H2 creates sections; deeper headings create blocks under the current section. Block paragraphs become explanation text. Do not assume arbitrary nested section semantics until the parser contract is ported and tested.

Language metadata and fallback are not specified by this header. Preserve existing content compatibility when deciding how the catalog identifies language variants.

## Setup and actions

Quoted directive lines belong to the current section or block:

| Directive | Meaning |
| --- | --- |
| `> # R U R' U'` | Load solved state, then apply setup moves |
| `> R U R' U'` | Apply setup moves to the preceding state |
| `> move U` | Apply a move during playback |
| `> face F` | Focus the view on a piece or face reference |
| `> show DF~:F` | Highlight selected stickers |
| `> text DF~:F "These faces need to be solved next"` | Annotate selected stickers |

With no declared setup, continue the inherited state. The player resolves and validates symbolic references against the chosen puzzle. Parsing content must not require model or rendering instances. The optional up-direction argument for focus was only a future idea in Unity's docs.

## Sticker selectors

Selectors use `slot:faces` by default; `@` changes the target to physical piece identity. `~` permits extra face letters in the target ID.

| Selector | Meaning |
| --- | --- |
| `URF:UR` | U and R stickers at the exact URF slot |
| `@URF:UR` | Physical URF piece's U and R stickers wherever it is |
| `URF` or `URF:` | Whole URF slot |
| `@URF` or `@URF:` | Whole physical URF piece |
| `:UR` | U and R stickers by current slot position |
| `@:UR` | Physical stickers whose home faces include U or R |
| `UR~:U` | U stickers at slots containing U and R, such as UR, URF, URB |
| `@UR~:U` | U stickers on physical pieces whose home IDs contain U and R |
| `DF~:F` | F stickers at slots containing D and F |
| `@DF~:F` | F stickers on physical pieces whose home IDs contain D and F |

These examples come from cube notation. Preserve family-specific reference resolution instead of assuming every puzzle uses the same face letters.

## Migration checks

Port Unity parser/exporter fixtures with the implementation. Verify metadata, heading boundaries, quoted annotation text, setup versus action handling, slot versus piece selectors, and round trips. Define diagnostics for malformed directives and unknown references before treating imported content as playable. Guide rendering must treat authored text as content, not executable code.
