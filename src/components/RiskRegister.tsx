import type { ExtractedItem, PerformanceLevel, RiskRow } from '../types';
import { uid } from '../types';
import { plCheck, riskBand, riskScore } from '../services/analysis';
import { downloadCsv } from '../services/csv';

interface Props {
  risks: RiskRow[];
  hazards: ExtractedItem[];
  onChange: (risks: RiskRow[], logDetail?: string) => void;
}

const LIFE_PHASES = ['Transport', 'Assembly/installation', 'Commissioning', 'Operation', 'Setup/changeover', 'Cleaning', 'Maintenance', 'Fault-finding', 'Decommissioning'];
const PLS: PerformanceLevel[] = ['', 'a', 'b', 'c', 'd', 'e'];

function blankRow(): RiskRow {
  return {
    id: uid('risk'), hazardRef: '', hazard: '', lifePhase: 'Operation', zone: '',
    situation: '', severityBefore: 3, probabilityBefore: 3, measureDesign: '',
    measureSafeguarding: '', measureInformation: '', severityAfter: 3,
    probabilityAfter: 1, residualToInstructions: false, safetyFunction: '',
    requiredPL: '', achievedPL: '', sistemaReport: '',
  };
}

export function riskCsvRows(risks: RiskRow[]): (string | number | boolean)[][] {
  return [
    ['Hazard ref', 'Hazard', 'Life phase', 'Zone', 'Hazardous situation/event',
      'Severity before', 'Probability before', 'Risk before', 'Band before',
      'Measure 1 inherent design', 'Measure 2 safeguarding', 'Measure 3 information for use',
      'Severity after', 'Probability after', 'Residual risk', 'Residual band',
      'Residual to instructions', 'Safety function', 'PLr', 'PL achieved', 'PL check', 'SISTEMA report'],
    ...risks.map((r) => {
      const before = riskScore(r.severityBefore, r.probabilityBefore);
      const after = riskScore(r.severityAfter, r.probabilityAfter);
      return [r.hazardRef, r.hazard, r.lifePhase, r.zone, r.situation,
        r.severityBefore, r.probabilityBefore, before, riskBand(before),
        r.measureDesign, r.measureSafeguarding, r.measureInformation,
        r.severityAfter, r.probabilityAfter, after, riskBand(after),
        r.residualToInstructions ? 'yes' : 'no', r.safetyFunction,
        r.requiredPL, r.achievedPL, plCheck(r.requiredPL, r.achievedPL), r.sistemaReport];
    }),
  ];
}

