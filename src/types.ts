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
  /** Language of the generated DoC draft. */
  language: DocLanguage;
}

export type DocLanguage = 'en' | 'nl' | 'fr' | 'de';
export const DOC_LANGUAGE_LABELS: Record<DocLanguage, string> = {
  en: 'English', nl: 'Nederlands', fr: 'Français', de: 'Deutsch',
};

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

export interface CustomGap {
  id: string;
  title: string;
  detail: string;
  severity: 'high' | 'medium' | 'low';
  source: string;
}

/** Delta-check wizard answers, keyed by question id. */
export type DeltaAnswers = Record<string, string>;

export interface DeltaState {
  answers: DeltaAnswers;
  completedAt: string;
  importedDeltaIds: string[];
}

export type LangDocStatus = 'missing' | 'draft' | 'translated' | 'reviewed' | 'published';
export const LANG_STATUS_LABELS: Record<LangDocStatus, string> = {
  missing: 'Missing', draft: 'Draft (source)', translated: 'Translated',
  reviewed: 'Reviewed', published: 'Published',
};

export interface LangCell {
  status: LangDocStatus;
  owner: string;
  dueDate: string;
}

export interface PaperRequest {
  id: string;
  date: string;
  requester: string;
  language: string;
  fulfilled: boolean;
  fulfilledDate: string;
}

export interface LanguageState {
  markets: string[];
  /** Key: `${docRowId}:${languageCode}` */
  cells: Record<string, LangCell>;
  /** Annex III 1.7.4 instructions checklist: item id -> present/missing + note */
  instructions: Record<string, { status: 'present' | 'missing' | 'not-applicable'; note: string }>;
  noiseDb: string;
  vibration: string;
  digitalUrl: string;
  nameplate: { manufacturer: string; model: string; serial: string; year: string };
  paperRequests: PaperRequest[];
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
  delta: DeltaState;
  customGaps: CustomGap[];
  languages: LanguageState;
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
  | 'export'
  | 'delta'
  | 'languages'
  | 'cloud';

let counter = 0;
export function uid(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}`;
}
