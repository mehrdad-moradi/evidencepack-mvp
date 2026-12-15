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
