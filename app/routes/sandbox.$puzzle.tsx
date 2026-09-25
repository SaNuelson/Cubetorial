import { useParams } from 'react-router';
import { NotFound } from '../../src/components/NotFound';
import { findPuzzle } from '../../src/features/puzzleCatalog';
import { Sandbox } from '../../src/features/Sandbox';

export default function PuzzleSandboxSimulator() {
    const {puzzle} = useParams();
    const entry = findPuzzle(puzzle);
    return entry ? <Sandbox key={entry.id} entry={entry}/> : <NotFound/>;
}
