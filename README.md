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

## Features

- **Dashboard** — completeness score, document/requirement/evidence/gap counts.
- **Document intake** — upload `.txt` / `.md` / `.csv` / `.json`, paste text, or
  load the built-in synthetic demo dataset (fictional "PackMaster PM-450"
  packaging machine with deliberate gaps). Documents are type-tagged
  (requirement spec, test report, manual, risk assessment, drawing,
  calculation, declaration, other).
- **Extraction with citations** — requirements (`REQ-001`), hazards and
  evidence items, each grounded in a quoted snippet from its source document.
  Every item is human-reviewed: approve, edit or reject.
- **Traceability matrix** — requirement → linked evidence, auto-suggested by
  ID citation / keyword matching, manually editable; status covered / partial /
  missing.
- **Checklist & gap analysis** — simplified Annex IV technical-file checklist
  (risk assessment, EHSRs, drawings, calculations, test reports, instructions,
  EU declaration of conformity, software/cyber evidence) with explanation and
  suggested next action per gap.
- **Evidence pack export** — Markdown download with summary, traceability
  matrix, checklist status, gaps and a sign-off block. Export is disabled
  until a named reviewer confirms the review.
- **Demo mode** — works fully offline with no API key, using local heuristic
  extraction. With a Gemini API key, extraction uses Gemini with structured
  JSON output and citation grounding, falling back to local mode on error.

## Run locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173) and click
**Load demo dataset**.

Production build:

```bash
npm run build
npm run preview
```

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
├── .env.example          # Gemini key template (copy to .env)
└── src/
    ├── main.tsx          # entry point
    ├── App.tsx           # shell, navigation, state
    ├── styles.css
    ├── types.ts          # shared types
    ├── data/
    │   ├── demo.ts       # synthetic demo dataset
    │   └── checklist.ts  # Machinery Regulation checklist definitions
    ├── services/
    │   ├── extract.ts    # local heuristic extraction (demo mode)
    │   ├── gemini.ts     # Gemini extraction via @google/genai
    │   ├── analysis.ts   # traceability links, checklist, completeness score
    │   └── exportPack.ts # Markdown evidence pack generation + download
    └── components/
        ├── Dashboard.tsx
        ├── Documents.tsx
        ├── ExtractionReview.tsx
        ├── Traceability.tsx
        ├── Checklist.tsx
        └── ExportPanel.tsx
```

## Roadmap

- PDF/DOCX ingestion with layout-aware citation anchors (page + paragraph).
- EHSR-by-EHSR mapping (Annex III) and harmonised-standards suggestions.
- ISO 26262 / ASPICE evidence templates for automotive suppliers.
- Fault-injection evidence module: generate and attach simulation-based
  verification evidence to requirements.
- Multi-user review workflow, audit trail, and versioned technical files.
- Backend proxy for Gemini + EU data-residency deployment options.

## Disclaimer

EvidencePack is a working aid for preparing technical documentation. It is
**not legal advice**, does not establish conformity, and its AI-extracted
output requires review by a qualified person before use in any conformity
assessment. The checklist is a simplification of Annex IV of Regulation (EU)
2023/1230; always verify against the official regulation text and applicable
harmonised standards.
