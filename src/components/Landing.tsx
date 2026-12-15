import { useState } from 'react';

/**
 * TODO(owner): replace this placeholder with the real contact address
 * before publishing the landing page.
 */
export const CONTACT_EMAIL = 'hello@example.com';

interface Props {
  onTryDemo: () => void;
  onOpenApp: () => void;
}

const STEPS = [
  {
    title: '1. Upload your documents',
    body: 'Requirements specs, risk assessments, test reports, manuals — PDF, DOCX or plain text. Parsing happens in your browser; nothing is uploaded in demo mode.',
  },
  {
    title: '2. AI extracts with citations',
    body: 'Requirements, hazards and verification evidence are extracted, each grounded in a quoted snippet from its source document, so every claim can be checked.',
  },
  {
    title: '3. Traceability and gaps',
    body: 'Requirements are linked to their evidence; your file is checked against the full Annex IV checklist (all 15 points), with an ISO 12100 risk register, standards register with OJ status, and cybersecurity section. Missing items come with a concrete next action, owner and due date.',
  },
  {
    title: '4. Signed evidence pack',
    body: 'A qualified reviewer approves every item and signs off before export. You get a structured evidence pack for your technical file — not an unreviewed AI dump.',
  },
];

const DELIVERABLES = [
  'Completeness score for your technical file, per product line',
  'Traceability matrix: requirement to design/test evidence, with uncovered requirements flagged',
  'Gap list against the full Annex IV checklist (15 points) plus EHSR applicability and cybersecurity (1.1.9/1.2.1), prioritised by audit risk',
  'ISO 12100 risk register with PLr vs achieved-PL check, standards register with OJ citation status, and an Annex V Declaration of Conformity draft',
  'Evidence pack export (Markdown, Word, print/PDF, Excel/CSV registers) with citations, hash-chained activity log and human sign-off',
  'A concrete action plan: what to write, test or retrieve before 20 January 2027',
  'Review session to walk through findings with your engineering/compliance lead',
];

const FAQS = [
  {
    q: 'What happens to our documents?',
    a: 'In the demo, files are parsed locally in your browser and never leave the page. For an audit sprint we agree data handling up front: EU-based processing, access limited to the people doing the work, and deletion after delivery on request.',
  },
  {
    q: 'Does AI decide whether we comply?',
    a: 'No. AI extracts and organises evidence with citations; every item is human-reviewed and a named reviewer signs off before export. Conformity decisions stay with qualified people — yours and, where needed, your notified body.',
  },
  {
    q: 'Is this legal advice?',
    a: 'No. EvidencePack is a working aid for preparing technical documentation. It does not establish conformity and does not replace advice from a qualified compliance professional or the official regulation text.',
  },
  {
    q: 'We already have documents in Word, PDF and spreadsheets. Is that a problem?',
    a: 'That is exactly the starting point EvidencePack is built for. You do not need to migrate to a heavyweight ALM suite first; we work from the documents you already have.',
  },
  {
    q: 'How long does an audit sprint take?',
    a: 'Typically two to four weeks from document handover, depending on how much material exists and how quickly review questions are answered. The fixed price is agreed before we start.',
  },
];

