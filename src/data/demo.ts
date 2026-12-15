import type { SourceDocument } from '../types';

/**
 * Synthetic demo dataset: a fictional packaging machine ("PackMaster PM-450")
 * from a fictional SME. Deliberately incomplete — no EU declaration of
 * conformity, no drawings/calculations, and a couple of requirements without
 * test evidence — so gap analysis has something real to show.
 */
export const DEMO_DOCUMENTS: SourceDocument[] = [
  {
    id: 'demo-req',
    name: 'PM450-requirements-v2.3.md',
    type: 'requirement-spec',
    origin: 'demo',
    text: `# PackMaster PM-450 — System Requirements Specification v2.3

REQ-001: The machine shall stop all hazardous motion within 200 ms after an emergency stop device is actuated.
REQ-002: The sealing jaw surface temperature shall not exceed 60 °C in normal operation, or shall be guarded against contact.
REQ-003: The machine shall not restart automatically after a power interruption; a deliberate reset action shall be required.
REQ-004: Guards over the film feed rollers shall be interlocked so that opening a guard stops the rollers.
REQ-005: The noise emission at the operator position shall not exceed 78 dB(A).
REQ-006: The control system shall achieve performance level PL d for the emergency stop and guard interlock functions.
REQ-007: The machine shall provide a lockable main switch for safe isolation during maintenance.
REQ-008: Software updates shall be authenticated and shall not change safety-related parameters without a new validation.`,
  },
  {
    id: 'demo-risk',
    name: 'PM450-risk-assessment.md',
    type: 'risk-assessment',
    origin: 'demo',
    text: `# PackMaster PM-450 — Risk Assessment (EN ISO 12100)

HAZ-001: Crushing hazard at the sealing jaw during closing. Severity high. Mitigation: two-hand control for setup mode, fixed guarding in automatic mode. Residual risk acceptable.
HAZ-002: Burns from the heated sealing jaw (up to 180 °C process temperature). Mitigation: thermal insulation and warning labels; outer surface verified below 60 °C.
HAZ-003: Entanglement at the film feed rollers. Mitigation: interlocked guards (REQ-004).
HAZ-004: Unexpected start-up after power restoration. Mitigation: restart interlock (REQ-003).
HAZ-005: Hearing damage from pneumatic exhaust noise. Mitigation: silencers fitted; measured level to be confirmed against REQ-005.
HAZ-006: Electrical hazard during maintenance. Mitigation: lockable main switch (REQ-007) and lockout procedure in the manual.`,
  },
  {
    id: 'demo-test',
    name: 'PM450-test-report-2026-11.md',
    type: 'test-report',
    origin: 'demo',
    text: `# PackMaster PM-450 — Validation Test Report, November 2026

TEST-001: Emergency stop stopping time measured at 142 ms average over 20 trials. Verifies REQ-001. Result: PASS.
TEST-002: Sealing jaw outer surface temperature measured at 54 °C after 4 h continuous operation. Verifies REQ-002. Result: PASS.
TEST-003: Power interruption and restoration test: machine did not restart; manual reset required. Verifies REQ-003. Result: PASS.
TEST-004: Guard interlock test: opening film feed guard stopped rollers within one revolution. Verifies REQ-004. Result: PASS.
TEST-006: PL calculation for emergency stop and guard interlock functions using SISTEMA: achieved PL d. Verifies REQ-006. Result: PASS.
TEST-007: Main switch lockout verified with padlock; isolation confirmed by measurement. Verifies REQ-007. Result: PASS.
Note: noise measurement (REQ-005) postponed — calibrated sound level meter unavailable. Software update authentication (REQ-008) not yet tested.`,
  },
  {
    id: 'demo-manual',
    name: 'PM450-instructions-excerpt.md',
    type: 'manual',
    origin: 'demo',
    text: `# PackMaster PM-450 — Instructions for Use (excerpt)

Intended use: automatic sealing of pre-formed pouches in food and consumer-goods packaging lines.
Residual risks: hot sealing jaw surface during operation; do not reach into the sealing area.
Maintenance: isolate the machine with the lockable main switch and apply a padlock before any intervention.
Noise: declared emission value to be inserted after measurement.
The manufacturer, PackSystems BV, declares that the PM-450 complies with the Machinery Regulation (EU) 2023/1230. Full declaration to be issued with the technical file.`,
  },
];

import type { CyberEntry, DocDraft, EhsrEntry, LanguageState, RiskRow, SoftwareItem } from '../types';

