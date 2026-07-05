import { PuzzleWorkbench } from '../../src/features/puzzle-workbench/PuzzleWorkbench';

export function meta() {
  return [{ title: 'Guide | Cubetorial' }];
}

export default function GuideRoute() {
  return <PuzzleWorkbench mode="guide" />;
}
