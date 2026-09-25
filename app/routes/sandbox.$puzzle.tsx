import { useParams } from 'react-router';
import { findPuzzle } from '../../src/features/puzzleCatalog';
import { Sandbox } from '../../src/features/Sandbox';
import { NotFound } from '../../src/components/NotFound';
export default function PuzzleSandboxSimulator() {
  const { puzzle } = useParams();
  const entry = findPuzzle(puzzle);
  return entry ? <Sandbox key={entry.id} entry={entry} /> : <NotFound />;
}