/** Demo risk register seeded to match the demo hazards (HAZ-001..006). */
export const DEMO_RISKS: RiskRow[] = [
  { id: 'risk-1', hazardRef: 'HAZ-001', hazard: 'Crushing at sealing jaw', lifePhase: 'Operation / setup', zone: 'Sealing station', situation: 'Hand in jaw area during closing cycle', severityBefore: 4, probabilityBefore: 3, measureDesign: 'Reduced closing force in setup mode', measureSafeguarding: 'Fixed guarding (auto), two-hand control (setup)', measureInformation: 'Warning label + residual risk in instructions', severityAfter: 4, probabilityAfter: 1, residualToInstructions: true, safetyFunction: 'Two-hand control / guard monitoring', requiredPL: 'd', achievedPL: 'd', sistemaReport: 'SISTEMA PM450 PL report v1 (TEST-006)' },
  { id: 'risk-2', hazardRef: 'HAZ-002', hazard: 'Burns from heated sealing jaw', lifePhase: 'Operation', zone: 'Sealing station', situation: 'Contact with hot surface (180 °C process)', severityBefore: 3, probabilityBefore: 3, measureDesign: 'Thermal insulation, outer surface < 60 °C', measureSafeguarding: 'Guarding of hot parts', measureInformation: 'Hot-surface warning labels', severityAfter: 2, probabilityAfter: 1, residualToInstructions: true, safetyFunction: '', requiredPL: '', achievedPL: '', sistemaReport: '' },
  { id: 'risk-3', hazardRef: 'HAZ-003', hazard: 'Entanglement at film feed rollers', lifePhase: 'Operation / threading', zone: 'Film feed', situation: 'Hand/clothing drawn into rollers', severityBefore: 4, probabilityBefore: 2, measureDesign: 'Nip points minimised', measureSafeguarding: 'Interlocked guards stop rollers (REQ-004)', measureInformation: 'Threading procedure in instructions', severityAfter: 4, probabilityAfter: 1, residualToInstructions: false, safetyFunction: 'Guard interlock', requiredPL: 'd', achievedPL: 'd', sistemaReport: 'SISTEMA PM450 PL report v1 (TEST-006)' },
  { id: 'risk-4', hazardRef: 'HAZ-004', hazard: 'Unexpected start-up after power restoration', lifePhase: 'Operation', zone: 'Whole machine', situation: 'Restart without deliberate reset', severityBefore: 4, probabilityBefore: 2, measureDesign: 'Restart interlock by design (REQ-003)', measureSafeguarding: 'Deliberate reset required', measureInformation: 'Start-up procedure in instructions', severityAfter: 4, probabilityAfter: 1, residualToInstructions: false, safetyFunction: 'Restart interlock', requiredPL: 'c', achievedPL: '', sistemaReport: '' },
  { id: 'risk-5', hazardRef: 'HAZ-005', hazard: 'Hearing damage from pneumatic exhaust noise', lifePhase: 'Operation', zone: 'Operator position', situation: 'Continuous exposure above declared level', severityBefore: 2, probabilityBefore: 3, measureDesign: 'Silencers fitted', measureSafeguarding: '', measureInformation: 'Declared emission value pending measurement (REQ-005)', severityAfter: 2, probabilityAfter: 2, residualToInstructions: true, safetyFunction: '', requiredPL: '', achievedPL: '', sistemaReport: '' },
  { id: 'risk-6', hazardRef: 'HAZ-006', hazard: 'Electrical hazard during maintenance', lifePhase: 'Maintenance', zone: 'Control cabinet', situation: 'Work on live parts', severityBefore: 4, probabilityBefore: 2, measureDesign: 'Lockable main switch (REQ-007)', measureSafeguarding: 'Padlock isolation, verified by measurement', measureInformation: 'Lockout procedure in instructions', severityAfter: 4, probabilityAfter: 1, residualToInstructions: false, safetyFunction: '', requiredPL: '', achievedPL: '', sistemaReport: '' },
];

