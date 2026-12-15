import type { DeltaAnswers } from '../types';

/**
 * Applicability & conformity-route wizard + Directive 2006/42/EC ->
 * Regulation (EU) 2023/1230 delta check. Pure rules, browser-local.
 * Guidance only — not legal advice; verify against the official text.
 */

export interface DeltaQuestion {
  id: string;
  step: number;
  label: string;
  help?: string;
  options: { value: string; label: string }[];
}

export const DELTA_STEPS = [
  'Your product',
  'Risk & technology screening',
  'Other legislation triggers',
  'Where you stand today',
];

const yn = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
  { value: 'unsure', label: 'Not sure' },
];

export const DELTA_QUESTIONS: DeltaQuestion[] = [
  {
    id: 'productType', step: 0,
    label: 'What are you placing on the EU market?',
    options: [
      { value: 'machinery', label: 'Complete machinery (ready to use)' },
      { value: 'partly-completed', label: 'Partly completed machinery (for integration)' },
      { value: 'safety-component', label: 'Safety component (sold separately)' },
      { value: 'interchangeable', label: 'Interchangeable equipment / attachment' },
      { value: 'lifting-accessory', label: 'Lifting accessory (sling, clamp, beam…)' },
      { value: 'other', label: 'Something else / not sure' },
    ],
  },
  {
    id: 'annexI', step: 0,
    label: 'Does it fall in a high-risk category (Annex I)?',
    help: 'Examples: presses, injection moulding machines, vehicle lifts, saws, lifting machinery, removable mechanical transmission devices, safety components with fully/partly self-evolving (ML) behaviour. Part A = notified body always; Part B = notified body unless harmonised standards are applied in full.',
    options: [
      { value: 'part-a', label: 'Yes — Annex I Part A category' },
      { value: 'part-b', label: 'Yes — Annex I Part B category' },
      { value: 'none', label: 'No — not listed in Annex I' },
      { value: 'unsure', label: 'Not sure' },
    ],
  },
  {
    id: 'users', step: 0,
    label: 'Who uses it?',
    options: [
      { value: 'professional', label: 'Professionals only (industrial/commercial)' },
      { value: 'consumer', label: 'Consumers / general public (also)' },
      { value: 'unsure', label: 'Not sure' },
    ],
  },
  {
    id: 'power', step: 1,
    label: 'Main power / energy source?',
    options: [
      { value: 'electric', label: 'Electric' },
      { value: 'hydraulic-pneumatic', label: 'Hydraulic / pneumatic' },
      { value: 'combustion', label: 'Combustion engine' },
      { value: 'manual', label: 'Manual / human powered' },
      { value: 'mixed', label: 'Mixed' },
    ],
  },
  {
    id: 'voltage', step: 1,
    label: 'Electrical supply voltage range?',
    options: [
      { value: 'elv', label: 'Extra-low voltage only (≤ 50 V AC / 75 V DC)' },
      { value: 'lvd', label: '50–1000 V AC or 75–1500 V DC' },
      { value: 'hv', label: 'Above that (high voltage)' },
      { value: 'none', label: 'No electrical supply' },
      { value: 'unsure', label: 'Not sure' },
    ],
  },
  {
    id: 'connectivity', step: 1,
    label: 'Radio, network or internet connectivity?',
    help: 'Wi-Fi, Bluetooth, cellular, Ethernet with remote access, cloud dashboard, remote updates…',
    options: [
      { value: 'radio-internet', label: 'Yes — radio and/or internet-connected' },
      { value: 'wired-local', label: 'Wired local network only, no radio/internet' },
      { value: 'none', label: 'No connectivity' },
      { value: 'unsure', label: 'Not sure' },
    ],
  },
  {
    id: 'softwareAi', step: 1,
    label: 'Safety-related software or AI?',
    options: [
      { value: 'ai-safety', label: 'AI/ML performs or influences a safety function' },
      { value: 'software-safety', label: 'Safety-related software (PLC/controller), no AI' },
      { value: 'software-other', label: 'Software, but not safety-related' },
      { value: 'none', label: 'No software' },
      { value: 'unsure', label: 'Not sure' },
    ],
  },
  { id: 'pressure', step: 2, label: 'Pressure equipment (vessel, piping, pressure > 0.5 bar)?', options: yn },
  { id: 'atex', step: 2, label: 'Intended for explosive atmospheres (ATEX zones)?', options: yn },
  { id: 'food', step: 2, label: 'Food / pharma / cosmetics contact parts?', options: yn },
  {
    id: 'currentCe', step: 3,
    label: 'Current conformity status?',
    options: [
      { value: 'directive', label: 'CE marked under Machinery Directive 2006/42/EC' },
      { value: 'regulation', label: 'Already assessed against Regulation (EU) 2023/1230' },
      { value: 'none', label: 'No CE marking yet / new product' },
      { value: 'unsure', label: 'Not sure' },
    ],
  },
  { id: 'techFile', step: 3, label: 'Does a technical file / technical documentation exist?', options: yn },
  { id: 'docExists', step: 3, label: 'Does an EU Declaration of Conformity (or Incorporation) exist?', options: yn },
  {
    id: 'instructions', step: 3,
    label: 'Instructions for use — format and languages?',
    options: [
      { value: 'paper-multilingual', label: 'Paper, in destination-country languages' },
      { value: 'paper-one', label: 'Paper, one language only' },
      { value: 'digital', label: 'Digital (PDF/online), with paper on request' },
      { value: 'none', label: 'No real instructions yet' },
      { value: 'unsure', label: 'Not sure' },
    ],
  },
  {
    id: 'standards', step: 3,
    label: 'Harmonised standards applied — editions checked recently?',
    options: [
      { value: 'current', label: 'Yes — current editions, OJ citation checked' },
      { value: 'old', label: 'Applied, but editions are old / unchecked' },
      { value: 'none', label: 'No harmonised standards applied' },
      { value: 'unsure', label: 'Not sure' },
    ],
  },
  { id: 'supplierDocs', step: 3, label: 'Supplier declarations (DoI/DoC for components & partly completed machinery) collected?', options: yn },
  { id: 'cyber', step: 3, label: 'Cybersecurity / protection against corruption considered in the file?', options: yn },
  { id: 'retention', step: 3, label: 'Technical file + DoC archived so you can produce them for 10 years?', options: yn },
];

