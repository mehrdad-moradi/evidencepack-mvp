import { useMemo, useState } from 'react';
import qrcode from 'qrcode-generator';
import type {
  LangCell, LangDocStatus, LanguageState, PaperRequest, RiskRow, View,
} from '../types';
import { LANG_STATUS_LABELS, uid } from '../types';
import {
  INSTRUCTIONS_ITEMS, LANG_DOC_ROWS, LANGUAGE_NAMES, MARKETS,
  instructionsOutlineMarkdown, languageCompletion, requiredLanguages,
} from '../services/languages';
import { downloadCsv, downloadText } from '../services/csv';
import { downloadMarkdown, downloadWordDoc, markdownToHtml, openPrintView } from '../services/exportPack';

interface Props {
  state: LanguageState;
  risks: RiskRow[];
  machineLabel: string;
  onChange: (state: LanguageState, logDetail?: string) => void;
  onNavigate: (view: View) => void;
}

const STATUSES = Object.keys(LANG_STATUS_LABELS) as LangDocStatus[];

function qrSvg(url: string): string | null {
  if (!url.trim()) return null;
  try {
    const qr = qrcode(0, 'M');
    qr.addData(url.trim());
    qr.make();
    return qr.createSvgTag({ cellSize: 5, margin: 8, scalable: true });
  } catch {
    return null;
  }
}