export const DEMO_EHSR: Record<string, EhsrEntry> = {
  'ehsr-1-1': { applicable: true, justification: 'General design/ergonomics apply.' },
  'ehsr-1-1-9': { applicable: true, justification: 'Networked HMI + software updates (REQ-008).' },
  'ehsr-1-2': { applicable: true, justification: 'Safety-related control functions PL d.' },
  'ehsr-1-3': { applicable: true, justification: 'Crushing/entanglement hazards HAZ-001/003.' },
  'ehsr-1-4': { applicable: true, justification: 'Interlocked and fixed guards fitted.' },
  'ehsr-1-5': { applicable: true, justification: 'Electrical, thermal, noise hazards.' },
  'ehsr-1-6': { applicable: true, justification: 'Maintenance isolation required.' },
  'ehsr-1-7': { applicable: true, justification: 'Instructions and warnings required.' },
  'ehsr-2': { applicable: true, justification: 'Food-packaging contact parts; hygiene requirements to confirm.' },
  'ehsr-3': { applicable: false, justification: 'Stationary machine, no mobility.' },
  'ehsr-4': { applicable: false, justification: 'No lifting operations.' },
  'ehsr-5': { applicable: false, justification: 'Not for underground use.' },
  'ehsr-6': { applicable: false, justification: 'Persons are not lifted.' },
};

export const DEMO_CYBER: Record<string, CyberEntry> = {
  'cyber-updates': { status: 'partial', note: 'Authenticated updates specified (REQ-008), not yet tested.' },
  'cyber-identify': { status: 'partial', note: 'Safety PLC firmware inventoried; HMI app version to add.' },
};

export const DEMO_SOFTWARE: SoftwareItem[] = [
  { id: 'sw-1', name: 'Safety PLC application (e-stop + guard interlock)', version: '2.3.1', safetyRelated: true, sourceAvailability: 'Source in company repo; can be produced on reasoned request.' },
  { id: 'sw-2', name: 'HMI application', version: '4.0.0', safetyRelated: false, sourceAvailability: 'Source in company repo.' },
];

export const DEMO_DOC_DRAFT: DocDraft = {
  manufacturer: 'PackSystems BV (fictional demo)',
  authorisedRep: '',
  machineDescription: 'PackMaster automatic pouch sealing machine',
  model: 'PM-450',
  serial: '',
  legislation: 'Regulation (EU) 2023/1230 (Machinery Regulation)',
  standardsApplied: 'EN ISO 12100:2010, EN ISO 13849-1:2023, EN 60204-1:2018 (verify OJ citation)',
  notifiedBody: '',
  signatoryName: '',
  signatoryFunction: '',
  place: '',
  date: new Date().toISOString().slice(0, 10),
  language: 'nl',
};

/** Demo language matrix: BE + NL + DE markets, NL done, FR/DE in progress. */
export const DEMO_LANGUAGES: LanguageState = {
  markets: ['BE', 'NL', 'DE'],
  cells: {
    'instructions:nl': { status: 'published', owner: 'Tech writing', dueDate: '' },
    'instructions:fr': { status: 'translated', owner: 'Translation agency', dueDate: '2027-02-01' },
    'instructions:de': { status: 'missing', owner: '', dueDate: '2027-03-01' },
    'doc:nl': { status: 'reviewed', owner: 'Compliance', dueDate: '' },
    'doc:fr': { status: 'draft', owner: 'Compliance', dueDate: '2027-01-15' },
    'doc:de': { status: 'missing', owner: '', dueDate: '' },
    'warnings:nl': { status: 'published', owner: 'Engineering', dueDate: '' },
    'warnings:fr': { status: 'reviewed', owner: 'Engineering', dueDate: '' },
    'warnings:de': { status: 'translated', owner: 'Translation agency', dueDate: '' },
    'ui:nl': { status: 'published', owner: 'Software', dueDate: '' },
    'ui:fr': { status: 'missing', owner: 'Software', dueDate: '2026-12-01' },
    'ui:de': { status: 'missing', owner: '', dueDate: '' },
  },
  instructions: {
    'instr-manufacturer': { status: 'present', note: 'PackSystems BV (fictional demo)' },
    'instr-designation': { status: 'present', note: 'PM-450' },
    'instr-description': { status: 'present', note: '' },
    'instr-intended-use': { status: 'present', note: 'From instructions excerpt' },
    'instr-residual': { status: 'present', note: 'Hot jaw + noise warnings' },
    'instr-maintenance': { status: 'present', note: 'Lockout procedure included' },
    'instr-noise': { status: 'missing', note: 'Measurement postponed (REQ-005)' },
    'instr-digital-access': { status: 'missing', note: 'QR/nameplate not yet on machine' },
  },
  noiseDb: '',
  vibration: 'Not relevant — stationary machine (to confirm)',
  digitalUrl: 'https://example.com/pm450/instructions',
  nameplate: { manufacturer: 'PackSystems BV (fictional demo)', model: 'PM-450', serial: '', year: '2027' },
  paperRequests: [
    { id: 'paper-demo-1', date: '2026-12-01', requester: 'Demo customer (synthetic)', language: 'fr', fulfilled: false, fulfilledDate: '' },
  ],
};
