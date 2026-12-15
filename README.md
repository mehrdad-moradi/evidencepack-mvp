# EvidencePack

**Turn scattered engineering documents into an audit-ready technical file.**

EvidencePack is an AI copilot for small machinery OEMs and automotive Tier-2
suppliers in the EU. It takes requirements specs, risk assessments, test
reports and manuals, extracts requirements / hazards / verification evidence
with quoted citations, builds a traceability matrix, runs gap analysis against
a Machinery Regulation (EU) 2023/1230 technical-file checklist, and exports a
Markdown evidence pack after human sign-off.

The Machinery Regulation (EU) 2023/1230 applies from **20 January 2027** —
EvidencePack helps small manufacturers prepare their technical documentation
before that deadline without migrating to a heavyweight ALM suite.

## Use cases & examples

- **[`docs/use-cases.md`](docs/use-cases.md)** — six worked scenarios:
  machinery OEM readiness for 20 January 2027, Tier-2 supplier evidence for
  an OEM customer, partly completed machinery (Annex IV Part B),
  retrofit/substantial modification, cybersecurity evidence for a connected
  machine, and the fixed-price evidence audit sprint.
- **[`examples/`](examples/README.md)** — ready-to-upload synthetic sample
  packs: `examples/packmaster/` (requirements, risk assessment, test
  report, instructions excerpt, requirements-import CSV, standards list)
  and `examples/conveyor-retrofit/` (substantial-modification scenario),
  with expected extraction counts and gaps. Fastest first look: open the
  app and click **Load demo dataset**.

## Screenshots

<!-- TODO(owner): add screenshots of the landing page, dashboard and
     traceability matrix here (e.g. docs/screenshots/dashboard.png) once
     the contact email and branding are final. The landing page hero
     currently uses a built-in HTML/CSS product preview instead of a
     screenshot asset. -->

## Features

- **Landing page** — entry view presenting the evidence audit-sprint offer:
  hero with an HTML/CSS product preview, feature grid, use-case cards,
  how-it-works, sprint deliverables, pricing cards, FAQ accordions and
  booking form. The form builds a `mailto:` link to the contact address in
  `src/components/Landing.tsx` (`CONTACT_EMAIL`), alongside the founder's
  LinkedIn profile and an about-the-founder section. Hash routing: `#/`
  landing, `#/app/<view>` for app views.
- **App shell** — dark grouped sidebar (Overview / Evidence / Compliance /
  Project) with live count badges and a completeness ring, collapsible on
  mobile; top strip with extraction-mode badge and a Project menu (load
  demo, export/import project file, new project); toast confirmations.
- **Dashboard** — completeness ring, KPI cards, Annex IV and traceability
  distribution bars, top gaps, recent activity, examples/use-cases card.
- **Document intake** — upload **PDF** (text extracted locally in the browser
  with pdf.js, page count shown, page markers kept in the text), **DOCX**
  (extracted locally with mammoth), `.txt` / `.md` / `.csv` / `.json`, paste
  text, or
  load the built-in synthetic demo dataset (fictional "PackMaster PM-450"
  packaging machine with deliberate gaps). PDF/DOCX parsing is browser-local;
  scanned-image PDFs without a text layer are reported as unreadable (no OCR
  yet). Documents are type-tagged
  (requirement spec, test report, manual, risk assessment, drawing,
  calculation, declaration, other).
- **Extraction with citations** — requirements (`REQ-001`), hazards and
  evidence items, each grounded in a quoted snippet from its source document.
  Every item is human-reviewed: approve, edit or reject.
- **Traceability matrix** — requirement → linked evidence, auto-suggested by
  ID citation / keyword matching, manually editable; status covered / partial /
  missing. Editing a linked requirement/evidence marks its links **suspect**
  until re-confirmed. CSV (Excel) export.
- **Complete the law** — full **Annex IV Part A checklist, all 15 points
  (a)–(o)**, with evidence hints, status derived from documents/registers and
  reviewer override (incl. not-applicable); **Annex IV Part B toggle** adds the
  13 partly-completed-machinery points. **Annex III EHSR applicability** list
  (applicable/not + justification), **cybersecurity section** (Annex III
  1.1.9/1.2.1: corruption protection, intervention logging, updates) with a
  **safety-software inventory** (name/version/source availability on reasoned
  request, Annex IV(m)). **Annex V EU Declaration of Conformity draft**
  generator (form → printable/Word/text, clearly marked DRAFT, in
  **NL/FR/DE/EN**).
- **ISO 12100 risk register** — hazard, life phase, zone, hazardous
  situation, severity × probability before/after, three-step risk-reduction
  measures, residual-risk-to-instructions flag, safety function with required
  PLr vs achieved PL (SISTEMA) pass/fail check. Seeded from extracted hazards
  and in the demo; included in pack + CSV export.
- **Standards register** — designation, title, edition, OJ citation status
  (cited under Regulation / Directive only / not cited / pending), full/partial
  application, withdrawn flag, with warnings (only OJ-cited-under-Regulation
  standards give presumption, Art. 20). Seeded with EN ISO 12100, EN ISO
  13849-1, EN 60204-1, EN ISO 14120 as examples to verify.