export default function Languages(p: Props) {
  const s = p.state;
  const langs = requiredLanguages(s.markets);
  const completion = languageCompletion(s);
  const today = new Date().toISOString().slice(0, 10);
  const [paperForm, setPaperForm] = useState({ requester: '', language: 'nl' });
  const svg = useMemo(() => qrSvg(s.digitalUrl), [s.digitalUrl]);
  const residual = p.risks.filter((r) => r.residualToInstructions);

  function patch(partial: Partial<LanguageState>, logDetail?: string) {
    p.onChange({ ...s, ...partial }, logDetail);
  }

  function toggleMarket(code: string) {
    const markets = s.markets.includes(code)
      ? s.markets.filter((m) => m !== code)
      : [...s.markets, code];
    patch({ markets }, `Target markets: ${markets.join(', ') || 'none'}`);
  }

  function setCell(rowId: string, lang: string, cell: LangCell) {
    patch({ cells: { ...s.cells, [`${rowId}:${lang}`]: cell } });
  }

  function exportMatrixCsv() {
    const rows: (string | number)[][] = [
      ['Document', 'Language code', 'Language', 'Status', 'Owner', 'Due date', 'Markets requiring it'],
    ];
    for (const row of LANG_DOC_ROWS) {
      for (const lang of langs) {
        const cell = s.cells[`${row.id}:${lang}`];
        rows.push([
          row.label, lang, LANGUAGE_NAMES[lang] ?? lang,
          LANG_STATUS_LABELS[cell?.status ?? 'missing'],
          cell?.owner ?? '', cell?.dueDate ?? '',
          MARKETS.filter((m) => s.markets.includes(m.code) && m.languages.includes(lang))
            .map((m) => m.code).join(' '),
        ]);
      }
    }
    downloadCsv('language-matrix.csv', rows);
    p.onChange(s, 'Language matrix exported (CSV)');
  }

  function exportPaperCsv() {
    downloadCsv('paper-copy-requests.csv', [
      ['Date requested', 'Requester', 'Language', 'Fulfilled', 'Date fulfilled'],
      ...s.paperRequests.map((r) => [
        r.date, r.requester, LANGUAGE_NAMES[r.language] ?? r.language,
        r.fulfilled ? 'yes' : 'no', r.fulfilledDate,
      ]),
    ]);
  }

  function addPaperRequest() {
    if (!paperForm.requester.trim()) return;
    const req: PaperRequest = {
      id: uid('paper'), date: today, requester: paperForm.requester.trim(),
      language: paperForm.language, fulfilled: false, fulfilledDate: '',
    };
    patch({ paperRequests: [...s.paperRequests, req] },
      `Paper-copy request logged (${LANGUAGE_NAMES[req.language] ?? req.language})`);
    setPaperForm({ requester: '', language: paperForm.language });
  }

  const outline = () => instructionsOutlineMarkdown(s, p.risks, p.machineLabel);

  function printNameplate() {
    const np = s.nameplate;
    const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<title>Nameplate / digital instructions</title>
<style>body{font-family:Arial,sans-serif;color:#111;max-width:640px;margin:2rem auto;padding:0 1rem}
.plate{border:3px solid #111;border-radius:10px;padding:1.2rem;display:flex;gap:1.2rem;align-items:center}
.plate svg{width:150px;height:150px}.plate h1{font-size:1.2rem;margin:.2rem 0}
@media print{body{margin:0}}</style></head><body>
<div class="plate"><div>${svg ?? ''}</div><div>
<h1>${np.manufacturer || '[manufacturer]'}</h1>
<p>Model: <strong>${np.model || '[model]'}</strong><br>
Serial: ${np.serial || '[serial]'}<br>Year: ${np.year || '[year]'}<br>
CE</p>
<p>Instructions for use / Gebruiksaanwijzing / Notice d'instructions / Betriebsanleitung:<br>
<strong>${s.digitalUrl || '[instructions URL]'}</strong></p>
</div></div>
<p>Digital instructions must remain accessible online for the expected lifetime
of the machinery and at least 10 years; a free paper copy must be provided on
request at purchase (Article 10(7), Regulation (EU) 2023/1230).</p>
</body></html>`;
    openPrintView(html);
    p.onChange(s, 'Nameplate / QR sheet printed');
  }

  return (
    <div>
      <h2>Languages &amp; instructions pack</h2>
      <p className="muted">
        Destination markets determine the languages for instructions, the EU
        Declaration of Conformity, warnings and UI texts (Article 10(7)–(8)).
        Belgium is the hard case — Dutch in Flanders, French in Wallonia,
        German in the German-speaking Community — so NL/FR/DE is first-class
        here, including a Dutch DoC draft.
      </p>

      <section className="cards">
        <div className="card stat"><span className="stat-num">{s.markets.length}</span><span>Target markets</span></div>
        <div className="card stat"><span className="stat-num">{langs.length}</span><span>Required languages</span></div>
        <div className="card stat"><span className="stat-num">{completion.pct}%</span><span>Reviewed / published</span></div>
        <div className="card stat warn">
          <span className="stat-num">{s.paperRequests.filter((r) => !r.fulfilled).length}</span>
          <span>Open paper-copy requests</span>
        </div>
      </section>

      <section className="card">
        <h3>1. Target markets</h3>
        <div className="option-row">
          {MARKETS.map((m) => (
            <button key={m.code} type="button"
              className={`option-chip${s.markets.includes(m.code) ? ' selected' : ''}`}
              aria-pressed={s.markets.includes(m.code)}
              onClick={() => toggleMarket(m.code)}>
              {m.code} — {m.name} ({m.languages.map((l) => l.toUpperCase()).join('/')})
            </button>
          ))}
        </div>
        {s.markets.includes('BE') && (
          <p className="notice info">
            Belgium: language follows the region of sale — NL in Flanders, FR in
            Wallonia, DE in the German-speaking Community, NL+FR in Brussels.
            Nationwide sale normally means NL+FR+DE. Verify the regional
            requirement for your sales pattern before promising a single language.
          </p>
        )}
        {langs.length > 0 && (
          <p className="muted">
            Required languages: {langs.map((l) => `${LANGUAGE_NAMES[l] ?? l} (${l.toUpperCase()})`).join(' · ')}
          </p>
        )}
      </section>

      <section className="card">
        <h3>2. Language matrix — translation status workflow</h3>
        {langs.length === 0 ? (
          <p className="muted">Select at least one target market to build the matrix.</p>
        ) : (
          <>
            <div className="dist-bar" role="progressbar" aria-valuenow={completion.pct}
              aria-valuemin={0} aria-valuemax={100} aria-label="Language completion">
              <div className="seg seg-covered" style={{ width: `${completion.pct}%` }} />
            </div>
            <p className="muted small">
              {completion.done} of {completion.total} document/language combinations reviewed or published.
              Human review before publishing — raw machine translation is a draft, not a deliverable.
            </p>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Document</th>
                    {langs.map((l) => <th key={l}>{LANGUAGE_NAMES[l] ?? l} ({l.toUpperCase()})</th>)}
                  </tr>
                </thead>
                <tbody>
                  {LANG_DOC_ROWS.map((row) => (
                    <tr key={row.id}>
                      <td><strong>{row.label}</strong></td>
                      {langs.map((lang) => {
                        const cell: LangCell = s.cells[`${row.id}:${lang}`]
                          ?? { status: 'missing', owner: '', dueDate: '' };
                        const overdue = cell.dueDate && cell.dueDate < today
                          && cell.status !== 'published' && cell.status !== 'reviewed';
                        return (
                          <td key={lang} className={overdue ? 'overdue' : ''}>
                            <label className="sr-only" htmlFor={`${row.id}-${lang}-status`}>
                              {row.label} in {LANGUAGE_NAMES[lang] ?? lang} status
                            </label>
                            <select id={`${row.id}-${lang}-status`} value={cell.status}
                              onChange={(e) => setCell(row.id, lang,
                                { ...cell, status: e.target.value as LangDocStatus })}>
                              {STATUSES.map((st) => (
                                <option key={st} value={st}>{LANG_STATUS_LABELS[st]}</option>
                              ))}
                            </select>
                            <input placeholder="Owner" defaultValue={cell.owner}
                              aria-label={`${row.label} ${lang} owner`}
                              onBlur={(e) => {
                                if (e.target.value !== cell.owner) {
                                  setCell(row.id, lang, { ...cell, owner: e.target.value });
                                }
                              }} />
                            <input type="date" value={cell.dueDate}
                              aria-label={`${row.label} ${lang} due date`}
                              onChange={(e) => setCell(row.id, lang,
                                { ...cell, dueDate: e.target.value })} />
                            {overdue && <span className="badge cov-missing">overdue</span>}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="actions-row">
              <button type="button" className="btn" onClick={exportMatrixCsv}>
                Export matrix (CSV)
              </button>
              <button type="button" className="btn" onClick={() => p.onNavigate('declaration')}>
                Generate DoC draft (NL/FR/DE/EN)
              </button>
            </div>
          </>
        )}
      </section>

      <section className="card">
        <h3>3. Instructions builder (Annex III 1.7.4 contents)</h3>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Contents item</th><th>Status</th><th>Note</th></tr></thead>
            <tbody>
              {INSTRUCTIONS_ITEMS.map((item) => {
                const entry = s.instructions[item.id]
                  ?? { status: 'missing' as const, note: '' };
                return (
                  <tr key={item.id}>
                    <td><strong>{item.title}</strong><br />
                      <span className="muted small">{item.hint}</span></td>
                    <td>
                      <select value={entry.status} aria-label={`${item.title} status`}
                        onChange={(e) => patch({
                          instructions: {
                            ...s.instructions,
                            [item.id]: { ...entry, status: e.target.value as typeof entry.status },
                          },
                        })}>
                        <option value="present">Present</option>
                        <option value="missing">Missing</option>
                        <option value="not-applicable">Not applicable</option>
                      </select>
                    </td>
                    <td>
                      <input defaultValue={entry.note} placeholder="Note"
                        aria-label={`${item.title} note`}
                        onBlur={(e) => {
                          if (e.target.value !== entry.note) {
                            patch({ instructions: { ...s.instructions, [item.id]: { ...entry, note: e.target.value } } });
                          }
                        }} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="grid-2">
          <label>
            Declared noise emission
            <input value={s.noiseDb} placeholder="e.g. LpA 76 dB(A), KpA 2 dB (EN ISO 11202)"
              onChange={(e) => patch({ noiseDb: e.target.value })} />
          </label>
          <label>
            Declared vibration values
            <input value={s.vibration} placeholder="e.g. ahv 1.8 m/s² (EN ISO 20643), or not relevant + reason"
              onChange={(e) => patch({ vibration: e.target.value })} />
          </label>
        </div>
        <h4>Residual-risk warnings pulled from the risk register ({residual.length})</h4>
        {residual.length === 0 ? (
          <p className="muted">
            No risk rows flagged “to instructions” yet — flag them in the risk register.
          </p>
        ) : (
          <ul>
            {residual.map((r) => (
              <li key={r.id}>
                <strong>{r.hazardRef} {r.hazard}</strong> ({r.lifePhase}, {r.zone}) —{' '}
                {r.measureInformation || 'information for use still to write'}
              </li>
            ))}
          </ul>
        )}
        <div className="actions-row">
          <button type="button" className="btn primary"
            onClick={() => downloadMarkdown('instructions-outline.md', outline())}>
            Export instructions outline (Markdown)
          </button>
          <button type="button" className="btn"
            onClick={() => downloadWordDoc('instructions-outline.doc',
              markdownToHtml(outline(), 'Instructions outline'))}>
            Download Word (.doc)
          </button>
          <button type="button" className="btn"
            onClick={() => openPrintView(markdownToHtml(outline(), 'Instructions outline'))}>
            Print / save as PDF
          </button>
          <button type="button" className="btn" onClick={() => p.onNavigate('risk')}>
            Open risk register
          </button>
        </div>
      </section>

      <section className="card">
        <h3>4. Digital instructions — QR / nameplate helper</h3>
        <p className="muted">
          Digital instructions must be marked on the machine, printable/downloadable,
          and stay online for the expected lifetime and at least 10 years
          (Article 10(7)). This generates the QR code locally in your browser.
        </p>
        <div className="grid-2">
          <div>
            <label>
              Digital instructions URL
              <input value={s.digitalUrl} placeholder="https://your-company.eu/pm450/instructions"
                onChange={(e) => patch({ digitalUrl: e.target.value })} />
            </label>
            <div className="grid-2">
              <label>Manufacturer
                <input value={s.nameplate.manufacturer}
                  onChange={(e) => patch({ nameplate: { ...s.nameplate, manufacturer: e.target.value } })} />
              </label>
              <label>Model
                <input value={s.nameplate.model}
                  onChange={(e) => patch({ nameplate: { ...s.nameplate, model: e.target.value } })} />
              </label>
              <label>Serial
                <input value={s.nameplate.serial}
                  onChange={(e) => patch({ nameplate: { ...s.nameplate, serial: e.target.value } })} />
              </label>
              <label>Year
                <input value={s.nameplate.year}
                  onChange={(e) => patch({ nameplate: { ...s.nameplate, year: e.target.value } })} />
              </label>
            </div>
          </div>
          <div className="qr-preview">
            {svg ? (
              <>
                {/* QR SVG generated locally from the URL above */}
                <div dangerouslySetInnerHTML={{ __html: svg }} />
                <p className="muted small">{s.digitalUrl}</p>
              </>
            ) : (
              <p className="muted">Enter the instructions URL to generate the QR code.</p>
            )}
          </div>
        </div>
        <div className="actions-row">
          <button type="button" className="btn primary" onClick={printNameplate}
            disabled={!s.digitalUrl.trim()}>
            Print nameplate / QR sheet
          </button>
          {svg && (
            <button type="button" className="btn"
              onClick={() => downloadText('instructions-qr.svg', svg, 'image/svg+xml;charset=utf-8')}>
              Download QR (SVG)
            </button>
          )}
        </div>
      </section>

      <section className="card">
        <h3>5. Paper-copy request log (Article 10(7))</h3>
        <p className="muted">
          A free paper copy must be provided within one month when requested at
          purchase. Log every request and its fulfilment here.
        </p>
        <div className="grid-2">
          <label>
            Requester (customer / order reference)
            <input value={paperForm.requester} placeholder="Customer name or order no."
              onChange={(e) => setPaperForm({ ...paperForm, requester: e.target.value })} />
          </label>
          <label>
            Language
            <select value={paperForm.language}
              onChange={(e) => setPaperForm({ ...paperForm, language: e.target.value })}>
              {(langs.length ? langs : ['nl', 'fr', 'de', 'en']).map((l) => (
                <option key={l} value={l}>{LANGUAGE_NAMES[l] ?? l} ({l.toUpperCase()})</option>
              ))}
            </select>
          </label>
        </div>
        <div className="actions-row">
          <button type="button" className="btn primary" onClick={addPaperRequest}
            disabled={!paperForm.requester.trim()}>
            Log paper-copy request
          </button>
          <button type="button" className="btn" onClick={exportPaperCsv}
            disabled={s.paperRequests.length === 0}>
            Export log (CSV)
          </button>
        </div>
        {s.paperRequests.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Requested</th><th>Requester</th><th>Language</th><th>Fulfilled</th><th></th></tr>
              </thead>
              <tbody>
                {s.paperRequests.map((r) => (
                  <tr key={r.id} className={!r.fulfilled ? 'overdue' : ''}>
                    <td>{r.date}</td>
                    <td>{r.requester}</td>
                    <td>{LANGUAGE_NAMES[r.language] ?? r.language}</td>
                    <td>
                      {r.fulfilled
                        ? <span className="badge cov-covered">fulfilled {r.fulfilledDate}</span>
                        : <span className="badge cov-partial">open</span>}
                    </td>
                    <td>
                      {!r.fulfilled && (
                        <button type="button" className="btn"
                          onClick={() => patch({
                            paperRequests: s.paperRequests.map((x) => x.id === r.id
                              ? { ...x, fulfilled: true, fulfilledDate: today } : x),
                          }, 'Paper-copy request fulfilled')}>
                          Mark fulfilled
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
