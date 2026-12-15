import { useState } from 'react';
import type { DocType, SourceDocument } from '../types';
import { DOC_TYPE_LABELS, uid } from '../types';
import { extractDocxText, extractPdfText, isDocx, isPdf } from '../services/ingest';
import { parseRequirementsCsv } from '../services/csv';
import type { ExtractedItem } from '../types';

interface Props {
  documents: SourceDocument[];
  onAdd: (docs: SourceDocument[]) => void;
  onRemove: (id: string) => void;
  onRetag: (id: string, type: DocType) => void;
  onLoadDemo: () => void;
  onExtract: () => void;
  extracting: boolean;
  geminiConfigured: boolean;
  onImportRequirements: (items: ExtractedItem[], sourceName: string) => void;
}

function guessType(name: string, text: string): DocType {
  const hay = `${name} ${text.slice(0, 500)}`.toLowerCase();
  if (/declaration of conformity/.test(hay)) return 'declaration';
  if (/risk assessment|hazard/.test(hay)) return 'risk-assessment';
  if (/test report|validation test|result: pass/.test(hay)) return 'test-report';
  if (/instructions for use|user manual|operator manual/.test(hay)) return 'manual';
  if (/requirement/.test(hay)) return 'requirement-spec';
  if (/drawing|schematic|diagram/.test(hay)) return 'drawing';
  if (/calculation/.test(hay)) return 'calculation';
  return 'other';
}

