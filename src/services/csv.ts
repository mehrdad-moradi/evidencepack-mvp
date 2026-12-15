/** CSV helpers: Excel-compatible export (BOM + CRLF) and quoted-field import. */

export function toCsv(rows: (string | number | boolean)[][]): string {
  const esc = (v: string | number | boolean) => {
    const s = String(v ?? '');
    return /[",\r\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '\uFEFF' + rows.map((r) => r.map(esc).join(',')).join('\r\n') + '\r\n';
}

export function downloadText(filename: string, content: string, type = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function downloadCsv(filename: string, rows: (string | number | boolean)[][]): void {
  downloadText(filename, toCsv(rows), 'text/csv;charset=utf-8');
}

/** Parse CSV text (comma or semicolon delimited, quoted fields supported). */
export function parseCsv(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  const firstLine = clean.split(/\r?\n/, 1)[0] ?? '';
  const delim = firstLine.includes(';') && !firstLine.includes(',') ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"' && clean[i + 1] === '"') { field += '"'; i += 1; }
      else if (ch === '"') inQuotes = false;
      else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === delim) { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && clean[i + 1] === '\n') i += 1;
      row.push(field); field = '';
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}

export interface ImportedRequirement { refId: string; title: string; text: string }

/**
 * Import requirements from CSV with id/title/text columns (header names
 * matched loosely: id|ref, title|name, text|description|requirement).
 * Without a recognised header, columns are taken as id, title, text.
 */
export function parseRequirementsCsv(text: string): ImportedRequirement[] {
  const rows = parseCsv(text);
  if (rows.length === 0) return [];
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const find = (...names: string[]) => header.findIndex((h) => names.includes(h));
  let idIdx = find('id', 'ref', 'refid', 'ref id', 'number');
  let titleIdx = find('title', 'name', 'summary');
  let textIdx = find('text', 'description', 'requirement', 'detail', 'details');
  let start = 0;
  if (idIdx >= 0 || titleIdx >= 0 || textIdx >= 0) {
    start = 1;
    if (idIdx < 0) idIdx = 0;
    if (titleIdx < 0) titleIdx = textIdx >= 0 ? textIdx : 1;
    if (textIdx < 0) textIdx = titleIdx;
  } else {
    idIdx = 0; titleIdx = 1; textIdx = 2;
  }
  const out: ImportedRequirement[] = [];
  for (const r of rows.slice(start)) {
    const refId = (r[idIdx] ?? '').trim() || `REQ-IMP-${out.length + 1}`;
    const title = (r[titleIdx] ?? '').trim();
    const body = (r[textIdx] ?? '').trim() || title;
    if (!title && !body) continue;
    out.push({ refId, title: title || body.slice(0, 90), text: body });
  }
  return out;
}
