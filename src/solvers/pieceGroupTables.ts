import { cornerIds, edgeIds, type CubieState } from './rubik3Adapter';
import type { SearchState } from './optimalTables';

export type PieceGroup = {pieces: readonly string[]; orientation?: boolean};
export type PieceGroupTable = {
    pieces: readonly string[];
    orientation: boolean;
    distances: Uint8Array;
    distance(state: SearchState): number;
};

export const pieceGroupPresets: Record<string, readonly PieceGroup[]> = {
    baseline: [],
    'middle-edges': [{pieces: ['FR', 'FL', 'BR', 'BL']}],
    'all-edges': [
        {pieces: ['FR', 'FL', 'BR', 'BL']},
        {pieces: ['UR', 'UF', 'UL', 'UB']},
        {pieces: ['DR', 'DF', 'DL', 'DB']},
    ],
};

const cache = new Map<string, PieceGroupTable>();

/** Distances for named physical pieces, ignoring every piece outside the group. */
export async function preparePieceGroupTables(
    groups: readonly PieceGroup[],
    moves: readonly CubieState[],
    stopped: () => boolean = () => false,
): Promise<PieceGroupTable[] | null> {
    const specs = groups.map(normalizeGroup);
    const tables: PieceGroupTable[] = [];
    // Include the actual move transformations: the metric and move set define these distances.
    const moveKey = JSON.stringify(moves);
    for (const spec of specs) {
        const key = `rubik3-HTM-v1/${moveKey}/${spec.pieces.join(',')}/${spec.orientation}`;
        let table = cache.get(key);
        if (!table) {
            const built = await buildTable(spec, moves, stopped);
            if (!built) return null;
            table = built;
            cache.set(key, table);
        }
        tables.push(table);
        if (stopped()) return null;
    }
    return tables;
}

export function normalizeGroup(group: PieceGroup) {
    if (!Array.isArray(group.pieces) || group.pieces.length < 1 || group.pieces.length > 4 ||
        new Set(group.pieces).size !== group.pieces.length) {
        throw new Error('Lookup groups require one to four distinct edges or corners.');
    }
    const corner = group.pieces.every((id) => (cornerIds as readonly string[]).includes(id));
    const edge = group.pieces.every((id) => (edgeIds as readonly string[]).includes(id));
    if (!corner && !edge) throw new Error('A lookup group must contain only known edges or only known corners.');
    const ids: readonly string[] = corner ? cornerIds : edgeIds;
    const pieces = [...group.pieces].sort((a, b) => ids.indexOf(a) - ids.indexOf(b));
    return {pieces, indices: pieces.map((id) => ids.indexOf(id)), corner, orientation: group.orientation !== false};
}

async function buildTable(
    spec: ReturnType<typeof normalizeGroup>,
    moves: readonly CubieState[],
    stopped: () => boolean,
): Promise<PieceGroupTable | null> {
    const count = spec.corner ? 8 : 12;
    const radix = spec.orientation ? spec.corner ? 3 : 2 : 1;
    const size = spec.indices.length;
    const orientationCount = radix ** size;
    let positionCount = 1;
    for (let i = 0; i < size; i++) positionCount *= count - i;
    const distances = new Uint8Array(positionCount * orientationCount).fill(255);
    const queue = new Uint32Array(distances.length);
    const positions = new Uint8Array(size);
    const orientations = new Uint8Array(size);
    const nextPositions = new Uint8Array(size);
    const nextOrientations = new Uint8Array(size);
    const digits = new Uint8Array(size);
    const transitions = moves.map((move) => {
        const permutation = spec.corner ? move.cp : move.ep;
        const delta = spec.corner ? move.co : move.eo;
        return {destinations: permutation.map((_, slot) => permutation.indexOf(slot)), delta};
    });

    const encode = (slots: Uint8Array, twists: Uint8Array) => {
        let rank = 0;
        let orientation = 0;
        for (let i = 0; i < size; i++) {
            let digit = slots[i];
            for (let j = 0; j < i; j++) if (slots[j] < slots[i]) digit--;
            rank = rank * (count - i) + digit;
            orientation = orientation * radix + twists[i];
        }
        return rank * orientationCount + orientation;
    };

    const decode = (index: number) => {
        let orientation = index % orientationCount;
        let rank = Math.floor(index / orientationCount);
        for (let i = size - 1; i >= 0; i--) {
            digits[i] = rank % (count - i);
            rank = Math.floor(rank / (count - i));
            orientations[i] = orientation % radix;
            orientation = Math.floor(orientation / radix);
        }
        for (let i = 0; i < size; i++) {
            let remaining = digits[i];
            for (let slot = 0; slot < count; slot++) {
                let used = false;
                for (let j = 0; j < i; j++) if (positions[j] === slot) used = true;
                if (!used && remaining-- === 0) { positions[i] = slot; break; }
            }
        }
    };

    positions.set(spec.indices);
    const goal = encode(positions, orientations);
    queue[0] = goal;
    distances[goal] = 0;
    let end = 1;
    for (let head = 0; head < end; head++) {
        if ((head & 4095) === 0) {
            await new Promise<void>((resolve) => setTimeout(resolve, 0));
            if (stopped()) return null;
        }
        const index = queue[head];
        decode(index);
        for (const move of transitions) {
            for (let i = 0; i < size; i++) {
                const destination = move.destinations[positions[i]];
                nextPositions[i] = destination;
                nextOrientations[i] = (orientations[i] + move.delta[destination]) % radix;
            }
            const next = encode(nextPositions, nextOrientations);
            if (distances[next] === 255) {
                distances[next] = distances[index] + 1;
                queue[end++] = next;
            }
        }
    }
    if (end !== distances.length) throw new Error('Lookup group includes unreachable abstract states for this move set.');

    const permutationOffset = spec.corner ? 0 : 16;
    const orientationOffset = spec.corner ? 8 : 28;
    // Reuse scratch storage; distance lookups are synchronous and never retain it.
    const selectedIndex = new Int8Array(count).fill(-1);
    spec.indices.forEach((piece, index) => {selectedIndex[piece] = index;});
    return {
        pieces: spec.pieces, orientation: spec.orientation, distances,
        distance(state) {
            for (let slot = 0; slot < count; slot++) {
                const index = selectedIndex[state[permutationOffset + slot]];
                if (index >= 0) {
                    positions[index] = slot;
                    orientations[index] = spec.orientation ? state[orientationOffset + slot] : 0;
                }
            }
            return distances[encode(positions, orientations)];
        },
    };
}
