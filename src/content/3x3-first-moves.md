---
guideId: 3x3.first-moves
family: Rubik3
---

# Meet the 3x3

Follow one corner, turn a face, and discover how a move can be undone.

## Pieces and places

> #

### A piece and its home

The white, red, and green corner belongs between the top, right, and front faces. Its home is called URF. We can
`focus URF U` on its home, `show @URF` wherever the physical piece travels, and
`text @URF:F "White, red, green"` directly on its front sticker.

### Follow the corner

A right-face turn moves four corners and four edges together. Keep `show @URF` on the corner, then use `move R` and
watch it leave its home.

### Bring it back

The apostrophe means the inverse move. Use `move R'` to return every affected piece to its starting place, then
`show URF` to confirm the home slot is occupied again.

## A short sequence

> # R U R' U'

### Start from a known case

This position comes from four moves. A guide can load a known position so you can study the same case more than once.
From the front view, use `focus F U`, then `show U~:U` to inspect the top layer.

### Reverse the sequence

Undo the moves in reverse order with `move U R U' R'`. The puzzle returns to solved as each turn is performed.

### Look for the idea

Moves change where pieces are and how they are oriented. The physical pieces keep their colors, even as their positions
change.
