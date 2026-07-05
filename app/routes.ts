import { index, route, type RouteConfig } from '@react-router/dev/routes';

export default [
  index('./routes/home.tsx'),
  route('guide', './routes/guide.tsx'),
  route('sandbox', './routes/sandbox.tsx'),
] satisfies RouteConfig;
