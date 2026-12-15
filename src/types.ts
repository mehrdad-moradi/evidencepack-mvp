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
  /** Evidence that would normally satisfy this point. */
  evidenceHint: string;
  /** Document types that satisfy this item outright. */
  satisfyingDocTypes: DocType[];
  /** Keywords searched in documents/items for partial satisfaction. */
  keywords: string[];
  nextAction: string;
  /** True when the point only applies in named cases (j/k/l/n etc.). */
  conditional?: boolean;
}

export type ChecklistOverride = 'auto' | CoverageStatus | 'not-applicable';

export interface EhsrGroup {
  id: string;
  reference: string;
  title: string;
  description: string;
}

export interface EhsrEntry {
  applicable: boolean | null;
  justification: string;
}

export interface CyberItem {
  id: string;
  reference: string;
  title: string;
  description: string;
}

export interface CyberEntry {
  status: 'done' | 'partial' | 'missing' | 'not-applicable';
  note: string;
}

export interface SoftwareItem {
  id: string;
  name: string;
  version: string;
  safetyRelated: boolean;
  /** How source code / programming logic can be produced on reasoned request. */
  sourceAvailability: string;
}

export type PerformanceLevel = '' | 'a' | 'b' | 'c' | 'd' | 'e';

export interface RiskRow {
  id: string;
  hazardRef: string;
  hazard: string;
  lifePhase: string;
  zone: string;
  situation: string;
  severityBefore: number; // 1-4
  probabilityBefore: number; // 1-4
  measureDesign: string;
  measureSafeguarding: string;
  measureInformation: string;
  severityAfter: number;
  probabilityAfter: number;
  residualToInstructions: boolean;
  safetyFunction: string;
  requiredPL: PerformanceLevel;
  achievedPL: PerformanceLevel;
  sistemaReport: string;
}

export type OjStatus =
  | 'cited-regulation'
  | 'cited-directive-only'
  | 'not-cited'
  | 'pending';

export const OJ_STATUS_LABELS: Record<OjStatus, string> = {
  'cited-regulation': 'Cited in OJ under Regulation (EU) 2023/1230',
  'cited-directive-only': 'Cited under old Directive only',
  'not-cited': 'Not cited in OJ',
  pending: 'Citation pending / to verify',
};

export interface StandardEntry {
  id: string;
  designation: string;
  title: string;
  edition: string;
  ojStatus: OjStatus;
  application: 'full' | 'partial';
  withdrawn: boolean;
  note: string;
}

export interface DocDraft {
  manufacturer: string;
  authorisedRep: string;
  machineDescription: string;
  model: string;
  serial: string;
  legislation: string;
  standardsApplied: string;
  notifiedBody: string;
  signatoryName: string;
  signatoryFunction: string;
  place: string;
  date: string;
}

export interface ActivityEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  detail: string;
  prevHash: string;
  hash: string;
}

export interface Snapshot {
  id: string;
  name: string;
  timestamp: string;
  score: number;
  counts: Record<string, number>;
  checklistStatuses: Record<string, string>;
}

export interface GapMeta {
  owner: string;
  dueDate: string;
}

export interface ProjectState {
  documents: SourceDocument[];
  items: ExtractedItem[];
  links: Record<string, string[]>;
  suspectLinks: string[];
  partB: boolean;
  checklistOverrides: Record<string, ChecklistOverride>;
  ehsr: Record<string, EhsrEntry>;
  cyber: Record<string, CyberEntry>;
  software: SoftwareItem[];
  risks: RiskRow[];
  standards: StandardEntry[];
  docDraft: DocDraft;
  activity: ActivityEntry[];
  snapshots: Snapshot[];
  gapMeta: Record<string, GapMeta>;
  actor: string;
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
  | 'risk'
  | 'standards'
  | 'gaps'
  | 'declaration'
  | 'activity'
  | 'export';

let counter = 0;
export function uid(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}`;
}
