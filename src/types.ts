export type DocType =
  | 'requirement-spec'
  | 'test-report'
  | 'manual'
  | 'risk-assessment'
  | 'drawing'
  | 'calculation'
  | 'declaration'
  | 'other';

export const DOC_TYPE_LABELS: Record<DocType, string> = {
  'requirement-spec': 'Requirement spec',
  'test-report': 'Test report',
  manual: 'Manual / instructions',
  'risk-assessment': 'Risk assessment',
  drawing: 'Drawing',
  calculation: 'Calculation',
  declaration: 'EU declaration of conformity',
  other: 'Other',
};

export interface SourceDocument {
  id: string;
  name: string;
  type: DocType;
  text: string;
  origin: 'demo' | 'upload' | 'paste';
  /** Page count for uploaded PDFs, when known. */
  pageCount?: number;
}

export type ItemKind = 'requirement' | 'hazard' | 'evidence';
export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface ExtractedItem {
  id: string;
  /** Reference found in the source, e.g. REQ-001, HAZ-002, TEST-014. */
  refId: string;
  kind: ItemKind;
  title: string;
  detail: string;
  sourceDocId: string;
  sourceDocName: string;
  /** Quoted snippet from the source document grounding this item. */
  citation: string;
  status: ReviewStatus;
  extractedBy: 'local' | 'gemini';
}

export type CoverageStatus = 'covered' | 'partial' | 'missing';

export interface ChecklistDefinition {
  id: string;
  title: string;
  reference: string;
  description: string;
  /** Document types that satisfy this item outright. */
  satisfyingDocTypes: DocType[];
  /** Keywords searched in documents/items for partial satisfaction. */
  keywords: string[];
  nextAction: string;
}

export interface ChecklistResult {
  definition: ChecklistDefinition;
  status: CoverageStatus;
  explanation: string;
}

export type View =
  | 'landing'
  | 'dashboard'
  | 'documents'
  | 'extraction'
  | 'traceability'
  | 'checklist'
  | 'export';

let counter = 0;
export function uid(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}`;
}
