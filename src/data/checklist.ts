import type { ChecklistDefinition, CyberItem, DocType, EhsrGroup, StandardEntry } from '../types';

/**
 * Machinery Regulation (EU) 2023/1230 (applies 20 Jan 2027): Annex IV
 * Part A all 15 points (a)-(o) + Part B (partly completed, a-m).
 * Paraphrased working aid — not a legal interpretation.
 */
type Row = [string, string, string, string, DocType[], string[], string, boolean?];
const row = (r: Row): ChecklistDefinition => ({
  id: r[0], title: r[1], reference: `Annex IV Part A${r[1].slice(0, 3)}`,
  description: r[2], evidenceHint: r[3], satisfyingDocTypes: r[4],
  keywords: r[5], nextAction: r[6], conditional: r[7],
});

export const CHECKLIST: ChecklistDefinition[] = [
  row(['iv-a', '(a) Complete description and intended use', 'Complete description of the machinery and its intended use, variants and limits of use.', 'Product description with model, variants, intended use, foreseeable misuse.', ['manual', 'requirement-spec'], ['intended use', 'complete description', 'general description'], 'Write a complete description with intended use, variants, limits and foreseeable misuse.']),
  row(['iv-b', '(b) Risk assessment documentation', 'Risk assessment procedure, applicable EHSRs, protective measures per EHSR, residual risks.', 'EN ISO 12100 risk register (Risk tab) + Annex III EHSR applicability list.', ['risk-assessment'], ['hazard', 'risk assessment', 'residual risk'], 'Complete the ISO 12100 risk register and EHSR applicability list; record residual risks.']),
  row(['iv-c', '(c) Design/manufacturing drawings and schemes', 'Drawings and schemes of the machine, components, sub-assemblies and circuits.', 'Controlled GA/detail drawings; electrical/pneumatic/hydraulic schematics with revisions.', ['drawing'], ['drawing', 'diagram', 'schematic', 'circuit diagram'], 'Add controlled drawings and circuit diagrams with revision status.']),
  row(['iv-d', '(d) Explanations of drawings and operation', 'Descriptions needed to understand the drawings/schemes and operation of the machine.', 'Functional description / control philosophy incl. safety-related control logic.', ['requirement-spec', 'manual'], ['functional description', 'operation', 'control philosophy', 'how it works'], 'Add a functional description explaining operation and safety control logic.']),
  row(['iv-e', '(e) Harmonised standards / common specifications applied', 'References of harmonised standards/common specifications applied; parts specified where partial (Art. 20).', 'Standards register (Standards tab): edition, OJ status, full/partial application.', [], ['harmonised standard', 'en iso', 'en 60204', 'common specification'], 'List applied standards in the register; verify OJ citation under the Regulation.']),
  row(['iv-f', '(f) Other technical specifications (standards not/partly applied)', 'Where standards were not/only partly applied, other specifications used to meet each EHSR.', 'Specification/rationale documents for EHSRs not fully covered by cited standards.', ['requirement-spec', 'calculation'], ['other technical specification', 'not applied', 'partially applied', 'rationale'], 'Document alternative solutions for EHSRs not fully covered by cited standards.', true]),
  row(['iv-g', '(g) Calculation, test, inspection and examination reports', 'Reports/results of design calculations, tests, inspections, examinations verifying EHSR conformity.', 'Test reports, calculations, PL verification (SISTEMA) linked to requirements.', ['test-report', 'calculation'], ['test report', 'result: pass', 'measured', 'calculation', 'sistema'], 'File calculation/test reports; link each to requirements it verifies.']),
  row(['iv-h', '(h) Production means ensuring conformity', 'Means used during production to ensure produced machines conform to design specifications.', 'Production control / inspection & test plan, end-of-line checks, supplier controls.', [], ['production control', 'inspection plan', 'quality control', 'end-of-line'], 'Describe production controls keeping series machines conforming to the assessed design.']),
  row(['iv-i', '(i) Instructions for use', 'Copy of instructions for use and Annex III 1.7.4 information.', 'Final instructions incl. residual risks, maintenance, declared emissions; digital-instructions arrangements.', ['manual'], ['instructions for use', 'maintenance', 'residual risk'], 'Complete instructions: residual risks, maintenance, declared noise/vibration.']),
  row(['iv-j', '(j) Declaration of incorporation + assembly instructions', 'Where appropriate, EU declaration(s) of incorporation (Annex V Part B) and assembly instructions (Annex XI) for incorporated partly completed machinery.', 'Suppliers\' declarations of incorporation + Annex XI assembly instructions per component.', ['declaration'], ['declaration of incorporation', 'assembly instructions', 'partly completed'], 'Collect declarations of incorporation/assembly instructions, or mark N/A with justification.', true]),
  row(['iv-k', '(k) Declarations of conformity of incorporated products', 'Where appropriate, copies of EU declarations of conformity of incorporated machinery/products.', 'Component EU declarations (motors, safety components, pressure equipment...).', ['declaration'], ['declaration of conformity', 'declares that', 'component declaration'], 'File incorporated products\' declarations, or mark N/A with justification.', true]),
  row(['iv-l', '(l) Series-production internal measures', 'For series production, internal measures ensuring the machine remains in conformity.', 'Change control, standards/OJ monitoring, complaint/incident feedback into design.', [], ['series production', 'change control', 'internal measures', 'remains in conformity'], 'Document series conformity measures (change control, standards monitoring), or mark N/A.', true]),
  row(['iv-m', '(m) Safety software source code / logic (on reasoned request)', 'Source code/programming logic of safety-related software, on reasoned request from a competent authority.', 'Safety-software inventory (Checklist tab) with version + source availability on request.', [], ['source code', 'programming logic', 'safety-related software', 'software version'], 'Inventory safety software with versions and source availability on reasoned request.', true]),
  row(['iv-n', '(n) Sensor-fed / remotely driven / autonomous system', 'Where safety operations are controlled by sensor data: system characteristics, capabilities, limitations, data, development/testing/validation.', 'System description + data/development/testing/validation processes for sensor-controlled safety.', [], ['autonomous', 'sensor data', 'remote operation', 'validation process', 'machine learning'], 'Describe sensor-controlled safety system and validation, or mark N/A with justification.', true]),
  row(['iv-o', '(o) Assembly / putting-into-service test results', 'Research/test results showing the machine can be assembled and put into service safely.', 'Assembly/commissioning test results, installation and first-start validation records.', ['test-report'], ['put into service', 'commissioning', 'assembly test', 'installation test'], 'Record assembly/commissioning tests demonstrating safe putting into service.']),
];

