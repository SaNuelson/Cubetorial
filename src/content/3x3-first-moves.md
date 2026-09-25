---
guideId: 3x3.first-moves
family: Rubik3
---

# Meet the 3x3

Follow one corner, turn a face, and discover how a move can be undone.

## Pieces and places

> #

### A piece and its home

The white, red, and green corner belongs between the top, right, and front faces. Its home is called URF.

> face URF U
> show @URF
> text @URF:F "White, red, green"

### Follow the corner

A right-face turn moves four corners and four edges together. Watch the highlighted corner leave its home.

> show @URF
> move R

### Bring it back

The apostrophe means the inverse move. R followed by R' returns every affected piece to its starting place.

> move R'
> show URF

## A short sequence

> # R U R' U'

### Start from a known case

This position comes from four moves. A guide can load a known position so you can study the same case more than once.

> face F U
> show U~:U

### Reverse the sequence

Undo the moves in reverse order, reversing each turn. The puzzle returns to solved.

> move U
> move R
> move U'
> move R'

### Look for the idea

Moves change where pieces are and how they are oriented. The physical pieces keep their colors, even as their positions
change.
