import type { ExtractedItem, View } from '../types';
import Icon from './icons';
import { coverageFor } from '../services/analysis';
import { downloadCsv } from '../services/csv';

interface Props {
  items: ExtractedItem[];
  links: Record<string, string[]>;
  suspectLinks: string[];
  onToggleLink: (requirementId: string, evidenceId: string) => void;
  onConfirmSuspect: (requirementId: string, evidenceId: string) => void;
  onNavigate?: (view: View) => void;
}

export function traceabilityCsvRows(items: ExtractedItem[], links: Record<string, string[]>, suspectLinks: string[] = []) {
  const requirements = items.filter((i) => i.kind === 'requirement' && i.status !== 'rejected');
  const evidence = items.filter((i) => i.kind === 'evidence' && i.status !== 'rejected');
  return [
    ['Requirement ref', 'Requirement title', 'Coverage', 'Linked evidence refs', 'Suspect links'],
    ...requirements.map((r) => {
      const linked = evidence.filter((e) => (links[r.id] ?? []).includes(e.id));
      const suspect = linked.filter((e) => suspectLinks.includes(`${r.id}:${e.id}`));
      return [r.refId, r.title, coverageFor(r, links, items),
        linked.map((e) => e.refId).join('; '), suspect.map((e) => e.refId).join('; ')];
    }),
  ];
}

export default function Traceability({ items, links, suspectLinks, onToggleLink, onConfirmSuspect, onNavigate }: Props) {
  const requirements = items.filter((i) => i.kind === 'requirement' && i.status !== 'rejected');
  const evidence = items.filter((i) => i.kind === 'evidence' && i.status !== 'rejected');

  if (requirements.length === 0) {
    return (
      <div>
        <h2>Traceability matrix</h2>
        <div className="empty-state">
          <div className="empty-icon"><Icon name="traceability" size={26} /></div>
          <h3>No requirements yet</h3>
          <p>Run extraction on your documents first — requirements and evidence
            will be linked here automatically, then adjusted by you.</p>
          {onNavigate && (
            <button className="btn primary" onClick={() => onNavigate('documents')}>
              Go to documents
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2>Traceability matrix</h2>
      <p className="muted">
        Links are auto-suggested when evidence cites a requirement ID or shares key terms.
        Adjust them manually with the checkboxes — a requirement is “covered” when linked
        evidence reports a pass, “partial” when evidence exists without a clear pass, and
        “missing” when nothing is linked.
      </p>
      <div className="actions-row">
        <button className="btn" onClick={() => downloadCsv('traceability-matrix.csv', traceabilityCsvRows(items, links, suspectLinks))}>
          Export CSV (Excel)
        </button>
        {suspectLinks.length > 0 && (
          <span className="badge cov-partial">{suspectLinks.length} suspect link{suspectLinks.length === 1 ? '' : 's'} to re-confirm</span>
        )}
      </div>
      <section className="card table-wrap">
        <table className="table">
          <thead>
            <tr><th>Requirement</th><th>Status</th><th>Linked evidence</th><th>Edit links</th></tr>
          </thead>
          <tbody>
            {requirements.map((req) => {
              const status = coverageFor(req, links, items);
              const linked = evidence.filter((e) => (links[req.id] ?? []).includes(e.id));
              return (
                <tr key={req.id}>
                  <td><strong>{req.refId}</strong><br /><span className="muted">{req.title}</span></td>
                  <td><span className={`badge cov-${status}`}>{status}</span></td>
                  <td>
                    {linked.length ? linked.map((e) => (
                      <span key={e.id}>
                        {e.refId}
                        {suspectLinks.includes(`${req.id}:${e.id}`) && (
                          <>
                            {' '}<span className="badge cov-partial">suspect</span>{' '}
                            <button className="btn small" onClick={() => onConfirmSuspect(req.id, e.id)}>Re-confirm</button>
                          </>
                        )}{' '}
                      </span>
                    )) : '—'}
                  </td>
                  <td>
                    <details>
                      <summary>Edit</summary>
                      {evidence.length === 0 && <p className="muted">No evidence items.</p>}
                      {evidence.map((ev) => (
                        <label key={ev.id} className="checkline">
                          <input
                            type="checkbox"
                            checked={(links[req.id] ?? []).includes(ev.id)}
                            onChange={() => onToggleLink(req.id, ev.id)}
                          />
                          {ev.refId} — {ev.title.slice(0, 60)}
                        </label>
                      ))}
                    </details>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
