import { PuzzleWorkbench } from '../../src/features/puzzle-workbench/PuzzleWorkbench';

export function meta() {
  return [{ title: 'Sandbox | Cubetorial' }];
}

export default function SandboxRoute() {
  return <PuzzleWorkbench mode="sandbox" />;
}
