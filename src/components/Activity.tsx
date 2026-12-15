import { useState } from 'react';
import type { ActivityEntry, Snapshot } from '../types';
import { verifyChain } from '../services/activity';

interface Props {
  activity: ActivityEntry[];
  snapshots: Snapshot[];
  currentCounts: Record<string, number>;
  currentScore: number;
  actor: string;
  onActor: (actor: string) => void;
  onSnapshot: (name: string) => void;
  onExportProject: () => void;
  onImportProject: (file: File) => void;
  onNewProject: () => void;
  savedNote: string;
}

export default function Activity(p: Props) {
  const [name, setName] = useState('');
  const [verifyResult, setVerifyResult] = useState<string>('');

  async function verify() {
    const broken = await verifyChain(p.activity);
    setVerifyResult(
      broken === -1
        ? `Hash chain intact (${p.activity.length} entries verified).`
        : `Hash chain BROKEN at entry ${broken + 1} — log was altered after the fact.`,
    );
  }

  return (
    <div>
      <h2>Activity log, snapshots &amp; project file</h2>
      <p className="muted">
        The project auto-saves in this browser (IndexedDB) — {p.savedNote} Key actions
        are recorded in an append-only, SHA-256 hash-chained log, so later edits to
        the log are detectable. Export the project file to move or archive work
        (technical documentation must be kept at least 10 years).
      </p>

      <section className="card">
        <h3>Project</h3>
        <label>
          Your name (recorded as actor in the log)
          <input value={p.actor} onChange={(e) => p.onActor(e.target.value)} placeholder="e.g. Jane Engineer" />
        </label>
        <div className="actions-row">
          <button className="btn" onClick={p.onExportProject}>Export project file (JSON)</button>
          <label className="btn file-btn">
            Import project file
            <input
              type="file" accept=".json,application/json" hidden
              onChange={(e) => { const f = e.target.files?.[0]; if (f) p.onImportProject(f); e.target.value = ''; }}
            />
          </label>
          <button className="btn danger" onClick={() => {
            if (window.confirm('Start a new empty project? Export the current project file first if you need it.')) p.onNewProject();
          }}>New project</button>
        </div>
      </section>

      <section className="card">
        <h3>Baseline snapshots</h3>
        <div className="actions-row">
          <input
            value={name} onChange={(e) => setName(e.target.value)}
            placeholder="Snapshot name, e.g. Baseline before audit"
            style={{ flex: '1 1 260px' }}
          />
          <button className="btn" onClick={() => { p.onSnapshot(name.trim() || `Snapshot ${p.snapshots.length + 1}`); setName(''); }}>
            Save snapshot
          </button>
        </div>
        {p.snapshots.length === 0 && <p className="muted">No snapshots yet.</p>}
        {[...p.snapshots].reverse().map((s) => {
          const diffs = Object.keys({ ...s.counts, ...p.currentCounts })
            .filter((k) => (s.counts[k] ?? 0) !== (p.currentCounts[k] ?? 0))
            .map((k) => `${k}: ${s.counts[k] ?? 0} → ${p.currentCounts[k] ?? 0}`);
          return (
            <article key={s.id} className="snapshot">
              <strong>{s.name}</strong>{' '}
              <span className="muted">{new Date(s.timestamp).toLocaleString()} · score {s.score}% → now {p.currentScore}%</span>
              <p className="muted">
                {diffs.length ? `Changed since snapshot — ${diffs.join('; ')}` : 'No count changes since this snapshot.'}
              </p>
            </article>
          );
        })}
      </section>

      <section className="card">
        <div className="row-between">
          <h3>Activity log ({p.activity.length})</h3>
          <button className="btn small" onClick={verify}>Verify hash chain</button>
        </div>
        {verifyResult && <p className="notice" role="status">{verifyResult}</p>}
        {p.activity.length === 0 && <p className="muted">No actions recorded yet.</p>}
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Detail</th><th>Hash</th></tr></thead>
            <tbody>
              {[...p.activity].reverse().map((a) => (
                <tr key={a.id}>
                  <td>{new Date(a.timestamp).toLocaleString()}</td>
                  <td>{a.actor}</td>
                  <td>{a.action}</td>
                  <td>{a.detail}</td>
                  <td><code title={`prev: ${a.prevHash}`}>{a.hash.slice(0, 10)}…</code></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