const PART_B_ROWS: [string, string, string][] = [
  ['a', 'Complete description and intended function when incorporated', 'Description and intended function once incorporated/assembled.'],
  ['b', 'Risk assessment documentation', 'Applicable EHSRs, protective measures, residual risks.'],
  ['c', 'Design/manufacturing drawings and schemes', 'Drawings/schemes of components, sub-assemblies and circuits.'],
  ['d', 'Explanations of drawings and operation', 'Descriptions needed to understand drawings and operation.'],
  ['e', 'Harmonised standards / common specifications applied', 'References applied; parts specified where partial.'],
  ['f', 'Other technical specifications', 'Where standards not/partly applied, other specifications per EHSR.'],
  ['g', 'Calculation/test/inspection reports', 'Reports/results verifying conformity with applicable EHSRs.'],
  ['h', 'Production means ensuring conformity', 'Production means ensuring conformity with design specifications.'],
  ['i', 'Assembly instructions (Annex XI)', 'Assembly instructions for correct incorporation without compromising safety.'],
  ['j', 'Series-production internal measures', 'Measures keeping series products in conformity with applied EHSRs.'],
  ['k', 'Safety software source code / logic (on reasoned request)', 'Source code/logic of safety-related software on reasoned authority request.'],
  ['l', 'Sensor-fed/autonomous system description', 'Characteristics, capabilities, limitations, data and validation.'],
  ['m', 'Assembly/incorporation test results', 'Results showing it can be assembled and incorporated safely.'],
];

export const CHECKLIST_PART_B: ChecklistDefinition[] = PART_B_ROWS.map(([letter, title, description]) => ({
  id: `iv-b-${letter}`,
  title: `Part B (${letter}) ${title}`,
  reference: `Annex IV Part B(${letter})`,
  description,
  evidenceHint: 'Partly-completed-machinery technical documentation element; file the corresponding document.',
  satisfyingDocTypes: [],
  keywords: [title.toLowerCase().split(' ').slice(0, 3).join(' ')],
  nextAction: `Prepare the Part B(${letter}) element for the partly completed machinery file.`,
  conditional: ['f', 'j', 'k', 'l'].includes(letter),
}));

