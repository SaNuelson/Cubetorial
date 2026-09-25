---
guideId: 3x3.beginner
family: Rubik3
---

# Solve the 3x3

Solve the cube layer by layer: build the white layer, complete the middle, then finish the yellow layer.

## Before you turn

> #

### Pieces have fixed homes

`focus U F as ""`

Centers define the six face colors. Edges belong between two matching centers, and corners belong between three. Use
`show @U @D @L @R @F @B as "centers"` to see the pieces that never exchange places.

### Read move notation

A letter turns that face clockwise when you look directly at it. An apostrophe reverses the turn, and a 2 means a half
turn. Watch `move R R' U2`; the cube returns to solved.

### Keep the same front

The front, right, and left names depend on how you hold the cube. During an algorithm, keep the same face toward you.
This guide keeps white on `show U as "top"` and yellow on `show D as "bottom"` so its notation always matches the model.

## Make the daisy

> #

### Find the white edges

`focus D F as ""`
`isolate @UF @UR @UB @UL @D as ""`

The four white edge pieces are `show @UF @UR @UB @UL as "white edges"`. First gather their white stickers around the
yellow center. Their side colors do not need to match yet.

### Move a top edge to the daisy

> #

Follow `show @UF as "white-green edge"` while `move F2` carries it beside the yellow center in one half turn.

### Move a middle edge to the daisy

> # R

When a white edge is in the middle layer, move it to an open petal without displacing one already there. For this case,
use `move R' F2`.

### Flip a sideways petal

> # F2 B D' R

If a white edge reaches the daisy with white facing sideways, hold it on the right and use
`move R' D B'`.

## Build the white cross

### Match a petal to its center

> # F2 D

`focus F U as ""`
`isolate @UF @UR @UB @UL @U @F @R @B @L as ""`

The green side of this petal is under the wrong center. Follow `show @UF:F F:F as "green pair"` and turn
`move D'`.

### Turn the matched edge into place

Once both colors line up, use `move F2`. The white sticker joins the cross and the
green sticker still matches its center.

### Check all four edges

> #

`focus U F as ""`

Repeat the match-and-half-turn process for every petal. The cross is complete only when
`show UF:U UR:U UB:U UL:U as "white cross"` and all four side stickers match their centers.

## Solve the white corners

### Find a corner's home

> #

`isolate @UF @UR @UB @UL @URF @U @F @R as ""`

The white-red-green corner belongs between those three centers. Its home is `show URF as "white-red-green slot"`.
Find `show @URF as "white-red-green corner"` and move it into the bottom layer below that slot.

### Eject a misplaced top corner

> # R' D R

If a white corner is in the top layer but not solved, hold it at the top-front-right and use
`move R' D' R`.

### Turn white from bottom to front

> # D2 F D F'

If the target corner has white facing down, hold it at bottom-front-right and use
`move F D' F' D2`.

### Insert from the left

> # L D L' D'

With the corner below its home and white facing front-left, use `move D L D' L'`.

### Insert from the right

> # R' D' R D

With white facing front-right, use `move D' R' D R`.

### Complete the first layer

> #

Repeat the same search, alignment, and insertion for all four corners. The first layer is solved when
`show U~:U as "white face"` is solid and the top rows of all four side faces match their centers.

## Solve the middle layer

### Choose an edge without yellow

> #

`focus D F as ""`
`isolate @U~ @FR @FL @BR @BL @F @R @B @L as ""`

Look in the bottom layer for an edge without yellow. Turn the bottom until its front sticker matches the front center,
forming a vertical line. Its other color tells you whether the edge belongs to the left or right.

### Move an edge left

> # B D B' D' L' D' L D

This prepared edge matches the front center and belongs on the left. Use
`move D' L' D L D B D' B'`.

### Move an edge right

> # B' D' B D R D R' D'

This edge belongs on the right. Use `move D R D' R' D' B' D B`.

### Replace a trapped edge

If every bottom edge contains yellow, choose an incorrect middle edge and use either insertion algorithm to push it
out. Match the newly freed edge to a center, then insert it in the correct direction.

### Check two complete layers

> #

The white face and both rows above each side center should now be solved. Ignore the yellow layer while checking
`show U~ F R B L FR FL BR BL as "first two layers"`.

## Make the yellow cross

### Read only the yellow edges

> # B R D R' D' B'

`focus D F as ""`
`isolate @DF @DR @DB @DL @D as ""`

Ignore the yellow corners for now. Look only at `show DF:D DR:D DB:D DL:D as "yellow edge stickers"`; they form a dot,
an angle, a line, or a cross.

### Turn the pattern into a cross

Hold an angle at the back-right, or hold a line from left to right. Use
`move B D R D' R' B'`. Rematch and repeat if the cross is not complete yet.

## Make the yellow face

### Recognize the yellow corners

> # R D2 R' D' R D' R'

`isolate @D~ as ""`

The yellow cross is complete, but some corners point sideways. Count the yellow corner stickers on the bottom and use
the side stickers to choose the holding angle.

### Orient the corners

Keep yellow on the bottom and use `move R D R' D R D2 R'`. Recheck the pattern and
repeat from the matching angle until `show D~:D as "yellow face"` is solid.

## Position the yellow corners

### Find correctly placed corners

> # D R2 F2 R B R' F2 R B' R

`isolate @DFR @DRB @DBL @DLF @D @F @R @B @L as ""`

A corner is positioned correctly when its three colors belong between the surrounding centers, even if its stickers
were twisted. Turn the bottom until two corners are in their correct locations.

### Put the correct pair at the back

If the two correct corners are adjacent, hold them at the back like a pair of tail lights. If they are diagonal, use the
algorithm once from any angle, then rematch the adjacent pair.

### Cycle the remaining corners

Use `move R' B R' F2 R B' R' F2 R2 D'`. Repeat only after placing the correct pair at
the back again.

## Position the yellow edges

### Put a solved side at the back

> # B2 D' R' L B2 R L' D' B2

`focus D F as ""`
`isolate @D~ @F @R @B @L as ""`

The yellow face and corners are finished. If one side is already solid, hold it at the back. The three remaining edges
must cycle around the bottom layer.

### Cycle edges to the left

If the front edge belongs on the left, use
`move B2 D L R' B2 L' R D B2`.

### Cycle edges to the right

> # B2 D R' L B2 R L' D B2

For the opposite direction, replace both D turns with D prime:
`move B2 D' L R' B2 L' R D' B2`. If no side starts solved, run either version once,
then put the new solved side at the back and finish.

## Solved

> #

### Check every face

`isolate none as ""`

The cube is solved when each face matches its center. Take one final look at
`show U~:U D~:D F~:F B~:B R~:R L~:L as "six solid faces"`.

### Practice one phase at a time

The method becomes easier when each phase has a clear goal: daisy, white cross, white corners, middle layer, yellow
cross, yellow face, yellow corners, and yellow edges. Practise a single phase until you can recognize its cases without
returning to the instructions.
