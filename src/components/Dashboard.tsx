import type {
  ActivityEntry, ChecklistResult, ExtractedItem, RiskRow, SourceDocument, View,
} from '../types';
import { coverageFor, riskBand, riskScore } from '../services/analysis';
import Icon, { ScoreRing } from './icons';

interface Props {
  documents: SourceDocument[];
  items: ExtractedItem[];
  checklist: ChecklistResult[];
  score: number;
  geminiConfigured: boolean;
  onNavigate: (view: View) => void;
  onLoadDemo: () => void;
  links: Record<string, string[]>;
  suspectLinks: string[];
  risks: RiskRow[];
  activity: ActivityEntry[];
}

function pct(n: number, total: number): number {
  return total === 0 ? 0 : Math.round((n / total) * 100);
}

export default function Dashboard({
  documents, items, checklist, score, geminiConfigured, onNavigate, onLoadDemo,
  links, suspectLinks, risks, activity,
}: Props) {
  const active = items.filter((i) => i.status !== 'rejected');
  const requirements = active.filter((i) => i.kind === 'requirement');
  const evidence = active.filter((i) => i.kind === 'evidence');
  const hazards = active.filter((i) => i.kind === 'hazard');
  const pending = items.filter((i) => i.status === 'pending').length;

  const checkCovered = checklist.filter((c) => c.status === 'covered').length;
  const checkPartial = checklist.filter((c) => c.status === 'partial').length;
  const checkMissing = checklist.filter((c) => c.status === 'missing').length;
  const gaps = checkPartial + checkMissing;

  const trace = { covered: 0, partial: 0, missing: 0 };
  for (const r of requirements) trace[coverageFor(r, links, items)] += 1;

  const highResidual = risks.filter(
    (r) => riskScore(r.severityAfter, r.probabilityAfter) >= 8,
  ).length;

  const topGaps = checklist.filter((c) => c.status !== 'covered').slice(0, 5);
  const recent = [...activity].reverse().slice(0, 6);
  const empty = documents.length === 0 && items.length === 0;

  return (
    <div>
      <section className="hero">
        <h1>Technical file overview</h1>
        <p className="tagline">
          Turn scattered requirements, risk assessments and test reports into an
          audit-ready technical file — traceability, gap analysis against the
          Machinery Regulation (EU) 2023/1230, and human sign-off before export.
        </p>
        <div className="hero-actions">
          {empty && (
            <button type="button" className="btn primary" onClick={onLoadDemo}>
              <Icon name="extraction" size={16} /> Load demo dataset
            </button>
          )}
          <button type="button" className="btn" onClick={() => onNavigate('documents')}>
            <Icon name="documents" size={16} /> Add documents
          </button>
          <button type="button" className="btn ghost" onClick={() => onNavigate('gaps')}>
            Review gaps <Icon name="arrow" size={15} />
          </button>
          <span className={`mode-badge ${geminiConfigured ? 'gemini' : 'demo'}`}>
            {geminiConfigured ? 'Gemini extraction enabled' : 'Demo mode (local extraction, no API key)'}
          </span>
        </div>
      </section>

      <section className="cards" aria-label="Key figures">
        <div className="card score-card">
          <ScoreRing score={score} size={104} stroke={10} />
          <div>
            <h3>Completeness score</h3>
            <p className="muted" style={{ margin: 0 }}>
              Annex IV checklist coverage (60%) + requirement traceability (40%).
              {gaps > 0
                ? ` ${gaps} checklist gap${gaps === 1 ? '' : 's'} still open.`
                : ' No checklist gaps detected — review before declaring conformity.'}
            </p>
          </div>
        </div>
        <button type="button" className="card stat" onClick={() => onNavigate('documents')}>
          <span className="stat-label">Documents</span>
          <span className="stat-num">{documents.length}</span>
          <span className="stat-hint">PDF, DOCX, text, CSV…</span>
        </button>
        <button type="button" className="card stat" onClick={() => onNavigate('extraction')}>
          <span className="stat-label">Requirements</span>
          <span className="stat-num">{requirements.length}</span>
          <span className="stat-hint">{hazards.length} hazards · {evidence.length} evidence items</span>
        </button>
        <button type="button" className={`card stat${gaps > 0 ? ' warn' : ' good'}`} onClick={() => onNavigate('gaps')}>
          <span className="stat-label">Checklist gaps</span>
          <span className="stat-num">{gaps}</span>
          <span className="stat-hint">of {checklist.length} Annex IV points</span>
        </button>
        <button type="button" className={`card stat${pending > 0 ? ' warn' : ''}`} onClick={() => onNavigate('extraction')}>
          <span className="stat-label">Awaiting review</span>
          <span className="stat-num">{pending}</span>
          <span className="stat-hint">extracted items to approve</span>
        </button>
        <button type="button" className={`card stat${highResidual > 0 ? ' bad' : ''}`} onClick={() => onNavigate('risk')}>
          <span className="stat-label">High residual risks</span>
          <span className="stat-num">{highResidual}</span>
          <span className="stat-hint">{risks.length} risk rows in register</span>
        </button>
      </section>

      <div className="grid-2">
        <section className="card" aria-label="Annex IV coverage">
          <div className="row-between">
            <h3>Annex IV coverage</h3>
            <button type="button" className="btn small ghost" onClick={() => onNavigate('checklist')}>
              Open checklist <Icon name="arrow" size={14} />
            </button>
          </div>
          <div className="dist-bar" role="img"
            aria-label={`${checkCovered} satisfied, ${checkPartial} partial, ${checkMissing} missing of ${checklist.length} points`}>
            <div className="seg seg-covered" style={{ width: `${pct(checkCovered, checklist.length)}%` }} />
            <div className="seg seg-partial" style={{ width: `${pct(checkPartial, checklist.length)}%` }} />
            <div className="seg seg-missing" style={{ width: `${pct(checkMissing, checklist.length)}%` }} />
          </div>
          <div className="legend">
            <span><span className="dot dot-covered" />Satisfied {checkCovered}</span>
            <span><span className="dot dot-partial" />Partial {checkPartial}</span>
            <span><span className="dot dot-missing" />Missing {checkMissing}</span>
          </div>

          <h3 style={{ marginTop: '1.4rem' }}>Requirement traceability</h3>
          {requirements.length === 0 ? (
            <p className="muted">No requirements yet — add documents and run extraction.</p>
          ) : (
            <>
              <div className="dist-bar" role="img"
                aria-label={`${trace.covered} covered, ${trace.partial} partial, ${trace.missing} missing of ${requirements.length} requirements`}>
                <div className="seg seg-covered" style={{ width: `${pct(trace.covered, requirements.length)}%` }} />
                <div className="seg seg-partial" style={{ width: `${pct(trace.partial, requirements.length)}%` }} />
                <div className="seg seg-missing" style={{ width: `${pct(trace.missing, requirements.length)}%` }} />
              </div>
              <div className="legend">
                <span><span className="dot dot-covered" />Covered {trace.covered}</span>
                <span><span className="dot dot-partial" />Partial {trace.partial}</span>
                <span><span className="dot dot-missing" />Missing {trace.missing}</span>
                {suspectLinks.length > 0 && (
                  <span><span className="dot dot-partial" />{suspectLinks.length} suspect link{suspectLinks.length === 1 ? '' : 's'}</span>
                )}
              </div>
            </>
          )}
          {risks.length > 0 && (
            <p className="muted small" style={{ marginTop: '1rem' }}>
              Residual risk bands:{' '}
              {(['low', 'medium', 'high', 'very high'] as const)
                .map((band) => `${band} ${risks.filter((r) => riskBand(riskScore(r.severityAfter, r.probabilityAfter)) === band).length}`)
                .join(' · ')}
            </p>
          )}
        </section>

        <section className="card" aria-label="Top gaps">
          <div className="row-between">
            <h3>Top gaps to close</h3>
            <button type="button" className="btn small ghost" onClick={() => onNavigate('gaps')}>
              Gap dashboard <Icon name="arrow" size={14} />
            </button>
          </div>
          {topGaps.length === 0 ? (
            <p className="muted">
              No open Annex IV gaps. Assign owners/dates in the gap dashboard and
              export the signed evidence pack when ready.
            </p>
          ) : (
            <ul className="mini-list">
              {topGaps.map((c) => (
                <li key={c.definition.id}>
                  <span className={`badge cov-${c.status}`}>{c.status}</span>
                  <span className="grow">
                    <strong>{c.definition.title}</strong>
                    <br />
                    <span className="muted small">{c.definition.reference} — {c.definition.nextAction}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="grid-2" style={{ marginTop: '0.95rem' }}>
        <section className="card" aria-label="Recent activity">
          <div className="row-between">
            <h3>Recent activity</h3>
            <button type="button" className="btn small ghost" onClick={() => onNavigate('activity')}>
              Full log <Icon name="arrow" size={14} />
            </button>
          </div>
          {recent.length === 0 ? (
            <p className="muted">
              Nothing recorded yet. Actions are written to a hash-chained log so
              the review trail is tamper-evident.
            </p>
          ) : (
            <ul className="mini-list">
              {recent.map((a) => (
                <li key={a.id}>
                  <span className="grow">
                    <strong>{a.action}</strong>{' '}
                    <span className="muted">{a.detail}</span>
                  </span>
                  <span className="activity-time">
                    {new Date(a.timestamp).toLocaleString(undefined, {
                      day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card" aria-label="Examples and use cases">
          <h3>Try the examples</h3>
          <p className="muted">
            The repository ships ready-to-upload sample packs in{' '}
            <code>examples/</code> — a packaging machine (<code>examples/packmaster/</code>)
            and a conveyor retrofit (<code>examples/conveyor-retrofit/</code>) — plus
            six worked scenarios in <code>docs/use-cases.md</code>: OEM readiness for
            20 January 2027, Tier-2 customer evidence, partly completed machinery,
            substantial modification, connected-machine cybersecurity, and the
            audit-sprint workflow.
          </p>
          <div className="actions-row" style={{ marginBottom: 0 }}>
            <button type="button" className="btn" onClick={onLoadDemo}>
              <Icon name="extraction" size={16} /> Load demo dataset
            </button>
            <button type="button" className="btn ghost" onClick={() => onNavigate('documents')}>
              Upload example files <Icon name="arrow" size={15} />
            </button>
          </div>
        </section>
      </div>

      <section className="card" style={{ marginTop: '0.95rem' }}>
        <h3>How it works</h3>
        <ol className="steps">
          <li><strong>Intake</strong> — upload or paste requirements, test reports, manuals and risk assessments.</li>
          <li><strong>Extraction</strong> — AI extracts requirements, hazards and evidence, each grounded in a quoted citation.</li>
          <li><strong>Review</strong> — you approve or reject every extracted item. Nothing is exported unreviewed.</li>
          <li><strong>Traceability &amp; gaps</strong> — requirements are linked to evidence (suspect links flagged on edit); the full Annex IV checklist, ISO 12100 risk register, standards register and gap dashboard show what is missing, with owners and due dates.</li>
          <li><strong>Export</strong> — sign off and download the evidence pack (Markdown, Word, print/PDF) plus Excel/CSV registers and an Annex V DoC draft. Work auto-saves in your browser; export the project file to archive it.</li>
        </ol>
        <p className="muted">
          The Machinery Regulation (EU) 2023/1230 applies from 20 January 2027. EvidencePack is a
          working aid, not legal advice; outputs need qualified human review.
        </p>
      </section>
    </div>
  );
}
