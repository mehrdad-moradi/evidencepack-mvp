import type {
  ChecklistResult,
  CoverageStatus,
  ExtractedItem,
  SourceDocument,
} from '../types';
import { CHECKLIST } from '../data/checklist';

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'shall', 'must', 'after', 'before', 'within',
  'machine', 'machines', 'that', 'this', 'from', 'into', 'when', 'than',
]);

function significantWords(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 3 && !STOPWORDS.has(w)),
  );
}

/**
 * Auto-suggested traceability links: evidence -> requirement when the evidence
 * text cites the requirement ID, or shares at least two significant words.
 */
export function suggestLinks(items: ExtractedItem[]): Record<string, string[]> {
  const requirements = items.filter((i) => i.kind === 'requirement' && i.status !== 'rejected');
  const evidence = items.filter((i) => i.kind === 'evidence' && i.status !== 'rejected');
  const links: Record<string, string[]> = {};

  for (const req of requirements) {
    const reqWords = significantWords(`${req.title} ${req.detail}`);
    links[req.id] = evidence
      .filter((ev) => {
        if (ev.detail.toUpperCase().includes(req.refId.toUpperCase())) return true;
        const evWords = significantWords(`${ev.title} ${ev.detail}`);
        let overlap = 0;
        for (const w of evWords) if (reqWords.has(w)) overlap += 1;
        return overlap >= 3;
      })
      .map((ev) => ev.id);
  }
  return links;
}

export function coverageFor(
  requirement: ExtractedItem,
  links: Record<string, string[]>,
  items: ExtractedItem[],
): CoverageStatus {
  const linkedIds = links[requirement.id] ?? [];
  const linked = items.filter((i) => linkedIds.includes(i.id) && i.status !== 'rejected');
  if (linked.length === 0) return 'missing';
  const hasPass = linked.some((i) => /\bpass(ed)?\b/i.test(i.detail));
  const hasFail = linked.some((i) => /\bfail(ed|ure)?\b/i.test(i.detail));
  if (hasPass && !hasFail) return 'covered';
  return 'partial';
}

export function evaluateChecklist(
  documents: SourceDocument[],
  items: ExtractedItem[],
): ChecklistResult[] {
  const corpus = documents.map((d) => d.text.toLowerCase()).join('\n');
  const itemCorpus = items
    .filter((i) => i.status !== 'rejected')
    .map((i) => `${i.title} ${i.detail}`.toLowerCase())
    .join('\n');

  return CHECKLIST.map((definition) => {
    const satisfyingDocs = documents.filter((d) => definition.satisfyingDocTypes.includes(d.type));
    const keywordHits = definition.keywords.filter(
      (k) => corpus.includes(k) || itemCorpus.includes(k),
    );

    if (satisfyingDocs.length > 0) {
      return {
        definition,
        status: 'covered' as CoverageStatus,
        explanation: `Covered by ${satisfyingDocs.map((d) => d.name).join(', ')}.`,
      };
    }
    if (keywordHits.length >= 2) {
      return {
        definition,
        status: 'partial' as CoverageStatus,
        explanation: `Related content found (${keywordHits.join(', ')}), but no dedicated document yet.`,
      };
    }
    if (keywordHits.length === 1) {
      return {
        definition,
        status: 'partial' as CoverageStatus,
        explanation: `Only a mention found ("${keywordHits[0]}"); evidence is thin.`,
      };
    }
    return {
      definition,
      status: 'missing' as CoverageStatus,
      explanation: 'No matching document or evidence found.',
    };
  });
}

/** 0-100 completeness: checklist coverage weighted with traceability coverage. */
export function completenessScore(
  checklist: ChecklistResult[],
  requirements: ExtractedItem[],
  links: Record<string, string[]>,
  items: ExtractedItem[],
): number {
  if (checklist.length === 0) return 0;
  const checklistPoints =
    checklist.reduce(
      (sum, c) => sum + (c.status === 'covered' ? 1 : c.status === 'partial' ? 0.5 : 0),
      0,
    ) / checklist.length;

  const activeReqs = requirements.filter((r) => r.status !== 'rejected');
  const tracePoints =
    activeReqs.length === 0
      ? 0
      : activeReqs.reduce((sum, r) => {
          const s = coverageFor(r, links, items);
          return sum + (s === 'covered' ? 1 : s === 'partial' ? 0.5 : 0);
        }, 0) / activeReqs.length;

  return Math.round((checklistPoints * 0.6 + tracePoints * 0.4) * 100);
}
