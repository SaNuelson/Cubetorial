declare module 'cubejs' {
    export default class Cube {
        constructor(state?: {cp: number[]; co: number[]; ep: number[]; eo: number[]; center: number[]});
        static initSolver(): void;
        move(sequence: string): Cube;
        solve(): string;
        toJSON(): {cp: number[]; co: number[]; ep: number[]; eo: number[]};
    }
}

declare module 'cubejs/lib/solve';