export const EHSR_GROUPS: EhsrGroup[] = [
  { id: 'ehsr-1-1', reference: 'Annex III 1.1', title: 'General: materials, ergonomics, lighting, handling, seating', description: 'Safe design principles, materials/products, ergonomics, operating positions, lighting, handling.' },
  { id: 'ehsr-1-1-9', reference: 'Annex III 1.1.9', title: 'Protection against corruption (cybersecurity)', description: 'Remote access must not create hazards; safety-critical HW/SW/data protected; intervention evidence; safety software identified.' },
  { id: 'ehsr-1-2', reference: 'Annex III 1.2', title: 'Control systems', description: 'Control safety/reliability, starting/stopping, emergency stop, modes, power failure, logging (1.2.1).' },
  { id: 'ehsr-1-3', reference: 'Annex III 1.3', title: 'Mechanical hazards', description: 'Stability, break-up, ejected objects, sharp edges, moving parts, uncontrolled movements.' },
  { id: 'ehsr-1-4', reference: 'Annex III 1.4', title: 'Guards and protective devices', description: 'Fixed/movable/interlocking guards and protective devices.' },
  { id: 'ehsr-1-5', reference: 'Annex III 1.5', title: 'Other hazards', description: 'Electricity, energy supplies, temperatures, fire, explosion, noise, vibration, radiation, emissions.' },
  { id: 'ehsr-1-6', reference: 'Annex III 1.6', title: 'Maintenance', description: 'Access, energy isolation, operator intervention, cleaning.' },
  { id: 'ehsr-1-7', reference: 'Annex III 1.7', title: 'Information and warnings', description: 'Warnings, marking, instructions for use (1.7.4), sales literature.' },
  { id: 'ehsr-2', reference: 'Annex III 2', title: 'Food/cosmetics/pharma, hand-held, woodworking', description: 'Supplementary requirements for section-2 machine categories.' },
  { id: 'ehsr-3', reference: 'Annex III 3', title: 'Mobility of machinery', description: 'Driving position, travel functions, roll-over, autonomous mobile machinery.' },
  { id: 'ehsr-4', reference: 'Annex III 4', title: 'Lifting operations', description: 'Lifting machinery/accessories: strength, control, marking.' },
  { id: 'ehsr-5', reference: 'Annex III 5', title: 'Underground work', description: 'Supplementary requirements for underground machinery.' },
  { id: 'ehsr-6', reference: 'Annex III 6', title: 'Lifting of persons', description: 'Supplementary requirements where persons are lifted.' },
];

export const CYBER_ITEMS: CyberItem[] = [
  { id: 'cyber-connection', reference: '1.1.9(a)', title: 'Connection / remote access cannot create a hazard', description: 'Connections and remote access designed so they cannot lead to hazardous situations.' },
  { id: 'cyber-protection', reference: '1.1.9(b)', title: 'Safety-critical HW/SW/data protected against corruption', description: 'Safety-related hardware, software and data protected against accidental/intentional corruption.' },
  { id: 'cyber-evidence', reference: '1.1.9(c)', title: 'Evidence of legitimate/illegitimate intervention collected', description: 'Machine collects evidence of intervention on safety components (logging).' },
  { id: 'cyber-identify', reference: '1.1.9(d)', title: 'Installed safety software identifiable', description: 'Installed safety-related software can be identified (inventory below).' },
  { id: 'cyber-updates', reference: '1.1.9/1.2.1', title: 'Software updates authenticated and validated', description: 'Authenticated, integrity-checked updates; safety parameters cannot change without re-validation.' },
  { id: 'cyber-logging', reference: '1.2.1(f)', title: 'Control-system logging of safety-relevant events', description: 'Safety-related control system records data demonstrating conformity / tracing interventions.' },
  { id: 'cyber-source', reference: 'Annex IV(m)', title: 'Source code / logic available on reasoned request', description: 'Safety software source/logic producible for a competent authority on reasoned request.' },
];

const std = (id: string, designation: string, title: string, edition: string, application: 'full' | 'partial'): StandardEntry => ({
  id, designation, title, edition, ojStatus: 'pending', application, withdrawn: false,
  note: 'Example — verify edition and OJ citation under Regulation (EU) 2023/1230.',
});

export const EXAMPLE_STANDARDS: StandardEntry[] = [
  std('std-12100', 'EN ISO 12100', 'Safety of machinery — General principles for design — Risk assessment and risk reduction', '2010', 'full'),
  std('std-13849', 'EN ISO 13849-1', 'Safety of machinery — Safety-related parts of control systems — Part 1: General principles for design', '2023', 'full'),
  std('std-60204', 'EN 60204-1', 'Safety of machinery — Electrical equipment of machines — Part 1: General requirements', '2018', 'full'),
  std('std-14120', 'EN ISO 14120', 'Safety of machinery — Guards — Design/construction of fixed and movable guards', '2015', 'partial'),
];
