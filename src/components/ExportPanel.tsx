import { useMemo, useState } from 'react';
import type { ChecklistResult, ExtractedItem, SourceDocument } from '../types';
import { buildEvidencePackMarkdown, downloadMarkdown } from '../services/exportPack';

interface Props {
  documents: SourceDocument[];
  items: ExtractedItem[];
  links: Record<string, string[]>;
  checklist: ChecklistResult[];
  score: number;
}

export default function ExportPanel({ documents, items, links, checklist, score }: Props) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const pending = items.filter((i) => i.status === 'pending').length;
  const canExport = name.trim().length > 0 && confirmed && documents.length > 0;

  const preview = useMemo(
    () =>
      buildEvidencePackMarkdown({
        documents, items, links, checklist, score,
        signOff: { name: name || '(sign-off name)', role, confirmed },
      }),
    [documents, items, links, checklist, score, name, role, confirmed],
  );

  return (
    <div>
      <h2>Export evidence pack</h2>
      <p className="muted">
        The pack contains the document inventory, requirements, hazards, traceability
        matrix, checklist status, gaps with next actions, and a sign-off block.
        Export stays disabled until a named human confirms the review.
      </p>
      {pending > 0 && (
        <p className="notice">{pending} extracted item(s) are still pending review. You can export, but reviewing them first is recommended.</p>
      )}
      <section className="card">
        <h3>Human sign-off</h3>
        <label>
          Reviewer name
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Jane Engineer" />
        </label>
        <label>
          Role
          <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. Compliance engineer" />
        </label>
        <label className="checkline">
          <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
          I have reviewed the extracted items, traceability links and gaps, and approve this pack for the technical file.
        </label>
        <button
          className="btn primary"
          disabled={!canExport}
          onClick={() => downloadMarkdown('evidence-pack.md', preview)}
        >
          Download evidence pack (.md)
        </button>
        {!canExport && <p className="muted">Enter a reviewer name and tick the confirmation to enable export.</p>}
      </section>
      <section className="card">
        <h3>Preview</h3>
        <pre className="preview">{preview}</pre>
      </section>
    </div>
  );
}