export default function Documents({
  documents, onAdd, onRemove, onRetag, onLoadDemo, onExtract, extracting, geminiConfigured, onImportRequirements,
}: Props) {
  const [pasteName, setPasteName] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [pasteType, setPasteType] = useState<DocType>('requirement-spec');
  const [parsing, setParsing] = useState(false);
  const [fileErrors, setFileErrors] = useState<string[]>([]);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setParsing(true);
    setFileErrors([]);
    const docs: SourceDocument[] = [];
    const errors: string[] = [];
    for (const file of Array.from(files)) {
      try {
        let text: string;
        let pageCount: number | undefined;
        if (isPdf(file)) {
          ({ text, pageCount } = await extractPdfText(file));
        } else if (isDocx(file)) {
          ({ text } = await extractDocxText(file));
        } else {
          text = await file.text();
        }
        if (!text.trim()) throw new Error('File contains no readable text.');
        docs.push({
          id: uid('doc'),
          name: file.name,
          type: guessType(file.name, text),
          text,
          origin: 'upload',
          pageCount,
        });
      } catch (err) {
        errors.push(
          `${file.name}: ${err instanceof Error ? err.message : 'could not be read.'}`,
        );
      }
    }
    if (docs.length > 0) onAdd(docs);
    setFileErrors(errors);
    setParsing(false);
  }

  function handlePaste() {
    if (!pasteText.trim()) return;
    onAdd([{
      id: uid('doc'),
      name: pasteName.trim() || 'Pasted document',
      type: pasteType,
      text: pasteText,
      origin: 'paste',
    }]);
    setPasteName('');
    setPasteText('');
  }

  async function handleRequirementsCsv(file: File | undefined) {
    if (!file) return;
    const rows = parseRequirementsCsv(await file.text());
    if (rows.length === 0) {
      setFileErrors([`${file.name}: no requirements found (expected id,title,text columns).`]);
      return;
    }
    onImportRequirements(rows.map((r) => ({
      id: uid('item'), refId: r.refId, kind: 'requirement' as const,
      title: r.title, detail: r.text, sourceDocId: 'csv-import',
      sourceDocName: file.name, citation: r.text, status: 'approved' as const,
      extractedBy: 'local' as const,
    })), file.name);
  }

  return (
    <div>
      <h2>Document intake</h2>
      <p className="muted">
        Upload PDF, DOCX, .txt, .md, .csv or .json files, paste text, or load the
        synthetic demo dataset (fictional PackMaster PM-450 packaging machine). PDF
        and DOCX parsing happens locally in your browser; in demo mode nothing
        leaves this page.
      </p>
      {fileErrors.length > 0 && (
        <div className="notice" role="alert">
          <strong>Some files could not be read:</strong>
          <ul className="error-list">
            {fileErrors.map((e) => <li key={e}>{e}</li>)}
          </ul>
        </div>
      )}

      <div className="grid-2">
        <section className="card">
          <h3>Upload files</h3>
          <div className="dropzone">
            <strong>Drop files here or choose them below</strong>
            <p className="muted small" style={{ margin: '0.25rem 0 0' }}>
              PDF and DOCX are parsed locally in your browser. Try the sample
              packs in <code>examples/</code> from the repository.
            </p>
          <input
            type="file"
            multiple
            disabled={parsing}
            accept=".pdf,.docx,.txt,.md,.csv,.json,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown"
            onChange={(e) => {
              void handleFiles(e.target.files);
              e.target.value = '';
            }}
          />
          </div>
          {parsing && <p className="muted" role="status">Reading files locally...</p>}
          <h3 style={{ marginTop: '1.2rem' }}>Demo dataset</h3>
          <p className="muted">Four documents with deliberate gaps (no declaration, no drawings, two untested requirements).</p>
          <button className="btn" onClick={onLoadDemo}>Load demo dataset</button>
        </section>

        <section className="card">
          <h3>Paste document text</h3>
          <label>
            Name
            <input value={pasteName} onChange={(e) => setPasteName(e.target.value)} placeholder="e.g. Requirements v3" />
          </label>
          <label>
            Type
            <select value={pasteType} onChange={(e) => setPasteType(e.target.value as DocType)}>
              {Object.entries(DOC_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <label>
            Text
            <textarea rows={7} value={pasteText} onChange={(e) => setPasteText(e.target.value)} placeholder={'REQ-001: The machine shall...'} />
          </label>
          <button className="btn" onClick={handlePaste} disabled={!pasteText.trim()}>Add document</button>
        </section>
      </div>

      <section className="card">
        <h3>Import requirements from CSV / Excel</h3>
        <p className="muted">
          CSV with <code>id,title,text</code> columns (semicolon-delimited Excel
          exports also work). Imported requirements are added as approved items
          and appear in extraction review and traceability.
        </p>
        <input type="file" accept=".csv,text/csv" onChange={(e) => {
          void handleRequirementsCsv(e.target.files?.[0]);
          e.target.value = '';
        }} />
      </section>

      <section className="card">
        <div className="row-between">
          <h3>Documents ({documents.length})</h3>
          <button className="btn primary" onClick={onExtract} disabled={documents.length === 0 || extracting}>
            {extracting ? 'Extracting...' : geminiConfigured ? 'Extract with Gemini' : 'Extract (local demo mode)'}
          </button>
        </div>
        {documents.length === 0 ? (
          <div className="empty-state">
            <h3>No documents yet</h3>
            <p>
              Upload requirements, risk assessments and test reports — or load the
              synthetic PackMaster demo to see extraction, traceability and gap
              analysis with deliberate gaps.
            </p>
            <button className="btn primary" onClick={onLoadDemo}>Load demo dataset</button>
          </div>
        ) : (
          <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Type</th><th>Size</th><th>Origin</th><th /></tr></thead>
            <tbody>
              {documents.map((d) => (
                <tr key={d.id}>
                  <td>{d.name}</td>
                  <td>
                    <select value={d.type} onChange={(e) => onRetag(d.id, e.target.value as DocType)}>
                      {Object.entries(DOC_TYPE_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    {d.text.length.toLocaleString()} chars
                    {d.pageCount ? ` · ${d.pageCount} page${d.pageCount === 1 ? '' : 's'}` : ''}
                  </td>
                  <td>{d.origin}</td>
                  <td><button className="btn small danger" onClick={() => onRemove(d.id)}>Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </section>
    </div>
  );
}
