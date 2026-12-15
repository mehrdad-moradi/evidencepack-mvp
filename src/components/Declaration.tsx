import type { DocDraft, DocLanguage } from '../types';
import { DOC_LANGUAGE_LABELS } from '../types';
import { buildDocHtml, buildDocText, downloadWordDoc, openPrintView } from '../services/exportPack';
import { downloadText } from '../services/csv';

interface Props {
  draft: DocDraft;
  onChange: (draft: DocDraft) => void;
}

const FIELDS: { key: keyof DocDraft; label: string; placeholder: string }[] = [
  { key: 'manufacturer', label: 'Manufacturer (name and address)', placeholder: 'PackSystems BV, Street 1, 2000 Antwerp, Belgium' },
  { key: 'authorisedRep', label: 'Authorised representative (if applicable)', placeholder: '' },
  { key: 'machineDescription', label: 'Machine description / object of declaration', placeholder: 'Automatic pouch sealing machine' },
  { key: 'model', label: 'Model / type', placeholder: 'PM-450' },
  { key: 'serial', label: 'Serial / batch number', placeholder: '' },
  { key: 'legislation', label: 'Union harmonisation legislation', placeholder: 'Regulation (EU) 2023/1230; Directive 2014/30/EU (EMC)...' },
  { key: 'standardsApplied', label: 'Harmonised standards applied (parts where partial)', placeholder: 'EN ISO 12100:2010; EN ISO 13849-1:2023...' },
  { key: 'notifiedBody', label: 'Notified body (name, number, certificate — if applicable)', placeholder: '' },
  { key: 'signatoryName', label: 'Signatory name', placeholder: '' },
  { key: 'signatoryFunction', label: 'Signatory function', placeholder: 'Managing director' },
  { key: 'place', label: 'Place of issue', placeholder: 'Antwerp' },
  { key: 'date', label: 'Date of issue', placeholder: '2027-01-20' },
];

export default function Declaration({ draft, onChange }: Props) {
  const text = buildDocText(draft);
  return (
    <div>
      <h2>EU Declaration of Conformity — draft generator</h2>
      <p className="notice">
        DRAFT only, structured on Annex V Part A of Regulation (EU) 2023/1230.
        Sign only when the technical file is complete and conformity is established;
        translate into the language(s) required by the destination Member State.
        Draft templates are available in Dutch, French, German and English —
        including Nederlands for Flanders.
      </p>
      <section className="card">
        <label>
          Declaration language
          <select
            value={draft.language ?? 'en'}
            onChange={(e) => onChange({ ...draft, language: e.target.value as DocLanguage })}
          >
            {(Object.keys(DOC_LANGUAGE_LABELS) as DocLanguage[]).map((l) => (
              <option key={l} value={l}>{DOC_LANGUAGE_LABELS[l]} ({l.toUpperCase()})</option>
            ))}
          </select>
        </label>
        <p className="muted small">
          Headings and fixed Annex V phrases are translated; your entries
          (manufacturer, machine description, standards…) stay as typed —
          translate those too before issuing.
        </p>
      </section>
      <section className="card">
        <div className="grid-2">
          {FIELDS.map((f) => (
            <label key={f.key}>
              {f.label}
              <input
                value={draft[f.key]}
                placeholder={f.placeholder}
                onChange={(e) => onChange({ ...draft, [f.key]: e.target.value })}
              />
            </label>
          ))}
        </div>
        <div className="actions-row">
          <button className="btn primary" onClick={() => openPrintView(buildDocHtml(draft))}>
            Print / save as PDF
          </button>
          <button className="btn" onClick={() => downloadWordDoc(`eu-declaration-of-conformity-DRAFT-${draft.language ?? 'en'}.doc`, buildDocHtml(draft))}>
            Download Word (.doc)
          </button>
          <button className="btn" onClick={() => downloadText(`eu-declaration-of-conformity-DRAFT-${draft.language ?? 'en'}.txt`, text)}>
            Download text
          </button>
        </div>
      </section>
      <section className="card">
        <h3>Preview</h3>
        <pre className="preview light">{text}</pre>
      </section>
    </div>
  );
}
