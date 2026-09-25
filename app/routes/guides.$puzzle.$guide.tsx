import { useParams } from 'react-router';
import { findPuzzle } from '../../src/features/puzzleCatalog';
import { guidesFor } from '../../src/features/guides/guideCatalog';
import { useLanguage } from '../../src/features/Language';
import { GuidePlayer } from '../../src/features/guides/GuidePlayer';
import { NotFound } from '../../src/components/NotFound';
export default function PuzzleGuideSimulator() {
  const { puzzle, guide } = useParams();
  const { language } = useLanguage();
  const entry = findPuzzle(puzzle);
  const content = entry && guidesFor(entry.id, language).find((item) => item.slug === guide);
  return entry && content ? <GuidePlayer key={`${entry.id}/${guide}/${language}`} entry={entry} guide={content.guide} /> : <NotFound />;
}
