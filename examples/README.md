# EvidencePack examples

Ready-to-try sample packs. **All data is synthetic** — PackSystems BV, the
PackMaster PM-450 and the BC-12 conveyor are fictional, and the gaps are
deliberate. Nothing here is a real technical file.

There are two ways in:

1. **Fastest:** open the app and click **Load demo dataset** (dashboard or
   Project menu). That loads a pre-filled PM-450 project — documents, risk
   register, EHSR/cyber sections, standards and a DoC draft.
2. **Hands-on:** upload the files below yourself, in order, and work through
   extraction → review → traceability → checklist → export. This is the
   workflow you would use with real documents.

## Pack 1 — `packmaster/` (packaging machine OEM)

Upload these four files together in **Documents → Upload files**, check the
auto-guessed types, then click **Extract**:

| File | Expected type |
| --- | --- |
| `01-requirements.md` | Requirement spec |
| `02-risk-assessment.md` | Risk assessment |
| `03-test-report.md` | Test report |
| `04-instructions-excerpt.md` | Manual / instructions |

### What to expect (local/demo extraction, no API key)

- **25 extracted items:** 10 requirements (`REQ-001`…`REQ-010`),
  7 hazards (`HAZ-001`…`HAZ-007`), 8 evidence items
  (`TEST-001`…`TEST-004`, `TEST-006`…`TEST-008`, `TEST-010`).
- **Traceability:** 8 requirements covered; **`REQ-005` (noise) and
  `REQ-009` (intervention logging) missing** — no test evidence exists for
  them, on purpose.
- **Completeness score ≈ 66%** straight after extraction (before you fill
  the risk/standards/EHSR registers). Annex IV points (c) drawings,
  (h) production means, (j) declarations of incorporation,
  (l) series-production measures and (n) sensor/autonomous system show as
  missing; (e) standards, (k) incorporated declarations and
  (m) safety-software source show as partial. Several of those are
  conditional — mark them *not applicable* with a justification, or file the
  missing document, and watch the score move.
- **Risk register:** open **Risk register → Seed from extracted hazards**
  to create 7 rows from `HAZ-001`…`HAZ-007`, then complete severity/
  probability, the three-step measures, residual-risk flags and the
  PLr vs achieved-PL check (the demo dataset shows a worked version).
- **Cybersecurity:** `REQ-008`/`TEST-008` cover authenticated updates, but
  `HAZ-007` + missing `REQ-009` leave Annex III 1.1.9 intervention logging
  open — work it in **Annex IV checklist → Cybersecurity**.

### Alternative inputs in the same folder

- `requirements-import.csv` — the same 10 requirements as
  `id,title,text`. Use **Documents → Import requirements from CSV** *instead
  of* uploading `01-requirements.md` (not both, or requirements duplicate).
  Imported rows arrive pre-approved.
- `standards.csv` — five standards with edition, OJ status and
  full/partial application. There is no standards import yet: use it as the
  reference list to type into **Standards** (the demo dataset seeds four of
  them). OJ statuses are marked `pending` on purpose — verify citation
  under Regulation (EU) 2023/1230 before relying on presumption of
  conformity.

## Pack 2 — `conveyor-retrofit/` (substantial modification)

A 2011 belt conveyor retrofitted with a new drive, variable-speed
controller and light curtains. Upload the three files in order and extract.

### What to expect

- **15 extracted items:** 6 requirements (`REQ-101`…`REQ-106`),
  5 hazards (`HAZ-101`…`HAZ-105`), 4 evidence items
  (`TEST-101`…`TEST-104`).
- **Traceability:** 4 covered; **`REQ-105` (individual remote-access
  accounts) and `REQ-106` (new rating plate) missing**.
- **Completeness score ≈ 55%** after extraction. No instructions supplement
  is included, so Annex IV (i) shows partial; drawings, production means
  and the conditional points are open — exactly the discussion a
  substantial-modification assessment has to settle (see use case 4 in
  [`../docs/use-cases.md`](../docs/use-cases.md)).

## Suggested 10-minute tour

1. Load the demo dataset; read the dashboard (score, distribution bars,
   top gaps, recent activity).
2. **Extraction review:** approve a few items, edit one title, reject none —
   then check **Traceability** for suspect links and re-confirm them.
3. **Gap dashboard:** give two gaps an owner and a due date (one in the
   past, to see overdue highlighting).
4. **DoC draft:** complete the signatory fields and print/save the draft.
5. **Export pack:** enter a reviewer name, tick the confirmation, download
   the Markdown pack and one CSV register.
6. **Activity & snapshots:** save a baseline snapshot, verify the hash
   chain, export the project file (JSON) and re-import it.

With a Gemini API key configured (see the main README), extraction uses
Gemini instead of the local heuristic; counts and wording may differ
slightly, and every item still needs your review.
