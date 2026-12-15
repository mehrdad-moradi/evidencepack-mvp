import type { ChecklistDefinition } from '../types';

/**
 * Simplified technical-file checklist inspired by Annex IV of the Machinery
 * Regulation (EU) 2023/1230 (applies from 20 January 2027). This is a working
 * aid, not a legal interpretation.
 */
export const CHECKLIST: ChecklistDefinition[] = [
  {
    id: 'general-description',
    title: 'General description of the machinery',
    reference: 'Machinery Regulation Annex IV',
    description: 'Description of the machine, intended use and variants covered by the technical file.',
    satisfyingDocTypes: ['manual', 'requirement-spec'],
    keywords: ['intended use', 'general description'],
    nextAction: 'Add a general description with intended use, variants and limits of use.',
  },
  {
    id: 'risk-assessment',
    title: 'Risk assessment documentation',
    reference: 'Annex IV; EN ISO 12100',
    description: 'Hazards identified, risk estimation, protective measures and residual risks.',
    satisfyingDocTypes: ['risk-assessment'],
    keywords: ['hazard', 'risk assessment', 'residual risk'],
    nextAction: 'Perform/document a risk assessment per EN ISO 12100 covering all operating modes.',
  },
  {
    id: 'ehsr',
    title: 'Essential health & safety requirements (EHSRs) applied',
    reference: 'Annex III',
    description: 'List of EHSRs that apply, how each is met, and harmonised standards used.',
    satisfyingDocTypes: [],
    keywords: ['ehsr', 'essential health', 'harmonised standard', 'en iso', 'en 60204'],
    nextAction: 'Create an EHSR checklist mapping each applicable requirement to design measures and standards.',
  },
  {
    id: 'drawings',
    title: 'Drawings and diagrams',
    reference: 'Annex IV',
    description: 'Overall and detailed drawings, electrical/pneumatic/hydraulic diagrams.',
    satisfyingDocTypes: ['drawing'],
    keywords: ['drawing', 'diagram', 'schematic', 'circuit diagram'],
    nextAction: 'Add controlled drawings and circuit diagrams with revision status.',
  },
  {
    id: 'calculations',
    title: 'Calculations and design evidence',
    reference: 'Annex IV',
    description: 'Strength/stability calculations, PL/SIL calculations, component selection evidence.',
    satisfyingDocTypes: ['calculation'],
    keywords: ['calculation', 'pl d', 'performance level', 'sistema', 'safety integrity'],
    nextAction: 'File design calculations, including safety-related control system verification (e.g. PL per EN ISO 13849-1).',
  },
  {
    id: 'test-reports',
    title: 'Test reports',
    reference: 'Annex IV',
    description: 'Reports of tests performed on the machinery or components, linked to requirements.',
    satisfyingDocTypes: ['test-report'],
    keywords: ['test report', 'result: pass', 'measured'],
    nextAction: 'Run and document validation tests; link each report to the requirements it verifies.',
  },
  {
    id: 'instructions',
    title: 'Instructions for use',
    reference: 'Annex IV; Annex III §1.7.4',
    description: 'Instructions covering intended use, residual risks, maintenance and declared emissions.',
    satisfyingDocTypes: ['manual'],
    keywords: ['instructions for use', 'maintenance', 'residual risk'],
    nextAction: 'Complete instructions including residual risks, maintenance and declared noise/vibration values.',
  },
  {
    id: 'declaration',
    title: 'EU declaration of conformity',
    reference: 'Annex V',
    description: 'Signed EU declaration of conformity referencing the applicable legislation and standards.',
    satisfyingDocTypes: ['declaration'],
    keywords: ['declaration of conformity', 'declares that'],
    nextAction: 'Draft and sign the EU declaration of conformity once the technical file is complete.',
  },
  {
    id: 'software-cyber',
    title: 'Software / digital elements evidence',
    reference: 'Annex III §1.1.9, §1.2.1 (2023/1230)',
    description: 'Evidence that software, data and remote access cannot create hazardous situations; update integrity.',
    satisfyingDocTypes: [],
    keywords: ['software update', 'authenticated', 'cyber', 'remote access'],
    nextAction: 'Document software identification, update authentication and protection against corruption of safety functions.',
  },
];
