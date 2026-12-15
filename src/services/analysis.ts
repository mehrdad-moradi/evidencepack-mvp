import type {
  ChecklistOverride,
  ChecklistResult,
  CoverageStatus,
  CyberEntry,
  EhsrEntry,
  ExtractedItem,
  PerformanceLevel,
  RiskRow,
  SoftwareItem,
  SourceDocument,
  StandardEntry,
} from '../types';
import { CHECKLIST, CHECKLIST_PART_B, CYBER_ITEMS, EHSR_GROUPS } from '../data/checklist';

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

export interface ChecklistContext {
  partB?: boolean;
  overrides?: Record<string, ChecklistOverride>;
  risks?: RiskRow[];
  standards?: StandardEntry[];
  ehsr?: Record<string, EhsrEntry>;
  cyber?: Record<string, CyberEntry>;
  software?: SoftwareItem[];
}

export function evaluateChecklist(
  documents: SourceDocument[],
  items: ExtractedItem[],
  ctx: ChecklistContext = {},
): ChecklistResult[] {
  const corpus = documents.map((d) => d.text.toLowerCase()).join('\n');
  const itemCorpus = items
    .filter((i) => i.status !== 'rejected')
    .map((i) => `${i.title} ${i.detail}`.toLowerCase())
    .join('\n');
  const definitions = ctx.partB ? [...CHECKLIST, ...CHECKLIST_PART_B] : CHECKLIST;

  return definitions.map((definition) => {
    const override = ctx.overrides?.[definition.id];
    if (override && override !== 'auto') {
      return {
        definition,
        status: override === 'not-applicable' ? ('covered' as CoverageStatus) : override,
        explanation: override === 'not-applicable'
          ? 'Marked not applicable by reviewer (counts as addressed; keep justification on file).'
          : `Status set manually by reviewer: ${override}.`,
      };
    }
    // Derived from structured registers where available.
    const derived = deriveStatus(definition.id, ctx);
    if (derived) return { definition, ...derived };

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
      explanation: definition.conditional
        ? 'No evidence found. If this point does not apply, mark it not applicable with justification.'
        : 'No matching document or evidence found.',
    };
  });
}

function deriveStatus(
  id: string,
  ctx: ChecklistContext,
): { status: CoverageStatus; explanation: string } | null {
  if (id === 'iv-b' && ctx.risks && ctx.risks.length > 0) {
    const ehsrDone = EHSR_GROUPS.filter((g) => ctx.ehsr?.[g.id]?.applicable != null).length;
    const residual = ctx.risks.filter((r) => r.residualToInstructions).length;
    if (ehsrDone === EHSR_GROUPS.length) {
      return { status: 'covered', explanation: `Risk register has ${ctx.risks.length} row(s), EHSR applicability decided for all ${ehsrDone} groups, ${residual} residual risk(s) flagged for instructions.` };
    }
    return { status: 'partial', explanation: `Risk register has ${ctx.risks.length} row(s) but EHSR applicability is decided for only ${ehsrDone}/${EHSR_GROUPS.length} groups.` };
  }
  if (id === 'iv-e' && ctx.standards && ctx.standards.length > 0) {
    const cited = ctx.standards.filter((s) => s.ojStatus === 'cited-regulation' && !s.withdrawn).length;
    if (cited === ctx.standards.length) {
      return { status: 'covered', explanation: `Standards register lists ${ctx.standards.length} standard(s), all OJ-cited under the Regulation.` };
    }
    return { status: 'partial', explanation: `Standards register lists ${ctx.standards.length} standard(s); only ${cited} confirmed OJ-cited under the Regulation (rest pending/directive-only/withdrawn).` };
  }
  if (id === 'iv-f' && ctx.standards && ctx.standards.length > 0) {
    const partial = ctx.standards.filter((s) => s.application === 'partial');
    if (partial.length === 0) {
      return { status: 'covered', explanation: 'All registered standards are applied in full, so no other-specification descriptions are needed for them.' };
    }
    return { status: 'partial', explanation: `${partial.length} standard(s) applied partially (${partial.map((s) => s.designation).join(', ')}); document other specifications for the uncovered parts.` };
  }
  if (id === 'iv-m' && ctx.software && ctx.software.length > 0) {
    const safety = ctx.software.filter((s) => s.safetyRelated);
    const ready = safety.filter((s) => s.version && s.sourceAvailability.trim()).length;
    if (safety.length > 0 && ready === safety.length) {
      return { status: 'covered', explanation: `${safety.length} safety-related software item(s) inventoried with version and source availability on reasoned request.` };
    }
    return { status: 'partial', explanation: `Software inventory has ${ctx.software.length} item(s); ${ready}/${safety.length} safety-related items have version + source availability recorded.` };
  }
  return null;
}

/** Cyber section roll-up for dashboard/export. */
export function cyberSummary(cyber: Record<string, CyberEntry>): { done: number; total: number } {
  const done = CYBER_ITEMS.filter((c) => {
    const s = cyber[c.id]?.status;
    return s === 'done' || s === 'not-applicable';
  }).length;
  return { done, total: CYBER_ITEMS.length };
}

/** Simple ISO 12100-style estimation: severity (1-4) x probability (1-4). */
export function riskScore(severity: number, probability: number): number {
  return severity * probability;
}

export function riskBand(score: number): 'low' | 'medium' | 'high' | 'very high' {
  if (score >= 12) return 'very high';
  if (score >= 8) return 'high';
  if (score >= 4) return 'medium';
  return 'low';
}

const PL_ORDER: Record<string, number> = { a: 1, b: 2, c: 3, d: 4, e: 5 };

export function plCheck(required: PerformanceLevel, achieved: PerformanceLevel): 'pass' | 'fail' | 'unknown' {
  if (!required || !achieved) return 'unknown';
  return PL_ORDER[achieved] >= PL_ORDER[required] ? 'pass' : 'fail';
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