export default function Landing({ onTryDemo, onOpenApp }: Props) {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [message, setMessage] = useState('');

  const mailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
    'Evidence audit sprint',
  )}&body=${encodeURIComponent(
    `Name: ${name}\nCompany: ${company}\n\n${message || 'We would like to book an evidence audit sprint. Please contact us with next steps.'}`,
  )}`;

  return (
    <div className="landing">
      <section className="landing-hero">
        <p className="landing-eyebrow">For machinery OEMs and Tier-2 suppliers</p>
        <h1>Your technical file, audit-ready — without the ALM migration.</h1>
        <p className="tagline">
          EvidencePack turns scattered requirements, risk assessments and test reports
          into a traceable, citation-backed evidence pack for EU machinery compliance.
        </p>
        <p className="deadline">
          The Machinery Regulation (EU) 2023/1230 applies from{' '}
          <strong>20 January 2027</strong>. If your evidence still lives in folders of
          PDFs and spreadsheets, now is the time to find the gaps — while they are
          still cheap to close.
        </p>
        <div className="hero-actions">
          <button className="btn primary large" onClick={onTryDemo}>Try the demo</button>
          <a className="btn large" href="#book">Book an evidence audit sprint</a>
        </div>
        <p className="muted small">
          Demo runs entirely in your browser with a synthetic dataset. No sign-up,
          no upload.
        </p>
      </section>

      <section className="landing-section">
        <h2>The problem</h2>
        <div className="grid-2">
          <div className="card">
            <h3>Evidence is scattered</h3>
            <p>
              Requirements in Word, tests in spreadsheets, risk assessment in a PDF
              nobody has opened since the last audit. Proving which requirement is
              verified by which test takes days of manual archaeology.
            </p>
          </div>
          <div className="card">
            <h3>Gaps surface too late</h3>
            <p>
              Missing declarations, untested safety requirements, instructions that
              do not match the machine — usually discovered by an auditor, a customer
              or a notified body, when fixing them is most expensive.
            </p>
          </div>
        </div>
      </section>

      <section className="landing-section">
        <h2>How it works</h2>
        <div className="grid-2">
          {STEPS.map((s) => (
            <div className="card" key={s.title}>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </div>
          ))}
        </div>
        <button className="btn" onClick={onOpenApp}>Open the app</button>
      </section>

      <section className="landing-section" id="sprint">
        <h2>The evidence audit sprint</h2>
        <p className="muted">
          A fixed-price, done-with-you review of one product line's technical file,
          using EvidencePack plus expert review. You keep the evidence pack and the
          action plan either way.
        </p>
        <div className="card">
          <h3>What you get</h3>
          <ul className="checklist">
            {DELIVERABLES.map((d) => <li key={d}>{d}</li>)}
          </ul>
        </div>
      </section>

      <section className="landing-section">
        <h2>Pricing</h2>
        <div className="grid-2">
          <div className="card price-card">
            <h3>Evidence audit sprint</h3>
            <p className="price">€7,500–15,000</p>
            <p className="muted">Fixed price per product line, agreed before we start.
              Scope depends on document volume and number of variants.</p>
          </div>
          <div className="card price-card">
            <h3>EvidencePack subscription</h3>
            <p className="price">€12,000–36,000 / year</p>
            <p className="muted">Per product line, after the sprint. Keep traceability
              and gap analysis current as documents change, instead of redoing the
              archaeology before every audit.</p>
          </div>
        </div>
      </section>

      <section className="landing-section">
        <h2>Who it's for</h2>
        <div className="grid-2">
          <div className="card">
            <h3>Machinery OEMs (20–500 people)</h3>
            <p>
              You build machines for the EU market and need a defensible technical
              file under the new Machinery Regulation, without hiring a compliance
              department or buying an enterprise ALM suite.
            </p>
          </div>
          <div className="card">
            <h3>Automotive Tier-2 suppliers</h3>
            <p>
              Your customers ask for traceable evidence (ISO 26262 / ASPICE-style)
              and your proof is spread across documents. EvidencePack structures it
              into something an assessor can follow.
            </p>
          </div>
        </div>
      </section>

      <section className="landing-section">
        <h2>Questions</h2>
        {FAQS.map((f) => (
          <div className="card" key={f.q}>
            <h3>{f.q}</h3>
            <p>{f.a}</p>
          </div>
        ))}
      </section>

      <section className="landing-section" id="book">
        <h2>Book an evidence audit sprint</h2>
        <p className="muted">
          Tell us about your product line and we reply with scope, fixed price and
          earliest start. Prefer email? Write to{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
        <div className="card">
          <label>
            Your name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Peeters" />
          </label>
          <label>
            Company
            <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Peeters Machines BV" />
          </label>
          <label>
            What should we look at?
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="One packaging line, documents in PDF/Word, audit expected in spring..."
            />
          </label>
          <a className="btn primary" href={mailto}>Send booking request</a>
          <p className="muted small">
            Opens your email client with the message pre-filled. Nothing is sent
            until you press send there.
          </p>
        </div>
      </section>
    </div>
  );
}