- **Gap dashboard** — gaps grouped by Annex IV reference / delta check /
  traceability / residual risk / standards, counts by status, residual-risk
  summary, and an editable **owner + due date** per gap with overdue
  highlighting.
- **Free delta check** (`#/app/delta`, landing hero CTA) — 18-question
  applicability & conformity-route wizard: product type, Annex I Part A/B
  screening, Article 25 module indication in plain language, and screening
  flags for EMC / LVD / ATEX / PED / RED / CRA / AI Act / GPSR. Output is a
  personalised Directive 2006/42/EC → Regulation (EU) 2023/1230 delta list
  with severity and indicative readiness score; deltas import into the gap
  dashboard, result exports as Markdown/print/JSON, answers persist in the
  project. Guidance only, not legal advice. Example answers included.
- **Languages & instructions pack** (`#/app/languages`) — target-market
  selector (all EU states) deriving required instruction/DoC/warning/UI
  languages (Belgium NL/FR/DE with regional note), translation-status matrix
  (missing → draft → translated → reviewed → published) with owner/due date,
  overdue highlighting, completion % and CSV export. **DoC draft templates in
  Dutch, French, German and English** (Annex V fixed phrases translated).
  Annex III 1.7.4 **instructions builder** checklist with residual-risk
  warnings auto-pulled from the risk register and noise/vibration declaration
  fields; outline export Markdown/Word/print. **QR/nameplate helper** for
  digital instructions (QR generated locally, printable sheet + SVG) and an
  Article 10(7) **paper-copy request log** with CSV export.
- **Local persistence & auditability** — project auto-saves in **IndexedDB**
  (browser-local, no backend) and restores on load; **project file
  export/import (JSON)**; append-only **activity log with SHA-256 hash chain**
  (document added, extraction approved/rejected, checklist change, risk row,
  export, sign-off) with in-app chain verification; named **baseline
  snapshots** with count diff vs current; New project/reset.
- **Interchange** — CSV export of traceability matrix, risk register, Annex IV
  checklist and standards register (Excel-compatible); **CSV requirements
  import** (`id,title,text`, comma or semicolon). Evidence pack export as
  **Markdown, Word (.doc) and print-to-PDF view**, gated by named human
  sign-off; pack includes risk register, EHSR/cyber sections, standards,
  DoC draft and activity log.
- **Demo mode** — works fully offline with no API key, using local heuristic
  extraction. With a Gemini API key, extraction uses Gemini with structured
  JSON output and citation grounding, falling back to local mode on error.

## Run locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173) — you land on
the audit-sprint landing page; click **Try the demo** to load the synthetic
dataset in the app.

Production build:

```bash
npm run build
npm run preview
```

## Backend (optional cloud mode)

A full backend now lives in [`backend/`](backend/README.md) — Node 22 +
TypeScript + Fastify + PostgreSQL. The browser app stays fully local by
default; set `VITE_API_URL` to enable the **Cloud workspace** view
(login/register, project push/pull sync, supplier evidence requests, share
links, alerts). Backend capabilities:

- **Multi-user workspace** — organisations, product lines, roles
  (owner/admin/editor/reviewer/viewer; reviewers/viewers/suppliers are free —
  pricing is per product line), comments, approval lock with state hash,
  hash-chained server activity log, snapshots.
- **Supplier evidence portal** — no-login magic-link upload for component
  DoI/DoC/test reports, expiry tracking and reminder jobs.
- **Standards watchtower** — watchlist per product line, OJ-status change
  events, 90/30/7-day and status-change alerts.
- **Hosted digital instructions** — versioned, multilingual public pages
  (`/public/instructions/:slug/:version`) with paper-copy request logging.
- **Auditor sharing room** — revocable read-only share links with access log.
- **GDPR** — org data export, org/user deletion; EU-hosting deployment guide
  in [`backend/README.md`](backend/README.md) (recommendation: Hetzner EU VPS
  + Docker Compose to start).

Quick start (local):

```bash
cd backend && cp .env.example .env   # set JWT_SECRET etc.
docker compose up --build           # API + PostgreSQL
# frontend, from repo root:
VITE_API_URL=http://localhost:4000 npm run dev
```

Nothing is deployed yet — hosting account, domain, SMTP and object-storage
credentials are owner decisions; see the deployment checklist in
`backend/README.md`.

## Enable Gemini extraction (Google AI Studio)

