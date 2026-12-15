import type { OjStatus, StandardEntry } from '../types';
import { OJ_STATUS_LABELS, uid } from '../types';
import { downloadCsv } from '../services/csv';

interface Props {
  standards: StandardEntry[];
  onChange: (standards: StandardEntry[], logDetail?: string) => void;
}

export function standardsCsvRows(standards: StandardEntry[]): (string | number | boolean)[][] {
  return [
    ['Designation', 'Title', 'Edition/year', 'OJ citation status', 'Application', 'Withdrawn', 'Note'],
    ...standards.map((s) => [s.designation, s.title, s.edition, OJ_STATUS_LABELS[s.ojStatus], s.application, s.withdrawn ? 'yes' : 'no', s.note]),
  ];
}

export function standardWarning(s: StandardEntry): string | null {
  if (s.withdrawn) return 'Withdrawn — presumption of conformity may be lost; move to the successor edition.';
  if (s.ojStatus === 'cited-directive-only') return 'Cited under the old Directive only — no presumption under the Regulation until cited there.';
  if (s.ojStatus === 'not-cited') return 'Not OJ-cited — gives no presumption of conformity (Art. 20); document as other technical specification.';
  if (s.ojStatus === 'pending') return 'OJ citation under the Regulation not yet verified — check the OJ list before relying on presumption.';
  return null;
}

export default function Standards({ standards, onChange }: Props) {
  const update = (id: string, patch: Partial<StandardEntry>) =>
    onChange(standards.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const warnings = standards.filter((s) => standardWarning(s)).length;

  return (
    <div>
      <h2>Standards register</h2>
      <p className="muted">
        Only harmonised standards cited in the Official Journal <em>under Regulation
        (EU) 2023/1230</em> give presumption of conformity (Art. 20). During the
        2026–27 OJ transition, record edition, citation status and full/partial
        application for every standard — a bare list of numbers is misleading.
        Seeded examples must be verified. {warnings > 0 && <strong>{warnings} entr{warnings === 1 ? 'y needs' : 'ies need'} attention.</strong>}
      </p>
      <div className="actions-row">
        <button className="btn" onClick={() => onChange([...standards, {
          id: uid('std'), designation: '', title: '', edition: '', ojStatus: 'pending',
          application: 'full', withdrawn: false, note: '',
        }], 'Added standard entry')}>Add standard</button>
        <button className="btn" onClick={() => downloadCsv('standards-register.csv', standardsCsvRows(standards))} disabled={standards.length === 0}>
          Export CSV (Excel)
        </button>
      </div>
      {standards.map((s) => {
        const warning = standardWarning(s);
        return (
          <article key={s.id} className="card">
            <div className="row-between">
              <h3>{s.designation || 'New standard'}{s.edition ? `:${s.edition}` : ''}</h3>
              <span className={`badge cov-${warning ? 'partial' : 'covered'}`}>
                {s.withdrawn ? 'withdrawn' : s.ojStatus.replace(/-/g, ' ')}
              </span>
            </div>
            {warning && <p className="notice">{warning}</p>}
            <div className="grid-2">
              <label>Designation<input defaultValue={s.designation} placeholder="EN ISO 12100" onBlur={(e) => update(s.id, { designation: e.target.value })} /></label>
              <label>Edition / year<input defaultValue={s.edition} placeholder="2010" onBlur={(e) => update(s.id, { edition: e.target.value })} /></label>
            </div>
            <label>Title<input defaultValue={s.title} onBlur={(e) => update(s.id, { title: e.target.value })} /></label>
            <div className="grid-2">
              <label>
                OJ citation status
                <select value={s.ojStatus} onChange={(e) => update(s.id, { ojStatus: e.target.value as OjStatus })}>
                  {Object.entries(OJ_STATUS_LABELS).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
                </select>
              </label>
              <label>
                Application
                <select value={s.application} onChange={(e) => update(s.id, { application: e.target.value as 'full' | 'partial' })}>
                  <option value="full">Full</option>
                  <option value="partial">Partial (specify parts)</option>
                </select>
              </label>
            </div>
            <label>Note / parts applied<input defaultValue={s.note} onBlur={(e) => update(s.id, { note: e.target.value })} /></label>
            <label className="checkline">
              <input type="checkbox" checked={s.withdrawn} onChange={(e) => update(s.id, { withdrawn: e.target.checked })} />
              Withdrawn / superseded
            </label>
            <button className="btn small danger" onClick={() => onChange(standards.filter((x) => x.id !== s.id), `Deleted standard ${s.designation}`)}>
              Delete
            </button>
          </article>
        );
      })}
      {standards.length === 0 && (
        <div className="empty-state">
          <h3>No standards registered yet</h3>
          <p>Add each harmonised standard you apply, with its edition and Official
            Journal citation status under Regulation (EU) 2023/1230.</p>
        </div>
      )}
    </div>
  );
}
