# PackMaster PM-450 — Validation Test Report, January 2027 (EXAMPLE)

> Synthetic example data. Two requirements are deliberately left without
> passing evidence so traceability and gap analysis have something to find.

TEST-001: Emergency stop stopping time measured at 142 ms average over 20 trials. Verifies REQ-001. Result: PASS.
TEST-002: Sealing jaw outer surface temperature measured at 54 °C after 4 h continuous operation. Verifies REQ-002. Result: PASS.
TEST-003: Power interruption and restoration: machine did not restart; manual reset required. Verifies REQ-003. Result: PASS.
TEST-004: Guard interlock: opening the film feed guard stopped the rollers within one revolution. Verifies REQ-004. Result: PASS.
TEST-006: PL calculation for emergency stop and guard interlock functions using SISTEMA: achieved PL d. Verifies REQ-006. Result: PASS.
TEST-007: Main switch lockout verified with padlock; isolation confirmed by measurement. Verifies REQ-007. Result: PASS.
TEST-008: Unsigned software update package was rejected by the controller; signed package installed correctly. Verifies REQ-008. Result: PASS.
TEST-010: Pouch-contact parts removed without tools and cleaned with the listed agents for 50 cycles without damage. Verifies REQ-010. Result: PASS.

Open points: the noise measurement for REQ-005 was postponed (calibrated
sound level meter unavailable). Intervention logging (REQ-009) is not yet
implemented, so no test exists.
