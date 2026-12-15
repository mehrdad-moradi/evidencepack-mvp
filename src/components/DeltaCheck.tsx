import { useMemo, useState } from 'react';
import type { CustomGap, DeltaAnswers, DeltaState, View } from '../types';
import {
  DELTA_QUESTIONS, DELTA_STEPS, DEMO_DELTA_ANSWERS,
  deltaResultMarkdown, evaluateDelta,
} from '../services/delta';
import { downloadText } from '../services/csv';
import { downloadMarkdown, markdownToHtml, openPrintView } from '../services/exportPack';
import { CONTACT_EMAIL } from './Landing';
import Icon from './icons';

interface Props {
  delta: DeltaState;
  onChange: (delta: DeltaState, logDetail?: string) => void;
  onImportGaps: (gaps: CustomGap[]) => void;
  onNavigate: (view: View) => void;
}

export default function DeltaCheck(p: Props) {
  const answers = p.delta.answers;
  const answeredCount = DELTA_QUESTIONS.filter((q) => answers[q.id]).length;
  const complete = answeredCount === DELTA_QUESTIONS.length;
  const [step, setStep] = useState(0);
  const [showResult, setShowResult] = useState(complete && Boolean(p.delta.completedAt));
  const result = useMemo(() => evaluateDelta(answers), [answers]);

  function answer(id: string, value: string) {
    p.onChange({ ...p.delta, answers: { ...answers, [id]: value } });
  }

  function finish() {
    const r = evaluateDelta(answers);
    p.onChange(
      { ...p.delta, completedAt: new Date().toISOString() },
      `Delta check completed: readiness ${r.readiness}%, ${r.deltas.length} delta item(s), Annex I ${r.part}`,
    );
    setShowResult(true);
  }

  function loadExample() {
    p.onChange({ answers: DEMO_DELTA_ANSWERS, completedAt: '', importedDeltaIds: p.delta.importedDeltaIds });
    setStep(0);
    setShowResult(false);
  }

  function importGaps() {
    const fresh = result.deltas.filter((d) => !p.delta.importedDeltaIds.includes(d.id));
    p.onImportGaps(fresh.map((d) => ({
      id: `gap-delta-${d.id}`,
      title: d.title,
      detail: d.detail,
      severity: d.severity,
      source: 'Delta check',
    })));
    p.onChange({
      ...p.delta,
      importedDeltaIds: [...p.delta.importedDeltaIds, ...fresh.map((d) => d.id)],
    }, `Imported ${fresh.length} delta item(s) into gap dashboard`);
  }

  const stepQuestions = DELTA_QUESTIONS.filter((q) => q.step === step);
  const stepAnswered = stepQuestions.every((q) => answers[q.id]);
  const progress = Math.round((answeredCount / DELTA_QUESTIONS.length) * 100);
  const mailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Evidence audit sprint — after delta check')}&body=${encodeURIComponent(
    `We ran the free delta check. Readiness: ${result.readiness}%. Annex I: ${result.part}. Open deltas: ${result.deltas.length}.\n\nPlease contact us about an evidence audit sprint.`,
  )}`;

  return (
    <div>
      <h2>Free delta check — Directive → Regulation</h2>
      <p className="muted">
        Answer {DELTA_QUESTIONS.length} questions to see your conformity route
        (Annex I part, Article 25 module), which other legislation to screen,
        and exactly what changes for you when Regulation (EU) 2023/1230 applies
        on <strong>20 January 2027</strong>. Runs entirely in your browser.
      </p>
      <p className="notice info">
        Guidance only — not legal advice. Verify the route against the official
        regulation text or with a qualified compliance professional.
      </p>

      {!showResult && (
        <section className="card">
          <div className="actions-row" style={{ justifyContent: 'space-between' }}>
            <strong>Step {step + 1} of {DELTA_STEPS.length}: {DELTA_STEPS[step]}</strong>
            <button type="button" className="btn" onClick={loadExample}>
              Load example answers
            </button>
          </div>
          <div className="dist-bar" role="progressbar" aria-valuenow={progress}
            aria-valuemin={0} aria-valuemax={100} aria-label="Delta check progress">
            <div className="seg seg-covered" style={{ width: `${progress}%` }} />
          </div>
          <p className="muted small">{answeredCount} of {DELTA_QUESTIONS.length} answered</p>

          {stepQuestions.map((q) => (
            <fieldset key={q.id} className="delta-question">
              <legend>{q.label}</legend>
              {q.help && <p className="muted small">{q.help}</p>}
              <div className="option-row">
                {q.options.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    className={`option-chip${answers[q.id] === o.value ? ' selected' : ''}`}
                    aria-pressed={answers[q.id] === o.value}
                    onClick={() => answer(q.id, o.value)}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}

          <div className="actions-row">
            <button type="button" className="btn" disabled={step === 0}
              onClick={() => setStep(step - 1)}>Back</button>
            {step < DELTA_STEPS.length - 1 ? (
              <button type="button" className="btn primary" disabled={!stepAnswered}
                onClick={() => setStep(step + 1)}>
                Next <Icon name="arrow" size={15} />
              </button>
            ) : (
              <button type="button" className="btn primary" disabled={!complete} onClick={finish}>
                See my delta result <Icon name="arrow" size={15} />
              </button>
            )}
            {!stepAnswered && <span className="muted small">Answer every question on this step to continue.</span>}
          </div>
        </section>
      )}

      {showResult && (
        <div>
          <section className="cards">
            <div className="card stat">
              <span className="stat-num">{result.readiness}%</span><span>Readiness (indicative)</span>
            </div>
            <div className="card stat"><span className="stat-num">{result.part}</span><span>Annex I</span></div>
            <div className="card stat warn">
              <span className="stat-num">{result.deltas.length}</span><span>Delta items</span>
            </div>
            <div className="card stat">
              <span className="stat-num">
                {result.legislation.filter((l) => l.status === 'applicable').length}
              </span><span>Legislation applicable</span>
            </div>
          </section>

          <section className="card">
            <h3>Your route</h3>
            <p>{result.route}</p>
            <p><strong>Conformity assessment:</strong> {result.module}</p>
          </section>

          <section className="card">
            <h3>Other legislation screening</h3>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Legislation</th><th>Status</th><th>Why</th></tr></thead>
                <tbody>
                  {result.legislation.map((l) => (
                    <tr key={l.name}>
                      <td><strong>{l.name}</strong></td>
                      <td>
                        <span className={`badge ${l.status === 'applicable' ? 'cov-partial' : l.status === 'possibly' ? 'status-pending' : 'cov-covered'}`}>
                          {l.status}
                        </span>
                      </td>
                      <td>{l.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <h3>What changes for you — delta list</h3>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Delta</th><th>Severity</th><th>What to do</th><th>In gaps?</th></tr></thead>
                <tbody>
                  {result.deltas.map((d) => (
                    <tr key={d.id}>
                      <td><strong>{d.title}</strong></td>
                      <td>
                        <span className={`badge ${d.severity === 'high' ? 'cov-missing' : d.severity === 'medium' ? 'cov-partial' : 'cov-covered'}`}>
                          {d.severity}
                        </span>
                      </td>
                      <td>{d.detail}</td>
                      <td>{p.delta.importedDeltaIds.includes(d.id) ? 'Added' : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="actions-row">
              <button type="button" className="btn primary" onClick={importGaps}
                disabled={result.deltas.every((d) => p.delta.importedDeltaIds.includes(d.id))}>
                Add deltas to project gaps
              </button>
              <button type="button" className="btn" onClick={() => p.onNavigate('gaps')}>
                Open gap dashboard
              </button>
              <button type="button" className="btn"
                onClick={() => downloadMarkdown('delta-check-result.md', deltaResultMarkdown(answers, result))}>
                Download result (Markdown)
              </button>
              <button type="button" className="btn"
                onClick={() => openPrintView(markdownToHtml(deltaResultMarkdown(answers, result), 'Delta check result'))}>
                Print / save as PDF
              </button>
              <button type="button" className="btn"
                onClick={() => downloadText('delta-check-answers.json', JSON.stringify(answers, null, 2), 'application/json')}>
                Download answers (JSON)
              </button>
            </div>
          </section>

          <section className="card">
            <h3>Close these gaps with an evidence audit sprint</h3>
            <p className="muted">
              Fixed price, two to four weeks, one product line: we inventory your
              documents against Annex IV, build the traceability and risk
              registers, and hand you the prioritised fix list before
              20 January 2027.
            </p>
            <div className="actions-row">
              <a className="btn primary" href={mailto}>Book an evidence audit sprint</a>
              <button type="button" className="btn" onClick={() => { setShowResult(false); setStep(0); }}>
                Change my answers
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
