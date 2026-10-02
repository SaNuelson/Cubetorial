import { expect, it } from 'vitest';
import { defaultHolding, heldMove, holdingFaces, rotateHolding } from './holding';
import { parseGuide, exportGuide } from '../guides/markdown';
import { compileGuide } from '../../features/guides/compileGuide';
import { createRubik3Puzzle } from './rubik3';

it('maps turns through a white-down holding frame', () => {
    const holding = {up: 'D', front: 'F'};
    expect(holdingFaces(holding)).toEqual({U: 'D', D: 'U', F: 'F', B: 'B', R: 'L', L: 'R'});
    expect(heldMove("Rw'", holding)).toBe("Lw'");
    expect(heldMove('r2', holding)).toBe('l2');
    expect(() => holdingFaces({up: 'U', front: 'D'})).toThrow('perpendicular');
});

it('restores holding after four rotations or a rotation and inverse', () => {
    for (const axis of ['x', 'y', 'z']) {
        let holding = defaultHolding;
        for (let i = 0; i < 4; i++) holding = rotateHolding(holding, axis);
        expect(holding).toEqual(defaultHolding);
        expect(rotateHolding(rotateHolding(defaultHolding, axis), `${axis}'`)).toEqual(defaultHolding);
    }
});

it('compiles setup and turns in the holding frame and records reorientation boundaries', () => {
    const guide = parseGuide(`---
family: Rubik3
holding: D F
---
# Holding test
## Section
> # U
### Block
Use \`move U' x R\`, then \`hold U F\`.
`);
    expect(parseGuide(exportGuide(guide)).holding).toEqual(guide.holding);
    const puzzle = createRubik3Puzzle();
    const block = compileGuide(guide, puzzle)[0];
    expect(block.moves[0]?.base).toBe('D');
    expect(block.boundaries[1].state.isSolved()).toBe(true);
    expect(block.boundaries[2].viewState.focus).toEqual({id: 'U', up: 'F'});
    expect(block.boundaries[4].viewState.focus).toEqual({id: 'F', up: 'U'});
});
