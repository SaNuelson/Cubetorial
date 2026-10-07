import { createRubik3Puzzle } from '../domain/model';
import { resolveMove } from '../domain/model/sequence';
import { toCubieState, type CubieState } from './rubik3Adapter';
import type { PieceGroupTable } from './pieceGroupTables';

export const moveNames = ['U', 'R', 'F', 'D', 'L', 'B'].flatMap((face) => [face, `${face}2`, `${face}'`]);
export type SearchState = Uint8Array;
export type SearchTables = {
    moves: readonly CubieState[];
    twist: Uint8Array;
    flip: Uint8Array;
    pieces: readonly Uint8Array[];
};
let cached: SearchTables | undefined;

export function pack(state: CubieState): SearchState {
    return Uint8Array.from([...state.cp, ...state.co, ...state.ep, ...state.eo]);
}

export function applyCompact(source: SearchState, target: SearchState, move: CubieState) {
    for (let i = 0; i < 8; i++) {
        target[i] = source[move.cp[i]];
        target[8 + i] = (source[8 + move.cp[i]] + move.co[i]) % 3;
    }
    for (let i = 0; i < 12; i++) {
        target[16 + i] = source[16 + move.ep[i]];
        target[28 + i] = (source[28 + move.ep[i]] + move.eo[i]) % 2;
    }
}

export function orientationIndex(state: SearchState, offset: number, length: number, radix: number) {
    let index = 0;
    for (let i = 0; i < length; i++) index = index * radix + state[offset + i];
    return index;
}

export function getSearchTables(): SearchTables {
    if (cached) return cached;
    const puzzle = createRubik3Puzzle();
    const moves = moveNames.map((notation) => toCubieState(puzzle.solvedState.apply(resolveMove(puzzle, notation).move)));
    const twist = orientationDistances(moves, 8, 3);
    const flip = orientationDistances(moves, 12, 2);
    const pieces = Array.from({length: 20}, (_, piece) => pieceDistances(moves, piece));
    cached = {moves, twist, flip, pieces};
    return cached;
}

export function lowerBound(state: SearchState, tables: SearchTables, groups: readonly PieceGroupTable[] = []) {
    let bound = Math.max(tables.twist[orientationIndex(state, 8, 7, 3)], tables.flip[orientationIndex(state, 28, 11, 2)]);
    for (let slot = 0; slot < 8; slot++) bound = Math.max(bound, tables.pieces[state[slot]][slot * 3 + state[8 + slot]]);
    for (let slot = 0; slot < 12; slot++) bound = Math.max(bound, tables.pieces[8 + state[16 + slot]][slot * 2 + state[28 + slot]]);
    for (const group of groups) bound = Math.max(bound, group.distance(state));
    return bound;
}

function orientationDistances(moves: readonly CubieState[], count: number, radix: number) {
    const distances = new Uint8Array(radix ** (count - 1)).fill(255);
    const queue = new Uint32Array(distances.length);
    distances[0] = 0;
    let end = 1;
    for (let head = 0; head < end; head++) {
        const index = queue[head];
        const orientations = new Uint8Array(count);
        let remainder = index;
        let sum = 0;
        for (let i = count - 2; i >= 0; i--) {
            orientations[i] = remainder % radix;
            sum += orientations[i];
            remainder = Math.floor(remainder / radix);
        }
        orientations[count - 1] = (radix - sum % radix) % radix;
        for (const move of moves) {
            const permutation = count === 8 ? move.cp : move.ep;
            const delta = count === 8 ? move.co : move.eo;
            let next = 0;
            for (let i = 0; i < count - 1; i++) next = next * radix + (orientations[permutation[i]] + delta[i]) % radix;
            if (distances[next] === 255) {
                distances[next] = distances[index] + 1;
                queue[end++] = next;
            }
        }
    }
    return distances;
}

function pieceDistances(moves: readonly CubieState[], piece: number) {
    const corner = piece < 8;
    const order = corner ? 3 : 2;
    const home = corner ? piece : piece - 8;
    const distances = new Uint8Array(24).fill(255);
    const queue = [home * order];
    distances[queue[0]] = 0;
    for (let head = 0; head < queue.length; head++) {
        const value = queue[head];
        const slot = Math.floor(value / order);
        for (const move of moves) {
            const permutation = corner ? move.cp : move.ep;
            const delta = corner ? move.co : move.eo;
            const destination = permutation.indexOf(slot);
            const next = destination * order + (value % order + delta[destination]) % order;
            if (distances[next] === 255) {
                distances[next] = distances[value] + 1;
                queue.push(next);
            }
        }
    }
    return distances;
}
