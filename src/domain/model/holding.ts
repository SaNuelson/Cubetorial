export type Holding = { up: string; front: string };
export const defaultHolding: Holding = {up: 'U', front: 'F'};
const vectors: Record<string, readonly number[]> = {
    U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1], R: [1, 0, 0], L: [-1, 0, 0],
};

export function holdingFaces(holding: Holding): Record<string, string> {
    const up = vectors[holding.up];
    const front = vectors[holding.front];
    if (!up || !front || up.reduce((sum, value, index) => sum + value * front[index], 0) !== 0) {
        throw new Error('Holding requires perpendicular up and front faces.');
    }
    const right = [up[1] * front[2] - up[2] * front[1], up[2] * front[0] - up[0] * front[2], up[0] * front[1] - up[1] * front[0]];
    const face = (direction: readonly number[]) => Object.keys(vectors).find((id) => vectors[id].every((value, index) => value === direction[index]))!;
    const opposite = (direction: readonly number[]) => face(direction.map((value) => -value));
    return {U: holding.up, D: opposite(up), F: holding.front, B: opposite(front), R: face(right), L: opposite(right)};
}

export function heldMove(notation: string, holding: Holding) {
    const faces = holdingFaces(holding);
    return notation.replace(/^[URFDLBurfdlb]/, (face) => face === face.toLowerCase() ? faces[face.toUpperCase()].toLowerCase() : faces[face]);
}

export function rotateHolding(holding: Holding, notation: string): Holding {
    const match = /^([xyz])(2)?(')?$/.exec(notation);
    if (!match) throw new Error(`Invalid cube rotation '${notation}'.`);
    let current = holding;
    const count = (match[2] ? 2 : 1) * (match[3] ? 3 : 1);
    for (let i = 0; i < count; i++) {
        const faces = holdingFaces(current);
        current = match[1] === 'x' ? {up: faces.F, front: faces.D}
            : match[1] === 'y' ? {up: faces.U, front: faces.R}
                : {up: faces.L, front: faces.F};
    }
    return current;
}