1. Go to [Google AI Studio](https://aistudio.google.com/apikey) and create an
   API key.
2. Copy `.env.example` to `.env` and set your key:

   ```bash
   cp .env.example .env
   # edit .env:
   VITE_GEMINI_API_KEY=your-key-here
   ```

3. Restart `npm run dev`. The dashboard badge will show
   "Gemini extraction enabled".

> Note: a `VITE_`-prefixed key is embedded in the browser bundle. That is fine
> for local demos and AI Studio prototypes; for production, proxy Gemini calls
> through your own backend so the key never reaches the browser. Never commit
> `.env` (it is gitignored).

## Run in Google AI Studio

This project uses the same React + TypeScript + `@google/genai` stack that
Google AI Studio generates, so it ports directly:

1. In [Google AI Studio](https://aistudio.google.com), create a new app
   (Build mode) or open an existing one.
2. Copy the contents of `src/` into the AI Studio project (keep the same file
   structure), and add `@google/genai` if it is not already a dependency.
3. In AI Studio the API key is provided through the environment; this code
   reads `import.meta.env.VITE_GEMINI_API_KEY`. If your AI Studio template
   exposes the key as `process.env.GEMINI_API_KEY` / `process.env.API_KEY`,
   adjust `getGeminiApiKey()` in `src/services/gemini.ts` accordingly.
4. Without any key the app still runs in demo mode, so you can demo first and
   wire up Gemini when ready.

Alternatively, keep developing locally and use AI Studio only to obtain and
manage your Gemini API key.

## Project structure

```
evidencepack-mvp/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── .env.example          # Gemini key + optional VITE_API_URL template
├── backend/              # Fastify + PostgreSQL API (see backend/README.md)
├── docs/
│   └── use-cases.md      # six worked scenarios (OEM, Tier-2, Part B, retrofit, cyber, sprint)
├── examples/
│   ├── README.md         # how to load the samples + expected counts/gaps
│   ├── packmaster/       # requirements, risk, tests, instructions, CSVs (synthetic)
│   └── conveyor-retrofit/ # substantial-modification sample pack (synthetic)
└── src/
    ├── main.tsx          # entry point
    ├── App.tsx           # shell (sidebar/topbar), navigation, state
    ├── styles.css        # design system (slate + teal, print styles)
    ├── types.ts          # shared types
    ├── data/
    │   ├── demo.ts       # synthetic demo dataset
    │   └── checklist.ts  # Machinery Regulation checklist definitions
    ├── services/
    │   ├── ingest.ts     # browser-local PDF (pdf.js) / DOCX (mammoth) parsing
    │   ├── extract.ts    # local heuristic extraction (demo mode)
    │   ├── gemini.ts     # Gemini extraction via @google/genai
    │   ├── analysis.ts   # traceability, Annex IV checklist, risk/PL helpers, score
    │   ├── storage.ts    # IndexedDB persistence + project normalisation
    │   ├── activity.ts   # SHA-256 hash-chained activity log
    │   ├── delta.ts      # applicability/route wizard + delta-check rules
    │   ├── languages.ts  # market→language derivation, instructions builder
    │   ├── csv.ts        # CSV import/export (Excel-compatible)
│   ├── api.ts        # optional cloud API client (VITE_API_URL)
    │   └── exportPack.ts # pack Markdown/HTML/Word/print + DoC draft text
    └── components/
        ├── icons.tsx     # inline SVG icon set + score ring (no icon dependency)
        ├── Landing.tsx   # audit-sprint landing page (entry view)
        ├── Dashboard.tsx / Documents.tsx / ExtractionReview.tsx
        ├── Traceability.tsx  # suspect links + CSV export
        ├── Checklist.tsx     # Annex IV A/B + EHSR + cybersecurity + software inventory
        ├── RiskRegister.tsx  # ISO 12100 register + PLr/PL check
        ├── Standards.tsx     # standards register + OJ warnings
        ├── Gaps.tsx          # gap dashboard, owners/due dates
        ├── Declaration.tsx   # Annex V DoC draft generator (NL/FR/DE/EN)
        ├── DeltaCheck.tsx    # free delta-check wizard + result
        ├── Languages.tsx     # language matrix, instructions, QR, paper log
        ├── Activity.tsx      # log, snapshots, project file
        ├── ExportPanel.tsx   # sign-off-gated pack + CSV exports
        └── Cloud.tsx     # cloud workspace (only when VITE_API_URL set)
```

## Roadmap

- OCR for scanned PDFs; layout-aware citation anchors (page + paragraph)
  beyond the current page markers.
- Backend is built (supplier portal, watchtower, hosted instructions,
  sharing room) but not yet deployed; next: EUR-Lex OJ feed automation,
  file download + AV scanning, invite emails, translation-memory reuse.
- ReqIF export/import for Tier-2 customer exchange; FMEA module.
- ISO 26262 / ASPICE evidence templates for automotive suppliers.
- Fault-injection evidence module: generate and attach simulation-based
  verification evidence to requirements.
- Deploy backend in the EU (see backend/README.md), then backend proxy
  for Gemini so the API key never reaches the browser.

## Disclaimer

EvidencePack is a working aid for preparing technical documentation. It is
**not legal advice**, does not establish conformity, and its AI-extracted
output requires review by a qualified person before use in any conformity
assessment. The checklist paraphrases Annex IV of Regulation (EU)
2023/1230; always verify against the official regulation text and applicable
harmonised standards.
