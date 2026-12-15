import type { ChecklistResult, ExtractedItem, SourceDocument, View } from '../types';

interface Props {
  documents: SourceDocument[];
  items: ExtractedItem[];
  checklist: ChecklistResult[];
  score: number;
  geminiConfigured: boolean;
  onNavigate: (view: View) => void;
  onLoadDemo: () => void;
}

export default function Dashboard({
  documents, items, checklist, score, geminiConfigured, onNavigate, onLoadDemo,
}: Props) {
  const active = items.filter((i) => i.status !== 'rejected');
  const gaps = checklist.filter((c) => c.status !== 'covered').length;
  const pending = items.filter((i) => i.status === 'pending').length;

  return (
    <div>
      <section className="hero">
        <h1>EvidencePack</h1>
        <p className="tagline">
          Turn scattered requirements, risk assessments and test reports into an
          audit-ready technical file — with traceability, gap analysis against the
          Machinery Regulation (EU) 2023/1230, and human sign-off before export.
        </p>
        <div className="hero-actions">
          {documents.length === 0 && (
            <button className="btn primary" onClick={onLoadDemo}>Load demo dataset</button>
          )}
          <button className="btn" onClick={() => onNavigate('documents')}>Add documents</button>
          <span className={`mode-badge ${geminiConfigured ? 'gemini' : 'demo'}`}>
            {geminiConfigured ? 'Gemini extraction enabled' : 'Demo mode (local extraction, no API key)'}
          </span>
        </div>
      </section>

      <section className="cards">
        <div className="card score-card">
          <div className="score-ring" style={{ ['--score' as string]: score }}>
            <span>{score}%</span>
          </div>
          <div>
            <h3>Completeness score</h3>
            <p>Checklist coverage (60%) + requirement traceability (40%).</p>
          </div>
        </div>
        <div className="card stat"><span className="stat-num">{documents.length}</span><span>Documents</span></div>
        <div className="card stat"><span className="stat-num">{active.filter((i) => i.kind === 'requirement').length}</span><span>Requirements</span></div>
        <div className="card stat"><span className="stat-num">{active.filter((i) => i.kind === 'evidence').length}</span><span>Evidence items</span></div>
        <div className="card stat warn"><span className="stat-num">{gaps}</span><span>Checklist gaps</span></div>
        <div className="card stat"><span className="stat-num">{pending}</span><span>Awaiting review</span></div>
      </section>

      <section className="card">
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
