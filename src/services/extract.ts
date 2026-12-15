import type { ExtractedItem, ItemKind, SourceDocument } from '../types';
import { uid } from '../types';

const REF_PATTERN = /\b(REQ|HAZ|TEST|EV|TC|RISK)[-_ ]?(\d{1,4})\b/i;

function kindForRef(ref: string, doc: SourceDocument): ItemKind {
  const prefix = ref.toUpperCase();
  if (prefix.startsWith('HAZ') || prefix.startsWith('RISK')) return 'hazard';
  if (prefix.startsWith('TEST') || prefix.startsWith('EV') || prefix.startsWith('TC')) return 'evidence';
  if (prefix.startsWith('REQ')) return 'requirement';
  if (doc.type === 'risk-assessment') return 'hazard';
  if (doc.type === 'test-report') return 'evidence';
  return 'requirement';
}

function cleanLine(line: string): string {
  return line.replace(/^[-*#>\s]+/, '').trim();
}

/**
 * Local heuristic extraction used in demo mode (no API key) and as fallback.
 * Finds lines carrying a reference ID (REQ-001, HAZ-002, TEST-014, ...) plus
 * requirement-like sentences ("shall", "must") without IDs.
 */
export function extractLocally(documents: SourceDocument[]): ExtractedItem[] {
  const items: ExtractedItem[] = [];
  const seen = new Set<string>();

  for (const doc of documents) {
    const lines = doc.text.split(/\r?\n/);
    let autoReq = 0;
    for (const raw of lines) {
      const line = cleanLine(raw);
      if (line.length < 12) continue;
      const match = line.match(REF_PATTERN);
      const isRequirementSentence = /\b(shall|must)\b/i.test(line) && doc.type === 'requirement-spec';
      if (!match && !isRequirementSentence) continue;

      // Skip lines that merely reference another item (e.g. "Verifies REQ-001"
      // inside a TEST line is fine — the line's own leading ref wins).
      const leadingRef = line.match(/^(REQ|HAZ|TEST|EV|TC|RISK)[-_ ]?(\d{1,4})\b/i);
      const refMatch = leadingRef ?? match;
      if (!refMatch && !isRequirementSentence) continue;

      let refId: string;
      let kind: ItemKind;
      if (refMatch) {
        refId = `${refMatch[1].toUpperCase()}-${refMatch[2].padStart(3, '0')}`;
        kind = kindForRef(refId, doc);
        // A requirement mentioned inside a test/risk doc is not a new requirement.
        if (kind === 'requirement' && doc.type !== 'requirement-spec' && !leadingRef) continue;
        if (kind !== 'requirement' && doc.type === 'requirement-spec' && !leadingRef) continue;
      } else {
        autoReq += 1;
        refId = `REQ-A${autoReq}`;
        kind = 'requirement';
      }

      const key = `${doc.id}:${refId}:${kind}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const title = line.replace(/^(REQ|HAZ|TEST|EV|TC|RISK)[-_ ]?\d{1,4}\s*[:.-]?\s*/i, '');
      items.push({
        id: uid('item'),
        refId,
        kind,
        title: title.length > 140 ? `${title.slice(0, 137)}...` : title,
        detail: line,
        sourceDocId: doc.id,
        sourceDocName: doc.name,
        citation: line,
        status: 'pending',
        extractedBy: 'local',
      });
    }
  }
  return items;
}
