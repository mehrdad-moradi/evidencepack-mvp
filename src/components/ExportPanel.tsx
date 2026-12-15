import { useMemo, useState } from 'react';
import type {
  ActivityEntry, ChecklistResult, CyberEntry, DocDraft, EhsrEntry,
  ExtractedItem, RiskRow, SoftwareItem, SourceDocument, StandardEntry,
} from '../types';
import {
  buildEvidencePackMarkdown, downloadMarkdown, downloadWordDoc,
  markdownToHtml, openPrintView,
} from '../services/exportPack';
import { downloadCsv } from '../services/csv';
import { traceabilityCsvRows } from './Traceability';
import { riskCsvRows } from './RiskRegister';
import { standardsCsvRows } from './Standards';

interface Props {
  documents: SourceDocument[];
  items: ExtractedItem[];
  links: Record<string, string[]>;
  suspectLinks: string[];
  checklist: ChecklistResult[];
  score: number;
  risks: RiskRow[];
  standards: StandardEntry[];
  ehsr: Record<string, EhsrEntry>;
  cyber: Record<string, CyberEntry>;
  software: SoftwareItem[];
  activity: ActivityEntry[];
  docDraft: DocDraft;
  onExported: (what: string, signOffName: string) => void;
}

export default function ExportPanel(p: Props) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const pending = p.items.filter((i) => i.status === 'pending').length;
  const canExport = name.trim().length > 0 && confirmed && p.documents.length > 0;

  const preview = useMemo(
    () => buildEvidencePackMarkdown({
      documents: p.documents, items: p.items, links: p.links,
      checklist: p.checklist, score: p.score,
      signOff: { name: name || '(sign-off name)', role, confirmed },
      risks: p.risks, standards: p.standards, ehsr: p.ehsr, cyber: p.cyber,
      software: p.software, activity: p.activity, docDraft: p.docDraft,
    }),
    [p, name, role, confirmed],
  );
  const html = useMemo(() => markdownToHtml(preview, 'Evidence Pack — Technical File Summary'), [preview]);

  const checklistRows = [
    ['Item', 'Reference', 'Status', 'Explanation', 'Next action'],
    ...p.checklist.map((c) => [c.definition.title, c.definition.reference, c.status, c.explanation, c.definition.nextAction]),
  ];

  return (
    <div>
      <h2>Export evidence pack</h2>
      <p className="muted">
        The pack contains the document inventory, requirements, hazards,
        traceability matrix, ISO 12100 risk register, EHSR applicability,
        cybersecurity section, standards register, full Annex IV checklist,
        gaps, DoC draft, hash-chained activity log and sign-off block.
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
          I have reviewed the extracted items, traceability links, risk register and gaps, and approve this pack for the technical file.
        </label>
        <div className="actions-row">
          <button className="btn primary" disabled={!canExport}
            onClick={() => { downloadMarkdown('evidence-pack.md', preview); p.onExported('Evidence pack (Markdown)', name); }}>
            Download pack (.md)
          </button>
          <button className="btn" disabled={!canExport}
            onClick={() => { openPrintView(html); p.onExported('Evidence pack (print/PDF view)', name); }}>
            Print / save as PDF
          </button>
          <button className="btn" disabled={!canExport}
            onClick={() => { downloadWordDoc('evidence-pack.doc', html); p.onExported('Evidence pack (Word .doc)', name); }}>
            Download Word (.doc)
          </button>
        </div>
        {!canExport && <p className="muted">Enter a reviewer name and tick the confirmation to enable export.</p>}
        {canExport && <p className="notice good" style={{ marginTop: '0.8rem', marginBottom: 0 }}>Ready to export — the sign-off will be recorded in the hash-chained activity log.</p>}
      </section>

      <section className="card">
        <h3>Excel / CSV interchange</h3>
        <p className="muted">Registers in the formats machinery SMEs and customers actually exchange.</p>
        <div className="actions-row">
          <button className="btn" onClick={() => downloadCsv('traceability-matrix.csv', traceabilityCsvRows(p.items, p.links, p.suspectLinks))}>
            Traceability matrix CSV
          </button>
          <button className="btn" onClick={() => downloadCsv('risk-register.csv', riskCsvRows(p.risks))}>
            Risk register CSV
          </button>
          <button className="btn" onClick={() => downloadCsv('annex-iv-checklist.csv', checklistRows)}>
            Annex IV checklist CSV
          </button>
          <button className="btn" onClick={() => downloadCsv('standards-register.csv', standardsCsvRows(p.standards))}>
            Standards register CSV
          </button>
        </div>
      </section>

      <section className="card">
        <h3>Preview</h3>
        <pre className="preview">{preview}</pre>
      </section>
    </div>
  );
}
