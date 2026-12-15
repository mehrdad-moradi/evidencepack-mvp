import type {
  ChecklistOverride, ChecklistResult, CyberEntry, EhsrEntry, SoftwareItem,
} from '../types';
import { uid } from '../types';
import { CYBER_ITEMS, EHSR_GROUPS } from '../data/checklist';

interface Props {
  checklist: ChecklistResult[];
  score: number;
  partB: boolean;
  onTogglePartB: (on: boolean) => void;
  overrides: Record<string, ChecklistOverride>;
  onOverride: (id: string, value: ChecklistOverride) => void;
  ehsr: Record<string, EhsrEntry>;
  onEhsr: (id: string, entry: EhsrEntry) => void;
  cyber: Record<string, CyberEntry>;
  onCyber: (id: string, entry: CyberEntry) => void;
  software: SoftwareItem[];
  onSoftware: (items: SoftwareItem[]) => void;
}

export default function Checklist(p: Props) {
  const partA = p.checklist.filter((c) => !c.definition.id.startsWith('iv-b-'));
  const partBItems = p.checklist.filter((c) => c.definition.id.startsWith('iv-b-'));

  const renderItem = (c: ChecklistResult) => (
    <article key={c.definition.id} className={`card check-item status-${c.status}`}>
      <div className="row-between">
        <h3>{c.definition.title}</h3>
        <span className={`badge cov-${c.status}`}>{c.status === 'covered' ? 'satisfied' : c.status}</span>
      </div>
      <p className="muted">{c.definition.reference} — {c.definition.description}</p>
      <p className="muted"><strong>Evidence:</strong> {c.definition.evidenceHint}</p>
      <p>{c.explanation}</p>
      {c.status !== 'covered' && (
        <p className="next-action"><strong>Suggested next action:</strong> {c.definition.nextAction}</p>
      )}
      <label className="inline-label">
        Reviewer status
        <select
          value={p.overrides[c.definition.id] ?? 'auto'}
          onChange={(e) => p.onOverride(c.definition.id, e.target.value as ChecklistOverride)}
        >
          <option value="auto">Automatic (from evidence)</option>
          <option value="covered">Satisfied</option>
          <option value="partial">Partial</option>
          <option value="missing">Missing</option>
          <option value="not-applicable">Not applicable</option>
        </select>
      </label>
    </article>
  );

  return (
    <div>
      <h2>Technical-file checklist &amp; gap analysis</h2>
      <p className="muted">
        Full Annex IV Part A (15 points a–o) of the Machinery Regulation (EU) 2023/1230,
        applying 20 January 2027. Completeness score: <strong>{p.score}%</strong>.
        Status is derived from documents/registers where possible; reviewers can override.
        Working aid, not a legal interpretation.
      </p>
      <label className="checkline card">
        <input type="checkbox" checked={p.partB} onChange={(e) => p.onTogglePartB(e.target.checked)} />
        <span>
          <strong>Partly completed machinery (Annex IV Part B)</strong> — also show the 13 Part B
          points (a–m) for a partly-completed-machinery technical file / declaration of incorporation.
        </span>
      </label>

      {partA.map(renderItem)}
      {p.partB && (
        <>
          <h2>Annex IV Part B — partly completed machinery</h2>
          {partBItems.map(renderItem)}
        </>
      )}

      <h2>Annex III EHSR applicability</h2>
      <p className="muted">
        Decide for each essential health &amp; safety requirement group whether it applies,
        with a justification — this list belongs in the Annex IV(b) risk documentation.
      </p>
      <section className="card table-wrap">
        <table className="table">
          <thead><tr><th>Reference</th><th>EHSR group</th><th>Applicable</th><th>Justification</th></tr></thead>
          <tbody>
            {EHSR_GROUPS.map((g) => {
              const entry = p.ehsr[g.id] ?? { applicable: null, justification: '' };
              return (
                <tr key={g.id}>
                  <td>{g.reference}</td>
                  <td><strong>{g.title}</strong><br /><span className="muted">{g.description}</span></td>
                  <td>
                    <select
                      value={entry.applicable == null ? '' : entry.applicable ? 'yes' : 'no'}
                      onChange={(e) => p.onEhsr(g.id, {
                        ...entry,
                        applicable: e.target.value === '' ? null : e.target.value === 'yes',
                      })}
                    >
                      <option value="">Not decided</option>
                      <option value="yes">Applicable</option>
                      <option value="no">Not applicable</option>
                    </select>
                  </td>
                  <td>
                    <input
                      defaultValue={entry.justification}
                      placeholder="Why / why not"
                      onBlur={(e) => { if (e.target.value !== entry.justification) p.onEhsr(g.id, { ...entry, justification: e.target.value }); }}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <h2>Cybersecurity — Annex III 1.1.9 / 1.2.1</h2>
      <p className="muted">
        Protection against corruption, intervention logging and safety-software identification
        are new-law requirements most legacy technical files lack.
      </p>
      {CYBER_ITEMS.map((c) => {
        const entry = p.cyber[c.id] ?? { status: 'missing' as const, note: '' };
        return (
          <article key={c.id} className="card">
            <div className="row-between">
              <h3>{c.reference} — {c.title}</h3>
              <span className={`badge cov-${entry.status === 'done' || entry.status === 'not-applicable' ? 'covered' : entry.status}`}>{entry.status}</span>
            </div>
            <p className="muted">{c.description}</p>
            <div className="grid-2">
              <label>
                Status
                <select value={entry.status} onChange={(e) => p.onCyber(c.id, { ...entry, status: e.target.value as CyberEntry['status'] })}>
                  <option value="done">Done</option>
                  <option value="partial">Partial</option>
                  <option value="missing">Missing</option>
                  <option value="not-applicable">Not applicable</option>
                </select>
              </label>
              <label>
                Evidence / note
                <input
                  defaultValue={entry.note}
                  placeholder="e.g. signed updates verified in TEST-008"
                  onBlur={(e) => { if (e.target.value !== entry.note) p.onCyber(c.id, { ...entry, note: e.target.value }); }}
                />
              </label>
            </div>
          </article>
        );
      })}

      <h2>Safety-related software inventory</h2>
      <p className="muted">
        Annex III 1.1.9(d) identification plus Annex IV(m): source code/programming logic
        must be producible on reasoned request from a competent authority.
      </p>
      <section className="card table-wrap">
        <table className="table">
          <thead><tr><th>Name</th><th>Version</th><th>Safety-related</th><th>Source availability on reasoned request</th><th /></tr></thead>
          <tbody>
            {p.software.map((s) => (
              <tr key={s.id}>
                <td><input defaultValue={s.name} onBlur={(e) => p.onSoftware(p.software.map((x) => x.id === s.id ? { ...x, name: e.target.value } : x))} /></td>
                <td><input defaultValue={s.version} size={8} onBlur={(e) => p.onSoftware(p.software.map((x) => x.id === s.id ? { ...x, version: e.target.value } : x))} /></td>
                <td>
                  <input type="checkbox" checked={s.safetyRelated}
                    onChange={(e) => p.onSoftware(p.software.map((x) => x.id === s.id ? { ...x, safetyRelated: e.target.checked } : x))} />
                </td>
                <td><input defaultValue={s.sourceAvailability} placeholder="e.g. source in repo, producible on request" onBlur={(e) => p.onSoftware(p.software.map((x) => x.id === s.id ? { ...x, sourceAvailability: e.target.value } : x))} /></td>
                <td><button className="btn small danger" onClick={() => p.onSoftware(p.software.filter((x) => x.id !== s.id))}>Delete</button></td>
              </tr>
            ))}
            {p.software.length === 0 && <tr><td colSpan={5} className="muted">No software inventoried yet.</td></tr>}
          </tbody>
        </table>
        <button className="btn" onClick={() => p.onSoftware([...p.software, { id: uid('sw'), name: '', version: '', safetyRelated: true, sourceAvailability: '' }])}>
          Add software item
        </button>
      </section>
    </div>
  );
}