export interface LegislationFlag {
  name: string;
  status: 'applicable' | 'possibly' | 'unlikely';
  reason: string;
}

export interface DeltaItem {
  id: string;
  title: string;
  detail: string;
  severity: 'high' | 'medium' | 'low';
}

export interface DeltaResult {
  route: string;
  part: 'Part A' | 'Part B' | 'Not Annex I' | 'To confirm';
  module: string;
  legislation: LegislationFlag[];
  deltas: DeltaItem[];
  readiness: number; // 0-100
}

export function evaluateDelta(a: DeltaAnswers): DeltaResult {
  const partly = a.productType === 'partly-completed';
  const part: DeltaResult['part'] =
    a.annexI === 'part-a' ? 'Part A'
    : a.annexI === 'part-b' ? 'Part B'
    : a.annexI === 'none' ? 'Not Annex I' : 'To confirm';

  const route = partly
    ? 'Partly completed machinery: Regulation (EU) 2023/1230 applies — you issue a Declaration of Incorporation (Annex V Part B) and assembly instructions; no CE marking of your own.'
    : a.productType === 'other'
      ? 'Scope to confirm: check Article 2 of Regulation (EU) 2023/1230 — if the product is machinery, a safety component, interchangeable equipment or a lifting accessory, the Regulation applies from 20 January 2027.'
      : 'Regulation (EU) 2023/1230 (Machinery Regulation) applies — it replaces Directive 2006/42/EC from 20 January 2027.';

  const module_ = partly
    ? 'No conformity-assessment module for partly completed machinery: compile Annex IV Part B technical documentation and issue the Declaration of Incorporation.'
    : part === 'Part A'
      ? 'Annex I Part A: a notified body is always involved — EU-type examination (Module B) + supervised product checks (Module C), full quality assurance (Module H), or unit verification (Module G) (Article 25). Book notified-body capacity early.'
      : part === 'Part B'
        ? 'Annex I Part B: internal production control (Module A) is allowed only if harmonised standards / common specifications are applied in full and cover all relevant EHSRs; otherwise Module B+C, H or G with a notified body (Article 25).'
        : part === 'Not Annex I'
          ? 'Not listed in Annex I: internal production control (Module A) — you assess conformity yourself against Annex III EHSRs and compile the Annex IV technical file.'
          : 'Conformity route depends on the Annex I check: Part A always needs a notified body; Part B needs one unless harmonised standards are applied in full; otherwise Module A. Confirm the category first — it drives lead time.';

  const legislation: LegislationFlag[] = [
    {
      name: 'Machinery Regulation (EU) 2023/1230',
      status: a.productType === 'other' ? 'possibly' : 'applicable',
      reason: partly ? 'Partly completed machinery route (DoI, Annex IV Part B).' : 'Core legislation for this product; applies 20 Jan 2027.',
    },
    {
      name: 'EMC Directive 2014/30/EU',
      status: a.power === 'manual' && a.connectivity === 'none' ? 'unlikely' : 'applicable',
      reason: 'Electrical/electronic equipment that can emit or be disturbed by electromagnetic interference.',
    },
    {
      name: 'Low Voltage Directive 2014/35/EU',
      status: a.voltage === 'lvd' ? 'possibly' : a.voltage === 'unsure' ? 'possibly' : 'unlikely',
      reason: a.voltage === 'lvd'
        ? 'Voltage in LVD range — note electrical safety of machinery is largely covered via Annex III 1.5.1; check whether LVD applies to the product as such.'
        : 'Outside the LVD voltage range or no electrical supply.',
    },
    {
      name: 'ATEX Directive 2014/34/EU',
      status: a.atex === 'yes' ? 'applicable' : a.atex === 'unsure' ? 'possibly' : 'unlikely',
      reason: 'Equipment for explosive atmospheres needs ATEX assessment and marking.',
    },
    {
      name: 'Pressure Equipment Directive 2014/68/EU',
      status: a.pressure === 'yes' ? 'possibly' : a.pressure === 'unsure' ? 'possibly' : 'unlikely',
      reason: 'Pressure equipment above 0.5 bar may fall under PED (with machinery exclusions to check per assembly).',
    },
    {
      name: 'Radio Equipment Directive 2014/53/EU (+ EN 18031 cyber)',
      status: a.connectivity === 'radio-internet' ? 'applicable' : a.connectivity === 'unsure' ? 'possibly' : 'unlikely',
      reason: 'Radio equipment: RED applies; internet-connected radio also carries cybersecurity requirements (EN 18031) until the CRA takes over.',
    },
    {
      name: 'Cyber Resilience Act (EU) 2024/2847',
      status: a.connectivity === 'radio-internet' || a.connectivity === 'wired-local'
        ? 'possibly' : a.connectivity === 'unsure' ? 'possibly' : 'unlikely',
      reason: 'Products with digital elements: vulnerability reporting already applies; full duties (SBOM, support period, security updates) from 11 Dec 2027. Industrial machinery is not excluded — screen carefully.',
    },
    {
      name: 'AI Act (EU) 2024/1689 — screening',
      status: a.softwareAi === 'ai-safety' ? 'applicable' : a.softwareAi === 'unsure' ? 'possibly' : 'unlikely',
      reason: a.softwareAi === 'ai-safety'
        ? 'AI as/for a safety component: Annex I Part A of the Machinery Regulation covers self-evolving safety components; AI-Act high-risk duties for machinery are being channelled through the Machinery Regulation (expected 2028) — plan evidence now.'
        : 'No AI safety function indicated; convenience/QC AI is not a safety component.',
    },
    {
      name: 'General Product Safety Regulation (EU) 2023/988',
      status: a.users === 'consumer' ? 'possibly' : 'unlikely',
      reason: a.users === 'consumer'
        ? 'Consumer use: GPSR online-offer/accident-notification/recall rules can apply alongside machinery law.'
        : 'Professional machinery: GPSR economic-operator duties largely do not apply to harmonised products.',
    },
  ];
  if (a.food === 'yes') {
    legislation.push({
      name: 'Food-contact / hygiene rules',
      status: 'possibly',
      reason: 'Food/pharma/cosmetics contact: Annex III Part 2 hygiene EHSRs plus food-contact material rules (e.g. Regulation (EC) 1935/2004) to check.',
    });
  }

  const deltas: DeltaItem[] = [];
  const add = (id: string, title: string, detail: string, severity: DeltaItem['severity']) =>
    deltas.push({ id, title, detail, severity });

  if (a.currentCe !== 'regulation') {
    add('delta-regulation', 'Re-assess against the Regulation, not the Directive',
      'Machines placed on the market from 20 Jan 2027 must meet Regulation (EU) 2023/1230. A Directive-era file is the starting point, not the finish line.', 'high');
  }
  if (a.techFile !== 'yes') {
    add('delta-techfile', 'Compile the Annex IV technical file (15 points, Part A)',
      'Annex IV Part A lists 15 documentation points (a)–(o) — description, drawings, risk assessment, standards list, test reports, instructions, DoC and more. Start the inventory now.', 'high');
  } else if (a.currentCe !== 'regulation') {
    add('delta-annexiv', 'Check the file against all 15 Annex IV points',
      'Directive-era files often miss newer points: safety-software source/logic on reasoned request, autonomous-system validation data, and supplier declarations.', 'medium');
  }
  if (partly) {
    add('delta-partb', 'Annex IV Part B + Declaration of Incorporation',
      'Partly completed machinery needs the 13 Part B documentation points, assembly instructions and an Annex V Part B Declaration of Incorporation for your integrator.', 'high');
  }
  if (a.annexI === 'part-a' || a.annexI === 'part-b' || a.annexI === 'unsure') {
    add('delta-notified-body', 'Confirm Annex I category and notified-body route',
      module_, a.annexI === 'unsure' ? 'high' : 'medium');
  }
  if ((a.connectivity !== 'none' || a.softwareAi === 'software-safety' || a.softwareAi === 'ai-safety') && a.cyber !== 'yes') {
    add('delta-cyber', 'Add cybersecurity evidence (Annex III 1.1.9 / 1.2.1)',
      'New in the Regulation: protection against corruption, evidence of legitimate/illegitimate intervention, authenticated updates and a safety-software inventory. Legacy files almost never contain this.', 'high');
  }
  if (a.softwareAi === 'ai-safety') {
    add('delta-ai', 'AI safety component: validation data for self-evolving behaviour',
      'Annex IV requires data on validation/testing of autonomous behaviour and Annex I Part A routing applies. Document training/validation evidence and human-oversight measures.', 'high');
  }
  if (a.instructions !== 'digital' && a.instructions !== 'paper-multilingual') {
    add('delta-instructions', 'Instructions: destination languages + digital option',
      'Instructions and safety information must be in the language(s) determined by each destination Member State (Belgium: NL/FR/DE by region). Digital instructions are allowed if access is marked on the machine, they stay online ≥10 years, and a free paper copy is provided on request at purchase.', 'high');
  } else if (a.instructions === 'digital') {
    add('delta-digital-instructions', 'Digital instructions: hosting + paper-request process',
      'Keep digital instructions online for the expected lifetime and at least 10 years, mark access on the machine, and log/fulfil free paper-copy requests within one month.', 'medium');
  }
  if (a.docExists !== 'yes') {
    add('delta-doc', 'Draft the EU Declaration of Conformity (Annex V)',
      'Annex V prescribes the DoC content (product identification, legislation, standards with parts applied, notified body, signatory). It must be translated for destination markets.', 'high');
  } else if (a.currentCe !== 'regulation') {
    add('delta-doc-content', 'Update the DoC to Annex V content + translations',
      'Check the existing DoC against Annex V Part A (or Part B for incorporation) and prepare destination-language versions — including Dutch for Flanders.', 'medium');
  }
  if (a.standards !== 'current') {
    add('delta-standards', 'Verify harmonised-standard editions and OJ citation',
      'Presumption of conformity only comes from standards cited in the Official Journal under the Regulation. Old editions or Directive-era citations need checking, with full/partial application recorded.', 'medium');
  }
  if (a.supplierDocs !== 'yes') {
    add('delta-suppliers', 'Collect supplier declarations (DoI/DoC)',
      'Declarations for incorporated partly completed machinery and components belong in your file (Annex IV). Chasing suppliers is usually the long pole — start early.', 'medium');
  }
  if (a.retention !== 'yes') {
    add('delta-retention', 'Set up 10-year retention of file + DoC',
      'Technical documentation and the DoC must be kept for at least 10 years after placing on the market and produced on reasoned request (Article 10). Decide where the controlled archive lives.', 'medium');
  }
  add('delta-series', 'Series-production conformity process',
      'Article 10(4): procedures to keep series production in conformity, including taking account of standards changes and a complaints/non-conformity register where appropriate.', 'low');

  // Readiness: start at 100, deduct by severity of open deltas.
  const deduction = deltas.reduce(
    (sum, d) => sum + (d.severity === 'high' ? 10 : d.severity === 'medium' ? 5 : 2), 0,
  );
  const readiness = Math.max(5, Math.min(100, 100 - deduction));

  return { route, part, module: module_, legislation, deltas, readiness };
}

