# EvidencePack use cases

Six concrete scenarios, each with the persona, the problem, the workflow in
EvidencePack, and the outputs. All company/machine names are synthetic; the
sample data for use cases 1, 4, 5 and 6 is in
[`../examples/`](../examples/README.md), and the built-in demo dataset
(PackMaster PM-450) mirrors use case 1.

EvidencePack is a working aid for preparing technical documentation. It is
not legal advice and does not establish conformity; every output needs
review by a qualified person against the official text of Regulation (EU)
2023/1230 and the applicable harmonised standards.

---

## 1. Machinery OEM preparing for 20 January 2027

**Persona.** Compliance/engineering lead at a 20–500 person machinery OEM
(e.g. "PackSystems BV", sealing machines). One product line, documents in
Word/PDF/spreadsheets, no ALM suite, no dedicated compliance department.

**Problem.** The Machinery Regulation (EU) 2023/1230 applies from
20 January 2027. The technical file exists as a folder: requirements spec,
an ageing risk assessment, test reports, a manual. Nobody can say which
Annex IV points are covered, which safety requirements lack test evidence,
or whether the standards applied still give presumption of conformity.

**Workflow in EvidencePack.**

1. **Documents:** upload the requirements spec, risk assessment, test
   reports and instructions (PDF/DOCX parsed locally). Or start from
   `examples/packmaster/`.
2. **Extraction review:** approve/edit/reject each extracted requirement,
   hazard and evidence item — each carries a quoted citation.
3. **Traceability:** check auto-suggested requirement→evidence links;
   uncovered requirements (in the example: noise `REQ-005`, intervention
   logging `REQ-009`) become explicit gaps, not surprises.
4. **Annex IV checklist:** work all 15 Part A points; mark conditional
   points not-applicable with justification; complete EHSR applicability
   and the cybersecurity section.
5. **Risk register:** seed from extracted hazards; complete ISO 12100
   estimation, three-step measures, residual risk into instructions, and
   PLr vs achieved PL.
6. **Standards:** register each standard with edition and OJ citation
   status under the Regulation; act on the warnings.
7. **Gap dashboard:** assign an owner and due date to every open gap.
8. **DoC draft + Export:** generate the Annex V draft, sign off, export
   the evidence pack (Markdown/Word/print) and CSV registers.

**Outputs.** Completeness score with distribution, traceability matrix,
prioritised gap list with owners/dates, ISO 12100 risk register, standards
register, DoC draft, signed evidence pack, hash-chained activity log, and
a portable project file for the 10-year retention duty.

---

## 2. Tier-2 supplier: evidence for an OEM customer

**Persona.** Quality/engineering manager at an automotive or machinery
Tier-2 supplier whose OEM customer demands traceable requirement-to-test
evidence (ASPICE/ISO 26262-style) at each milestone.

**Problem.** The proof exists but is spread across documents; assembling
an assessor-ready matrix by hand takes days and goes stale immediately.
Buying and migrating to an enterprise ALM suite is out of proportion.

**Workflow in EvidencePack.**

1. Import the customer's requirements as CSV (`id,title,text`) — see
   `examples/packmaster/requirements-import.csv` — or upload the spec.
2. Upload internal test/validation reports; extract evidence with
   citations; review and approve.
3. **Traceability:** confirm links; when a requirement changes, suspect
   links flag exactly which evidence must be re-checked.
4. Export the **traceability matrix and registers as Excel/CSV** for the
   customer, plus the signed evidence pack as Word/PDF.
5. Save a **baseline snapshot** per customer milestone; the diff view shows
   what changed since the last delivery.

**Outputs.** Customer-ready traceability matrix (CSV), evidence pack with
citations and sign-off, milestone snapshots with change diffs, and an
activity log that shows who approved what, when.

---

## 3. Partly completed machinery (Annex IV Part B)

**Persona.** Manufacturer of a sub-assembly (e.g. a drive unit, a robot
cell frame, a conveyor section) sold for incorporation into a final
machine by an integrator.

**Problem.** Partly completed machinery needs its own technical
documentation (Annex IV Part B, 13 points a–m), assembly instructions
(Annex XI) and a declaration of incorporation (Annex V Part B) — not a
full declaration of conformity. Teams routinely prepare the wrong set.

**Workflow in EvidencePack.**

1. Upload the sub-assembly's requirements, risk assessment and test
   evidence; extract and review as usual.
2. **Annex IV checklist:** enable the **Part B toggle** to add the 13
   partly-completed-machinery points alongside Part A; decide EHSR
   applicability for the incorporated state.
3. Complete the risk register for hazards that remain for the integrator,
   and flag residual risks that must appear in the assembly instructions.
4. **Gap dashboard:** track missing assembly instructions, interface
   specifications and incorporation test results with owners/dates.
5. Export the pack for the integrator; keep the project file as the Part B
   technical documentation record.

