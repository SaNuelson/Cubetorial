import { index, route, type RouteConfig } from '@react-router/dev/routes';

export default [
    // cubetorial.com/ -- guide vs. sandbox
    index('./routes/home.tsx'),
    // Shared picker, puzzle guides, and guide player.
    route('guides', './routes/puzzles.tsx', {id: 'guides/puzzles'}, [
        route(':puzzle', './routes/guides.$puzzle.tsx', [
            route(':guide', './routes/guides.$puzzle.$guide.tsx'),
        ]),
    ]),
    // cubetorial.com/sandbox -- all puzzles with playable sandbox
    // cubetorial.com/sandbox/:puzzle -- sandbox player
    route('sandbox', './routes/puzzles.tsx', {id: 'sandbox/puzzles'}, [
        route(':puzzle', './routes/sandbox.$puzzle.tsx'),
    ]),
    route('*', './routes/not-found.tsx'),
] satisfies RouteConfig;
