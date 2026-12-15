import type {
  ChecklistResult, CustomGap, ExtractedItem, GapMeta, RiskRow, StandardEntry, View,
} from '../types';
import { coverageFor, riskBand, riskScore } from '../services/analysis';
import { standardWarning } from './Standards';

interface Props {
  checklist: ChecklistResult[];
  items: ExtractedItem[];
  links: Record<string, string[]>;
  risks: RiskRow[];
  standards: StandardEntry[];
  gapMeta: Record<string, GapMeta>;
  onGapMeta: (id: string, meta: GapMeta) => void;
  score: number;
  customGaps: CustomGap[];
  onRemoveCustomGap: (id: string) => void;
  onNavigate: (view: View) => void;
}

interface Gap {
  id: string;
  group: string;
  title: string;
  status: string;
  detail: string;
}

export default function Gaps(p: Props) {
  const gaps: Gap[] = [];
  for (const c of p.checklist.filter((x) => x.status !== 'covered')) {
    gaps.push({
      id: `gap-${c.definition.id}`,
      group: c.definition.reference,
      title: c.definition.title,
      status: c.status,
      detail: c.definition.nextAction,
    });
  }
  const requirements = p.items.filter((i) => i.kind === 'requirement' && i.status !== 'rejected');
  for (const r of requirements.filter((x) => coverageFor(x, p.links, p.items) !== 'covered')) {
    gaps.push({
      id: `gap-req-${r.id}`, group: 'Traceability',
      title: `${r.refId} — ${r.title}`,
      status: coverageFor(r, p.links, p.items),
      detail: 'Add verification evidence (test/calculation) and link it.',
    });
  }
  for (const r of p.risks) {
    const after = riskScore(r.severityAfter, r.probabilityAfter);
    if (after >= 8) {
      gaps.push({
        id: `gap-risk-${r.id}`, group: 'Residual risk',
        title: `${r.hazardRef} ${r.hazard}`,
        status: riskBand(after),
        detail: `Residual risk ${after} (${riskBand(after)}) — further reduction or justification needed.`,
      });
    }
  }
  for (const s of p.standards) {
    const w = standardWarning(s);
    if (w) gaps.push({
      id: `gap-std-${s.id}`, group: 'Standards register',
      title: `${s.designation}${s.edition ? `:${s.edition}` : ''}`,
      status: s.withdrawn ? 'withdrawn' : s.ojStatus.replace(/-/g, ' '),
      detail: w,
    });
  }

  for (const g of p.customGaps) {
    gaps.push({
      id: g.id, group: g.source, title: g.title,
      status: g.severity, detail: g.detail,
    });
  }

  const today = new Date().toISOString().slice(0, 10);
  const overdue = gaps.filter((g) => {
    const due = p.gapMeta[g.id]?.dueDate;
    return due && due < today;
  }).length;
  const byStatus = gaps.reduce<Record<string, number>>((acc, g) => {
    acc[g.status] = (acc[g.status] ?? 0) + 1;
    return acc;
  }, {});
  const residualHigh = p.risks.filter((r) => riskScore(r.severityAfter, r.probabilityAfter) >= 8).length;
  const residualToInstructions = p.risks.filter((r) => r.residualToInstructions).length;
  const groups = [...new Set(gaps.map((g) => g.group))];

  return (
    <div>
      <h2>Gap dashboard</h2>
      <p className="muted">
        Every open gap in one place — Annex IV items, delta-check items, uncovered requirements,
        high residual risks and standards warnings — with an owner and due date
        each. Owners/dates are saved with the project.
      </p>
      <section className="cards">
        <div className="card stat"><span className="stat-num">{p.score}%</span><span>Completeness</span></div>
        <div className="card stat warn"><span className="stat-num">{gaps.length}</span><span>Open gaps</span></div>
        <div className="card stat warn"><span className="stat-num">{overdue}</span><span>Overdue</span></div>
        <div className="card stat"><span className="stat-num">{residualHigh}</span><span>High residual risks</span></div>
        <div className="card stat"><span className="stat-num">{residualToInstructions}</span><span>Residual risks to instructions</span></div>
      </section>
      <p className="muted">
        By status: {Object.entries(byStatus).map(([s, n]) => `${s}: ${n}`).join(' · ') || 'none'}
      </p>

      {gaps.length === 0 && <p className="notice good">No open gaps detected. Review the checklist before declaring conformity.</p>}

      {groups.map((group) => (
        <section key={group} className="card">
          <h3>{group}</h3>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Gap</th><th>Status</th><th>Next action</th><th>Owner</th><th>Due date</th></tr></thead>
              <tbody>
                {gaps.filter((g) => g.group === group).map((g) => {
                  const meta = p.gapMeta[g.id] ?? { owner: '', dueDate: '' };
                  const isOverdue = meta.dueDate && meta.dueDate < today;
                  return (
                    <tr key={g.id} className={isOverdue ? 'overdue' : ''}>
                      <td><strong>{g.title}</strong></td>
                      <td><span className={`badge cov-${g.status === 'missing' || g.status === 'high' || g.status === 'very high' ? 'missing' : 'partial'}`}>{g.status}</span>
                        {isOverdue && <> <span className="badge cov-missing">overdue</span></>}</td>
                      <td>{g.detail}
                        {p.customGaps.some((c) => c.id === g.id) && (
                          <> <button type="button" className="btn small"
                            onClick={() => p.onRemoveCustomGap(g.id)}>Remove</button></>
                        )}
                      </td>
                      <td>
                        <input defaultValue={meta.owner} placeholder="Owner"
                          onBlur={(e) => { if (e.target.value !== meta.owner) p.onGapMeta(g.id, { ...meta, owner: e.target.value }); }} />
                      </td>
                      <td>
                        <input type="date" value={meta.dueDate}
                          onChange={(e) => p.onGapMeta(g.id, { ...meta, dueDate: e.target.value })} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      <div className="actions-row">
        <button className="btn" onClick={() => p.onNavigate('checklist')}>Open checklist</button>
        <button className="btn" onClick={() => p.onNavigate('risk')}>Open risk register</button>
        <button className="btn" onClick={() => p.onNavigate('standards')}>Open standards</button>
      </div>
    </div>
  );
}
