import type { LanguageState, RiskRow } from '../types';

/**
 * Destination-market language derivation + instructions builder data.
 * Guidance only: Member States determine required languages; Belgium is
 * regional (NL Flanders / FR Wallonia / DE German-speaking Community,
 * NL+FR Brussels) — verify the regional requirement before promising.
 */

export interface Market {
  code: string;
  name: string;
  languages: string[]; // language codes
  note?: string;
}

export const LANGUAGE_NAMES: Record<string, string> = {
  nl: 'Nederlands', fr: 'Français', de: 'Deutsch', en: 'English',
  es: 'Español', it: 'Italiano', pl: 'Polski', pt: 'Português',
  cs: 'Čeština', sk: 'Slovenčina', hu: 'Magyar', ro: 'Română',
  bg: 'Български', hr: 'Hrvatski', sl: 'Slovenščina', da: 'Dansk',
  sv: 'Svenska', fi: 'Suomi', et: 'Eesti', lv: 'Latviešu',
  lt: 'Lietuvių', el: 'Ελληνικά', mt: 'Malti', ga: 'Gaeilge',
};

export const MARKETS: Market[] = [
  { code: 'BE', name: 'Belgium', languages: ['nl', 'fr', 'de'], note: 'Regional: NL in Flanders, FR in Wallonia, DE in the German-speaking Community, NL+FR in Brussels. Nationwide sale normally means NL+FR+DE — verify regional requirement.' },
  { code: 'NL', name: 'Netherlands', languages: ['nl'] },
  { code: 'FR', name: 'France', languages: ['fr'] },
  { code: 'DE', name: 'Germany', languages: ['de'] },
  { code: 'LU', name: 'Luxembourg', languages: ['fr', 'de'] },
  { code: 'AT', name: 'Austria', languages: ['de'] },
  { code: 'ES', name: 'Spain', languages: ['es'] },
  { code: 'IT', name: 'Italy', languages: ['it'] },
  { code: 'PL', name: 'Poland', languages: ['pl'] },
  { code: 'PT', name: 'Portugal', languages: ['pt'] },
  { code: 'CZ', name: 'Czechia', languages: ['cs'] },
  { code: 'SK', name: 'Slovakia', languages: ['sk'] },
  { code: 'HU', name: 'Hungary', languages: ['hu'] },
  { code: 'RO', name: 'Romania', languages: ['ro'] },
  { code: 'BG', name: 'Bulgaria', languages: ['bg'] },
  { code: 'HR', name: 'Croatia', languages: ['hr'] },
  { code: 'SI', name: 'Slovenia', languages: ['sl'] },
  { code: 'DK', name: 'Denmark', languages: ['da'] },
  { code: 'SE', name: 'Sweden', languages: ['sv'] },
  { code: 'FI', name: 'Finland', languages: ['fi', 'sv'] },
  { code: 'EE', name: 'Estonia', languages: ['et'] },
  { code: 'LV', name: 'Latvia', languages: ['lv'] },
  { code: 'LT', name: 'Lithuania', languages: ['lt'] },
  { code: 'GR', name: 'Greece', languages: ['el'] },
  { code: 'MT', name: 'Malta', languages: ['mt', 'en'] },
  { code: 'IE', name: 'Ireland', languages: ['en', 'ga'] },
  { code: 'CY', name: 'Cyprus', languages: ['el'] },
];

export function requiredLanguages(marketCodes: string[]): string[] {
  const langs = new Set<string>();
  for (const code of marketCodes) {
    MARKETS.find((m) => m.code === code)?.languages.forEach((l) => langs.add(l));
  }
  // Stable, sales-friendly order: NL/FR/DE/EN first, then alphabetical.
  const priority = ['nl', 'fr', 'de', 'en'];
  return [...langs].sort((x, y) => {
    const px = priority.indexOf(x); const py = priority.indexOf(y);
    if (px !== -1 || py !== -1) return (px === -1 ? 99 : px) - (py === -1 ? 99 : py);
    return (LANGUAGE_NAMES[x] ?? x).localeCompare(LANGUAGE_NAMES[y] ?? y);
  });
}

export const LANG_DOC_ROWS = [
  { id: 'instructions', label: 'Instructions for use' },
  { id: 'doc', label: 'EU Declaration of Conformity' },
  { id: 'warnings', label: 'Warnings / labels on machine' },
  { id: 'ui', label: 'Software UI / HMI texts' },
] as const;