/** Prefilled synthetic example (Flemish packaging-machine OEM). */
export const DEMO_DELTA_ANSWERS: DeltaAnswers = {
  productType: 'machinery',
  annexI: 'none',
  users: 'professional',
  power: 'electric',
  voltage: 'lvd',
  connectivity: 'radio-internet',
  softwareAi: 'software-safety',
  pressure: 'no',
  atex: 'no',
  food: 'yes',
  currentCe: 'directive',
  techFile: 'yes',
  docExists: 'yes',
  instructions: 'paper-one',
  standards: 'old',
  supplierDocs: 'no',
  cyber: 'no',
  retention: 'unsure',
};

export function deltaResultMarkdown(a: DeltaAnswers, r: DeltaResult): string {
  const lines = [
    '# Directive → Regulation delta check',
    '',
    '> Guidance only — not legal advice. Verify against Regulation (EU) 2023/1230.',
    '',
    `**Readiness:** ${r.readiness}%`,
    '',
    '## Route',
    r.route,
    '',
    `**Annex I:** ${r.part}`,
    '',
    `**Conformity assessment:** ${r.module}`,
    '',
    '## Other legislation screening',
    ...r.legislation.map((l) => `- **${l.name}** — ${l.status}: ${l.reason}`),
    '',
    '## Delta list (what changes for you)',
    ...r.deltas.map((d) => `- [${d.severity}] **${d.title}** — ${d.detail}`),
    '',
    '## Your answers',
    ...DELTA_QUESTIONS.map((q) => {
      const opt = q.options.find((o) => o.value === a[q.id]);
      return `- ${q.label} **${opt?.label ?? a[q.id] ?? '—'}**`;
    }),
    '',
  ];
  return lines.join('\n');
}
