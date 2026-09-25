# Controls

This is the target direct-manipulation specification. The current sandbox has move buttons, inverse moves, undo/redo,
scramble/reset, and Drei OrbitControls. Piece selection and drag-to-turn remain deferred; guides use action/block
controls.

## Guide playback

Guide options persist locally. Auto-play controls whether focusing a forward block immediately begins its actions;
manual Play remains available when it is off. Playback speed offers 0.5x, 1x, 1.5x, and 2x and applies consistently to
puzzle turns, reverse reconstruction, camera focus, and visual-action dwell time. Focus is held until its camera movement
finishes before the next authored action begins.

## Input priority

1. UI consumes pointer input first.
2. Pressing a piece starts move selection.
3. Dragging outside the puzzle rotates the view after a small threshold.

Ignore puzzle gestures during move animation. Guide playback may lock direct manipulation unless an interactive exercise
explicitly enables it. Use touch and mouse pointer input; desktop right-drag view rotation is optional.

## Move selection

1. Raycast the touched piece and resolve its current occupied slot.
2. Find model moves whose affected slots include that slot.
3. Use presentation pivots, axes, and angles to show candidate arrows.
4. Select the nearest valid arrow once drag exceeds a threshold.
5. On release, execute one puzzle-native move, or cancel if no clear selection exists.

A physical piece's solved slot is not its current slot after a scramble. Selection must use current occupancy. One
gesture performs one native move; double moves can be repeated gestures.

## Interaction states

Use explicit states: `Idle`, `ViewRotating`, `MoveChoosing`, `Animating`, and `GuideLocked`. A completed or cancelled
gesture returns to idle; animation completes before another move starts. Pointer cancellation must also clear selection
and visual affordances.

The controller combines legal moves from the model with visual geometry from presentation. Do not hardcode 3x3 keyboard
mappings into shared controls. Camera orbit changes the view; it is distinct from applying a puzzle move.
