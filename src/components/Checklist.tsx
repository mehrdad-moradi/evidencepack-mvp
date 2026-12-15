import type { ChecklistResult } from '../types';

export default function Checklist({ checklist, score }: { checklist: ChecklistResult[]; score: number }) {
  return (
    <div>
      <h2>Technical-file checklist &amp; gap analysis</h2>
      <p className="muted">
        Simplified checklist inspired by Annex IV of the Machinery Regulation (EU) 2023/1230
        (applies 20 January 2027). Completeness score: <strong>{score}%</strong>.
        This is a working aid, not a legal interpretation.
      </p>
      {checklist.map((c) => (
        <article key={c.definition.id} className="card">
          <div className="row-between">
            <h3>{c.definition.title}</h3>
            <span className={`badge cov-${c.status}`}>{c.status}</span>
          </div>
          <p className="muted">{c.definition.reference} — {c.definition.description}</p>
          <p>{c.explanation}</p>
          {c.status !== 'covered' && (
            <p className="next-action"><strong>Suggested next action:</strong> {c.definition.nextAction}</p>
          )}
        </article>
      ))}
    </div>
  );
}