export default function RiskRegister({ risks, hazards, onChange }: Props) {
  const update = (id: string, patch: Partial<RiskRow>) =>
    onChange(risks.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const seedFromHazards = () => {
    const existing = new Set(risks.map((r) => r.hazardRef));
    const fresh = hazards
      .filter((h) => !existing.has(h.refId))
      .map((h) => ({ ...blankRow(), hazardRef: h.refId, hazard: h.title, situation: h.detail }));
    if (fresh.length) onChange([...risks, ...fresh], `Seeded ${fresh.length} risk row(s) from extracted hazards`);
  };

  const numSelect = (value: number, onPick: (n: number) => void, label: string) => (
    <select aria-label={label} value={value} onChange={(e) => onPick(Number(e.target.value))}>
      {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
    </select>
  );

  const residual = risks.filter((r) => r.residualToInstructions);

  return (
    <div>
      <h2>ISO 12100 risk register</h2>
      <p className="muted">
        Hazard identification across life phases, risk estimation before/after
        (severity 1–4 × probability 1–4), three-step risk reduction
        (inherently safe design → safeguarding → information for use), residual
        risk carried into the instructions, and safety-function PLr vs achieved
        PL (EN ISO 13849-1, e.g. from a SISTEMA report). This register is the
        core of Annex IV(b) documentation.
      </p>
      <div className="actions-row">
        <button className="btn" onClick={() => onChange([...risks, blankRow()], 'Added risk row')}>Add risk row</button>
        <button className="btn" onClick={seedFromHazards} disabled={hazards.length === 0}>
          Seed from extracted hazards ({hazards.length})
        </button>
        <button className="btn" onClick={() => downloadCsv('risk-register.csv', riskCsvRows(risks))} disabled={risks.length === 0}>
          Export CSV (Excel)
        </button>
      </div>

      {risks.length === 0 && (
        <div className="empty-state">
          <h3>No risk rows yet</h3>
          <p>Seed rows from extracted hazards, add one manually, or load the demo
            dataset for a worked ISO 12100 register.</p>
        </div>
      )}

      {risks.map((r) => {
        const before = riskScore(r.severityBefore, r.probabilityBefore);
        const after = riskScore(r.severityAfter, r.probabilityAfter);
        const check = plCheck(r.requiredPL, r.achievedPL);
        return (
          <article key={r.id} className="card">
            <div className="row-between">
              <h3>{r.hazardRef || 'New hazard'} — {r.hazard || '(describe hazard)'}</h3>
              <div>
                <span className={`badge risk-${riskBand(before).replace(' ', '-')}`}>before {before} {riskBand(before)}</span>{' '}
                <span className={`badge risk-${riskBand(after).replace(' ', '-')}`}>residual {after} {riskBand(after)}</span>{' '}
                {r.safetyFunction && (
                  <span className={`badge cov-${check === 'pass' ? 'covered' : check === 'fail' ? 'missing' : 'partial'}`}>
                    PL {check}
                  </span>
                )}
              </div>
            </div>
            <div className="grid-2">
              <label>Hazard ref<input defaultValue={r.hazardRef} onBlur={(e) => update(r.id, { hazardRef: e.target.value })} /></label>
              <label>Hazard<input defaultValue={r.hazard} onBlur={(e) => update(r.id, { hazard: e.target.value })} /></label>
              <label>
                Life phase
                <select value={r.lifePhase} onChange={(e) => update(r.id, { lifePhase: e.target.value })}>
                  {LIFE_PHASES.map((ph) => <option key={ph} value={ph}>{ph}</option>)}
                  {!LIFE_PHASES.includes(r.lifePhase) && r.lifePhase && <option value={r.lifePhase}>{r.lifePhase}</option>}
                </select>
              </label>
              <label>Zone<input defaultValue={r.zone} onBlur={(e) => update(r.id, { zone: e.target.value })} /></label>
            </div>
            <label>Hazardous situation / event
              <textarea rows={2} defaultValue={r.situation} onBlur={(e) => update(r.id, { situation: e.target.value })} />
            </label>
            <div className="grid-2">
              <div>
                <strong>Risk before</strong>
                <div className="inline-fields">
                  <label>Severity {numSelect(r.severityBefore, (n) => update(r.id, { severityBefore: n }), 'Severity before')}</label>
                  <label>Probability {numSelect(r.probabilityBefore, (n) => update(r.id, { probabilityBefore: n }), 'Probability before')}</label>
                </div>
              </div>
              <div>
                <strong>Residual risk after measures</strong>
                <div className="inline-fields">
                  <label>Severity {numSelect(r.severityAfter, (n) => update(r.id, { severityAfter: n }), 'Severity after')}</label>
                  <label>Probability {numSelect(r.probabilityAfter, (n) => update(r.id, { probabilityAfter: n }), 'Probability after')}</label>
                </div>
              </div>
            </div>
            <label>Step 1 — Inherently safe design measures
              <textarea rows={2} defaultValue={r.measureDesign} onBlur={(e) => update(r.id, { measureDesign: e.target.value })} />
            </label>
            <label>Step 2 — Safeguarding / complementary protective measures
              <textarea rows={2} defaultValue={r.measureSafeguarding} onBlur={(e) => update(r.id, { measureSafeguarding: e.target.value })} />
            </label>
            <label>Step 3 — Information for use
              <textarea rows={2} defaultValue={r.measureInformation} onBlur={(e) => update(r.id, { measureInformation: e.target.value })} />
            </label>
            <label className="checkline">
              <input type="checkbox" checked={r.residualToInstructions}
                onChange={(e) => update(r.id, { residualToInstructions: e.target.checked })} />
              Residual risk must be stated in the instructions for use
            </label>
            <div className="grid-2">
              <label>Safety function<input defaultValue={r.safetyFunction} placeholder="e.g. Guard interlock" onBlur={(e) => update(r.id, { safetyFunction: e.target.value })} /></label>
              <label>SISTEMA / verification report<input defaultValue={r.sistemaReport} placeholder="Report reference" onBlur={(e) => update(r.id, { sistemaReport: e.target.value })} /></label>
              <label>
                Required PLr
                <select value={r.requiredPL} onChange={(e) => update(r.id, { requiredPL: e.target.value as PerformanceLevel })}>
                  {PLS.map((pl) => <option key={pl} value={pl}>{pl ? `PL ${pl}` : '—'}</option>)}
                </select>
              </label>
              <label>
                Achieved PL (from SISTEMA)
                <select value={r.achievedPL} onChange={(e) => update(r.id, { achievedPL: e.target.value as PerformanceLevel })}>
                  {PLS.map((pl) => <option key={pl} value={pl}>{pl ? `PL ${pl}` : '—'}</option>)}
                </select>
              </label>
            </div>
            {check === 'fail' && <p className="notice">Achieved PL is below required PLr — redesign or re-verify this safety function.</p>}
            {check === 'unknown' && r.safetyFunction && <p className="muted">Record PLr and achieved PL to check this safety function.</p>}
            <button className="btn small danger" onClick={() => onChange(risks.filter((x) => x.id !== r.id), `Deleted risk row ${r.hazardRef || r.hazard}`)}>
              Delete row
            </button>
          </article>
        );
      })}

      {residual.length > 0 && (
        <section className="card">
          <h3>Residual risks for the instructions for use ({residual.length})</h3>
          <ul className="checklist">
            {residual.map((r) => (
              <li key={r.id}>{r.hazardRef} {r.hazard} — residual {riskBand(riskScore(r.severityAfter, r.probabilityAfter))} ({r.zone || 'zone n/a'})</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