export function languageCompletion(state: LanguageState): { done: number; total: number; pct: number } {
  const langs = requiredLanguages(state.markets);
  let done = 0;
  let total = 0;
  for (const row of LANG_DOC_ROWS) {
    for (const lang of langs) {
      total += 1;
      const status = state.cells[`${row.id}:${lang}`]?.status ?? 'missing';
      if (status === 'reviewed' || status === 'published') done += 1;
    }
  }
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
}

/** Annex III 1.7.4 instructions contents (paraphrased checklist). */
export const INSTRUCTIONS_ITEMS = [
  { id: 'instr-manufacturer', title: 'Manufacturer name/address (+ authorised rep)', hint: 'As on the DoC and nameplate — consistency is checked first.' },
  { id: 'instr-designation', title: 'Designation of the machinery (model/serial identification)', hint: 'Matches nameplate, DoC and technical file.' },
  { id: 'instr-doc-copy', title: 'EU Declaration of Conformity (or content + where to obtain it)', hint: 'Copy or reference with access details.' },
  { id: 'instr-description', title: 'General description of the machinery', hint: 'What it is, main assemblies, operating principle.' },
  { id: 'instr-intended-use', title: 'Intended use and reasonably foreseeable misuse', hint: 'Limits of use from the risk assessment.' },
  { id: 'instr-residual', title: 'Residual-risk warnings', hint: 'Auto-populated below from risk-register rows flagged "to instructions".' },
  { id: 'instr-installation', title: 'Installation, assembly and connection instructions', hint: 'Including assembly instructions for partly completed machinery.' },
  { id: 'instr-operation', title: 'Operation, setting and adjustment', hint: 'Start-up, modes, stopping, emergency stop.' },
  { id: 'instr-maintenance', title: 'Maintenance, inspection and cleaning', hint: 'Isolation/lockout, intervals, spare parts.' },
  { id: 'instr-noise', title: 'Declared noise emission values', hint: 'Measured A-weighted emission at operator position(s), with uncertainty.' },
  { id: 'instr-vibration', title: 'Declared vibration values (where relevant)', hint: 'Hand-arm / whole-body values with test code reference.' },
  { id: 'instr-training', title: 'Training / competence requirements', hint: 'Who may operate and maintain, required qualifications.' },
  { id: 'instr-digital-access', title: 'Digital-instructions access marked on machine', hint: 'URL/QR on machine or nameplate; paper copy on request process.' },
] as const;

export function instructionsOutlineMarkdown(
  state: LanguageState,
  risks: RiskRow[],
  machineLabel: string,
): string {
  const residual = risks.filter((r) => r.residualToInstructions);
  const lines = [
    `# Instructions for use — outline${machineLabel ? ` (${machineLabel})` : ''}`,
    '',
    '> Structured on Annex III 1.7.4 of Regulation (EU) 2023/1230. Outline only —',
    '> content must be written and reviewed by qualified people. Not legal advice.',
    '',
    '## Contents checklist',
    ...INSTRUCTIONS_ITEMS.map((item) => {
      const entry = state.instructions[item.id];
      const status = entry?.status ?? 'missing';
      return `- [${status === 'present' ? 'x' : ' '}] **${item.title}** (${status})${entry?.note ? ` — ${entry.note}` : ''}`;
    }),
    '',
    '## Declared emission values',
    `- Noise: ${state.noiseDb || '[to measure / declare]'}`,
    `- Vibration: ${state.vibration || '[to measure / declare, or state not relevant]'}`,
    '',
    '## Residual-risk warnings (from risk register)',
    ...(residual.length
      ? residual.map((r) =>
          `- **${r.hazardRef} ${r.hazard}** (${r.lifePhase}, ${r.zone}): ${r.situation}. ` +
          `Measures in place: ${[r.measureDesign, r.measureSafeguarding].filter(Boolean).join('; ') || '—'}. ` +
          `Information for use: ${r.measureInformation || '[to write]'}`)
      : ['- No residual risks flagged "to instructions" in the risk register yet.']),
    '',
    '## Digital access',
    `- Instructions URL: ${state.digitalUrl || '[to set]'}`,
    '- Paper copy: free of charge on request at purchase, within one month (Article 10(7)).',
    '',
  ];
  return lines.join('\n');
}

export function emptyLanguageState(): LanguageState {
  return {
    markets: [],
    cells: {},
    instructions: {},
    noiseDb: '',
    vibration: '',
    digitalUrl: '',
    nameplate: { manufacturer: '', model: '', serial: '', year: '' },
    paperRequests: [],
  };
}