**Outputs.** Part B checklist status, residual-risk list for the assembly
instructions, gap action plan, and an evidence pack the integrator can
file with their own technical documentation. (The declaration of
incorporation itself is drafted from the DoC generator's fields and
adapted to Annex V Part B wording by the reviewer.)

---

## 4. Retrofit / substantial modification of an existing machine

**Persona.** Retrofit engineer or the machine owner's engineering team
modifying a machine already in service — new drive, new controls, added
guarding (sample data: `examples/conveyor-retrofit/`).

**Problem.** If the modification is *substantial*, the modifier becomes
the manufacturer of a new machine, with full conformity duties for the
modified machine. Even when it is not, someone must document what changed,
which hazards are new, and what was re-verified. The original technical
file is often incomplete or missing.

**Workflow in EvidencePack.**

1. Upload the retrofit requirements, the delta risk assessment (changed
   hazards only) and the new test report.
2. Extract and review; traceability shows which new requirements are
   verified and which are not (in the example: remote-access accounts
   `REQ-105`, rating plate `REQ-106`).
3. **Risk register:** seed from the new hazards; record measures and
   residual risks, distinguishing changed vs unchanged parts.
4. **Annex IV checklist:** use the gap list as the substantial-modification
   discussion record — drawings, instructions supplement, declarations,
   marking — marking genuinely unchanged items with justifications.
5. **Gap dashboard + export:** owned/dated actions (rating plate, account
   test with customer IT, instructions supplement) and a signed pack
   documenting the modification.

**Outputs.** A modification evidence pack: changed-requirement traceability,
delta risk register, explicit gap/justification record supporting the
substantial-modification decision, and the action list to close it.
EvidencePack structures the evidence; the substantial-modification
judgement itself stays with qualified people.

---

## 5. Cybersecurity evidence for a connected machine

**Persona.** Controls/software lead adding networked HMI, remote access or
over-the-air updates to a machine whose technical file predates the
Regulation's cybersecurity duties.

**Problem.** Annex III 1.1.9 (protection against corruption) and 1.2.1
(logging) are new law: connections must not create hazards, safety-critical
software/data must be protected, interventions must leave evidence, and
installed safety software must be identifiable (Annex IV(m): source/logic
producible on reasoned request). Legacy files say none of this.

**Workflow in EvidencePack.**

1. Upload the software/update specification and security test reports;
   extract requirements such as authenticated updates (example:
   `REQ-008`, verified by `TEST-008`) and intervention logging
   (`REQ-009`, deliberately unverified).
2. **Annex IV checklist → Cybersecurity:** work the seven 1.1.9/1.2.1
   items (connection safety, corruption protection, intervention
   evidence, software identification, authenticated updates, logging,
   source availability) with evidence notes.
3. **Safety-software inventory:** list each safety-related component with
   version and how source/logic can be produced on reasoned request.
4. **Risk register:** carry the corruption hazard (`HAZ-007` in the
   example) through estimation and measures like any other hazard.
5. **Gap dashboard:** the unverified logging requirement and partial cyber
   items become owned, dated actions instead of audit findings.

**Outputs.** A cybersecurity section for the technical file, safety-software
inventory, and traceable requirement→test evidence for update/authentication
controls.

---

## 6. The evidence audit sprint (done-with-you service)

**Persona.** External compliance/engineering consultant (or the OEM's own
lead) running a fixed-price, two-to-four-week review of one product line
before an audit, customer assessment or notified-body visit.

**Problem.** The client needs a defensible answer to "how complete is our
technical file, and what exactly is missing?" — without a six-month ALM
procurement. The consultant needs a repeatable method and deliverables
that survive scrutiny.

**Workflow in EvidencePack.**

1. **Intake (week 0–1):** client documents are uploaded (locally parsed;
   data handling agreed up front). Extraction with citations; consultant
   reviews every item with the client's engineer.
2. **Analysis (week 1–2):** traceability, Annex IV A/B checklist, EHSR
   applicability, cyber section, ISO 12100 register, standards/OJ review.
   Baseline snapshot saved at sprint start.
3. **Findings (week 2–3):** gap dashboard becomes the action plan —
   owner and due date per gap, prioritised by audit risk. Review session
   walks the client's lead through the evidence.
4. **Handover (week 3–4):** signed evidence pack (Word/PDF + CSV
   registers), DoC draft, project file handed over so the client can keep
   it current; optional subscription keeps traceability live as documents
   change.

**Outputs.** Completeness score, traceability matrix, prioritised gap
action plan, risk/standards registers, DoC draft, signed evidence pack and
the project file — the deliverables listed on the landing page, produced
with the same tool the client can keep using afterwards.

---

## Choosing a starting point

| Situation | Start with |
| --- | --- |
| First look, two minutes | **Load demo dataset** in the app |
| Hands-on with sample files | [`examples/packmaster/`](../examples/README.md) |
| Retrofit / modification | [`examples/conveyor-retrofit/`](../examples/README.md) |
| Requirements already in Excel | `examples/packmaster/requirements-import.csv` |
| Your real documents | **Documents → Upload files** (PDF/DOCX/text/CSV) |
