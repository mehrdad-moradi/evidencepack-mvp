import { useState } from 'react';
import Icon, { BrandMark } from './icons';
import type { IconName } from './icons';

export const CONTACT_EMAIL = 'evidencepack@advancps.com';
export const LINKEDIN_URL = 'https://www.linkedin.com/in/mehrdad-moradi/';

/** Small inline LinkedIn mark (filled, currentColor). */
function LinkedInIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M4.98 3.5C4.98 4.88 3.87 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5zM.24 8.16h4.52V23H.24zM8.34 8.16h4.33v2.03h.06c.6-1.14 2.08-2.34 4.28-2.34 4.58 0 5.42 3.01 5.42 6.92V23h-4.52v-7.23c0-1.72-.03-3.94-2.4-3.94-2.4 0-2.77 1.87-2.77 3.81V23H8.34z" />
    </svg>
  );
}

interface Props {
  onTryDemo: () => void;
  onOpenApp: () => void;
  onDeltaCheck: () => void;
}

const FEATURES: { icon: IconName; title: string; body: string }[] = [
  {
    icon: 'quote',
    title: 'Extraction with citations',
    body: 'Requirements, hazards and verification evidence are pulled from PDF, DOCX, text and CSV — each grounded in a quoted snippet from its source, so every claim can be checked in seconds.',
  },
  {
    icon: 'traceability',
    title: 'Traceability matrix',
    body: 'Requirements linked to the tests and calculations that verify them. Uncovered requirements and suspect links (edited after linking) are flagged, never silently dropped.',
  },
  {
    icon: 'checklist',
    title: 'Full Annex IV checklist',
    body: 'All 15 points of Annex IV Part A — plus Part B for partly completed machinery — with EHSR applicability, the new cybersecurity section, and a concrete next action per gap.',
  },
  {
    icon: 'risk',
    title: 'ISO 12100 risk register',
    body: 'Life phases, before/after risk estimation, three-step risk reduction, residual risk into the instructions, and required PLr checked against achieved PL from your SISTEMA report.',
  },
  {
    icon: 'standards',
    title: 'Standards register with OJ status',
    body: 'Edition, Official Journal citation status and full/partial application per standard — because only OJ-cited standards give presumption of conformity under the new Regulation.',
  },
  {
    icon: 'route',
    title: 'Free Directive → Regulation delta check',
    body: 'Eighteen questions give your conformity route (Annex I part, Article 25 module), other-legislation screening (EMC, ATEX, PED, RED, CRA, AI Act) and a personalised list of what actually changes for you in 2027.',
  },
  {
    icon: 'languages',
    title: 'NL/FR/DE language pack',
    body: 'Destination-market language matrix for instructions, DoC, warnings and UI — with Dutch first-class for Flanders, DoC drafts in NL/FR/DE/EN, an Annex III instructions builder, QR nameplate helper and paper-copy request log.',
  },
  {
    icon: 'lock',
    title: 'Local-first, human sign-off',
    body: 'Parsing and storage happen in your browser; nothing is uploaded in demo mode. Every item is human-reviewed and a named reviewer signs off before export, with a hash-chained activity log.',
  },
];

const USE_CASES: {
  icon: IconName; persona: string; title: string; body: string; outcome: string;
}[] = [
  {
    icon: 'factory',
    persona: 'Machinery OEM · 20–500 people',
    title: 'Ready for 20 January 2027',
    body: 'Your technical file is a folder of PDFs, Word docs and spreadsheets. EvidencePack inventories what exists, maps it to Annex IV, and turns the gaps into an owned, dated action list.',
    outcome: 'A defensible technical file and DoC draft before the Regulation applies.',
  },
  {
    icon: 'truck',
    persona: 'Tier-2 supplier',
    title: 'Evidence your OEM customer can audit',
    body: 'Customers ask for traceable requirement-to-test evidence. Export the matrix and registers as Excel/CSV in the formats assessors actually exchange — no ALM migration first.',
    outcome: 'Assessor-ready evidence pack, produced from the documents you already have.',
  },
  {
    icon: 'puzzle',
    persona: 'Partly completed machinery',
    title: 'Declaration of incorporation, Part B',
    body: 'You supply a sub-assembly for integration into a final machine. Toggle Annex IV Part B to work the 13 partly-completed-machinery points and assembly instructions.',
    outcome: 'Part B technical documentation your integrator can rely on.',
  },
  {
    icon: 'shield',
    persona: 'Connected machine',
    title: 'Cybersecurity evidence (1.1.9)',
    body: 'Networked HMI, remote access, software updates: the Regulation adds protection-against-corruption and intervention-logging duties most legacy files lack. EvidencePack tracks them explicitly.',
    outcome: 'A cyber section and safety-software inventory that survives scrutiny.',
  },
];

const STEPS = [
  {
    title: 'Upload your documents',
    body: 'Requirements specs, risk assessments, test reports, manuals — PDF, DOCX or plain text. Parsing happens in your browser; nothing is uploaded in demo mode.',
  },
  {
    title: 'AI extracts with citations',
    body: 'Requirements, hazards and verification evidence are extracted, each grounded in a quoted snippet from its source document, so every claim can be checked.',
  },
  {
    title: 'Traceability and gaps',
    body: 'Requirements are linked to their evidence; your file is checked against the full Annex IV checklist (all 15 points), with an ISO 12100 risk register, standards register with OJ status, and cybersecurity section. Missing items come with a concrete next action, owner and due date.',
  },
  {
    title: 'Signed evidence pack',
    body: 'A qualified reviewer approves every item and signs off before export. You get a structured evidence pack for your technical file — not an unreviewed AI dump.',
  },
];

const DELIVERABLES = [
  'Completeness score for your technical file, per product line',
  'Traceability matrix: requirement to design/test evidence, with uncovered requirements flagged',
  'Gap list against the full Annex IV checklist (15 points) plus EHSR applicability and cybersecurity (1.1.9/1.2.1), prioritised by audit risk',
  'ISO 12100 risk register with PLr vs achieved-PL check, standards register with OJ citation status, and an Annex V Declaration of Conformity draft',
  'Evidence pack export (Markdown, Word, print/PDF, Excel/CSV registers) with citations, hash-chained activity log and human sign-off',
  'Language plan for your destination markets (NL/FR/DE first) with DoC drafts in Dutch, French, German and English',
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

/** Static HTML/CSS preview of the app — no screenshot asset needed. */
function ProductMock() {
  return (
    <div>
      <div className="mock" role="img"
        aria-label="Preview of the EvidencePack dashboard showing a completeness score, checklist gaps and traceability status">
        <div className="mock-bar" aria-hidden="true">
          <span className="dot" style={{ background: '#e0655f' }} />
          <span className="dot" style={{ background: '#e8a33d' }} />
          <span className="dot" style={{ background: '#3aa655' }} />
          <span className="mock-url">evidencepack.app</span>
        </div>
        <div className="mock-body" aria-hidden="true">
          <div className="mock-side">
            <div className="mock-brand"><BrandMark size={22} /> EvidencePack</div>
            <div className="mock-nav active"><Icon name="dashboard" size={14} /> Dashboard</div>
            <div className="mock-nav"><Icon name="documents" size={14} /> Documents</div>
            <div className="mock-nav"><Icon name="traceability" size={14} /> Traceability</div>
            <div className="mock-nav"><Icon name="checklist" size={14} /> Annex IV</div>
            <div className="mock-nav"><Icon name="risk" size={14} /> Risk register</div>
            <div className="mock-nav"><Icon name="gaps" size={14} /> Gaps</div>
          </div>
          <div className="mock-main">
            <h4>PackMaster PM-450</h4>
            <p className="mock-sub">Technical file · Machinery Regulation (EU) 2023/1230</p>
            <div className="mock-kpis">
              <div className="mock-kpi"><div className="n">68%</div><div className="l">Complete</div></div>
              <div className="mock-kpi"><div className="n">6</div><div className="l">Gaps open</div></div>
              <div className="mock-kpi"><div className="n">2</div><div className="l">Untested reqs</div></div>
            </div>
            <div className="dist-bar">
              <div className="seg seg-covered" style={{ width: '60%' }} />
              <div className="seg seg-partial" style={{ width: '20%' }} />
              <div className="seg seg-missing" style={{ width: '20%' }} />
            </div>
            <div className="mock-row">
              <span className="badge cov-covered">covered</span>
              <span className="grow">
                <span className="t">REQ-001 · E-stop within 200 ms</span>
                <br /><span className="s">TEST-001 measured 142 ms · PASS</span>
              </span>
            </div>
            <div className="mock-row">
              <span className="badge cov-missing">missing</span>
              <span className="grow">
                <span className="t">REQ-005 · Noise ≤ 78 dB(A)</span>
                <br /><span className="s">No measurement on file — owner + due date set</span>
              </span>
            </div>
            <div className="mock-row">
              <span className="badge cov-partial">partial</span>
              <span className="grow">
                <span className="t">Annex III 1.1.9 · Authenticated updates</span>
                <br /><span className="s">Specified in REQ-008, not yet tested</span>
              </span>
            </div>
          </div>
        </div>
      </div>
      <p className="mock-caption">Synthetic demo data — the PackMaster PM-450 packaging machine.</p>
    </div>
  );
}

export default function Landing({ onTryDemo, onOpenApp, onDeltaCheck }: Props) {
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
        <div>
          <p className="landing-eyebrow">
            <Icon name="factory" size={14} /> For machinery OEMs and Tier-2 suppliers
          </p>
          <h1>
            Your technical file, <span className="accent-word">audit-ready</span> —
            without the ALM migration.
          </h1>
          <p className="tagline">
            EvidencePack turns scattered requirements, risk assessments and test reports
            into a traceable, citation-backed evidence pack for EU machinery compliance.
          </p>
          <p className="deadline">
            <Icon name="clock" size={18} />
            <span>
              The Machinery Regulation (EU) 2023/1230 applies from{' '}
              <strong>20 January 2027</strong>. If your evidence still lives in folders of
              PDFs and spreadsheets, now is the time to find the gaps — while they are
              still cheap to close.
            </span>
          </p>
          <div className="hero-actions">
            <button type="button" className="btn primary large" onClick={onDeltaCheck}>
              Free delta check <Icon name="arrow" size={17} />
            </button>
            <button type="button" className="btn large" onClick={onTryDemo}>
              Try the demo
            </button>
            <a className="btn large" href="#book">Book an evidence audit sprint</a>
          </div>
          <p className="muted small">
            Not sure what the new Regulation changes for your machine? The free
            delta check takes two minutes and ends with your route and gap list —
            no sign-up, answers stay in your browser.
          </p>
          <div className="hero-proof">
            <span><Icon name="check" size={15} /> Runs in your browser</span>
            <span><Icon name="check" size={15} /> No sign-up, no upload</span>
            <span><Icon name="check" size={15} /> Human sign-off before export</span>
          </div>
        </div>
        <ProductMock />
      </section>

      <div className="trust-strip" aria-label="Who EvidencePack is built for">
        <span><Icon name="factory" size={17} /> Machinery OEMs</span>
        <span><Icon name="truck" size={17} /> Tier-2 suppliers</span>
        <span><Icon name="puzzle" size={17} /> Partly completed machinery</span>
        <span><Icon name="shield" size={17} /> Connected machines</span>
      </div>

      <section className="landing-section">
        <p className="section-eyebrow">The problem</p>
        <h2>Evidence is scattered. Gaps surface too late.</h2>
        <p className="section-lede">
          Requirements in Word, tests in spreadsheets, risk assessment in a PDF nobody
          has opened since the last audit. Proving which requirement is verified by
          which test takes days of manual archaeology — and missing declarations,
          untested safety requirements or mismatched instructions are usually
          discovered by an auditor, a customer or a notified body, when fixing them
          is most expensive.
        </p>
        <div className="grid-3">
          {FEATURES.map((f) => (
            <article className="card feature-card" key={f.title}>
              <div className="feature-icon"><Icon name={f.icon} size={22} /></div>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-section" id="use-cases">
        <p className="section-eyebrow">Use cases</p>
        <h2>Built for the situations that actually trigger an audit</h2>
        <p className="section-lede">
          Six worked scenarios ship with the code in <code>docs/use-cases.md</code>,
          with ready-to-upload sample packs in <code>examples/</code>. Four of them:
        </p>
        <div className="grid-2">
          {USE_CASES.map((u) => (
            <article className="card usecase-card" key={u.title}>
              <div className="usecase-icon"><Icon name={u.icon} size={22} /></div>
              <p className="persona">{u.persona}</p>
              <h3>{u.title}</h3>
              <p>{u.body}</p>
              <p className="outcome"><strong>Outcome:</strong> {u.outcome}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-section">
        <p className="section-eyebrow">How it works</p>
        <h2>From folder of PDFs to signed evidence pack</h2>
        <div className="how-steps">
          {STEPS.map((s, i) => (
            <article className="card how-step" key={s.title}>
              <div className="step-num" aria-hidden="true">{i + 1}</div>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </article>
          ))}
        </div>
        <div className="actions-row">
          <button type="button" className="btn" onClick={onOpenApp}>
            Open the app <Icon name="arrow" size={15} />
          </button>
        </div>
      </section>

      <section className="landing-section" id="sprint">
        <p className="section-eyebrow">Done with you</p>
        <h2>The evidence audit sprint</h2>
        <p className="section-lede">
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


      <section className="landing-section" id="about">
        <p className="section-eyebrow">About the founder</p>
        <h2>Who's behind EvidencePack</h2>
        <div className="card about-card">
          <div className="about-head">
            <div className="about-monogram" aria-hidden="true">MM</div>
            <div>
              <h3>Mehrdad Moradi</h3>
              <p className="about-role">Freelance software &amp; AI engineer · Antwerp, Belgium</p>
            </div>
          </div>
          <p>
            Mehrdad builds software and AI for complex engineering systems — the
            kind where evidence has to hold up: requirements, models, tests and
            validation records that an assessor can trace. He holds a PhD in
            Applied Engineering from the University of Antwerp (AI/ML, simulation,
            MBSE and verification &amp; validation) and works as a researcher at
            imec. EvidencePack applies that background to a concrete problem:
            turning scattered machinery documentation into a technical file that
            survives audit scrutiny under the new Machinery Regulation.
          </p>
          <ul className="about-chips">
            <li>PhD Applied Engineering — University of Antwerp</li>
            <li>Researcher at imec</li>
            <li>15+ years R&amp;D: manufacturing, automotive, energy, semiconductors</li>
            <li>Model-based fault injection · digital twins · co-simulation</li>
            <li>Automated testing &amp; validation · LLM/agentic workflows</li>
            <li>10 publications, incl. the SoftBox 5G core paper</li>
          </ul>
          <div className="hero-actions about-actions">
            <a className="btn primary" href={`mailto:${CONTACT_EMAIL}`}>
              Email Mehrdad
            </a>
            <a className="btn" href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">
              <LinkedInIcon /> Connect on LinkedIn
            </a>
          </div>
        </div>
      </section>

      <section className="landing-section" id="pricing">
        <p className="section-eyebrow">Pricing</p>
        <h2>Fixed price first. Subscription when it earns its keep.</h2>
        <div className="grid-2">
          <article className="card price-card featured">
            <span className="price-tag">Start here</span>
            <h3>Evidence audit sprint</h3>
            <p className="price">€7,500–15,000</p>
            <p className="muted">
              Fixed price per product line, agreed before we start. Scope depends on
              document volume and number of variants. Typically two to four weeks
              from document handover.
            </p>
            <a className="btn primary" href="#book">Book a sprint</a>
          </article>
          <article className="card price-card">
            <h3>EvidencePack subscription</h3>
            <p className="price">€12,000–36,000 <small>/ year</small></p>
            <p className="muted">
              Per product line, after the sprint. Keep traceability and gap analysis
              current as documents change, instead of redoing the archaeology before
              every audit.
            </p>
            <button type="button" className="btn" onClick={onTryDemo}>Try the demo first</button>
          </article>
        </div>
      </section>

      <section className="landing-section">
        <p className="section-eyebrow">Questions</p>
        <h2>Frequently asked</h2>
        {FAQS.map((f) => (
          <details className="faq-item" key={f.q}>
            <summary>{f.q}</summary>
            <div className="faq-body"><p>{f.a}</p></div>
          </details>
        ))}
      </section>

      <section className="landing-section" id="book">
        <p className="section-eyebrow">Book</p>
        <h2>Book an evidence audit sprint</h2>
        <p className="section-lede">
          Tell us about your product line and we reply with scope, fixed price and
          earliest start. Prefer email? Write to{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>, or connect on{' '}
          <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">
            <LinkedInIcon size={14} /> LinkedIn
          </a>.
        </p>
        <div className="card">
          <div className="grid-2">
            <label>
              Your name
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Peeters" autoComplete="name" />
            </label>
            <label>
              Company
              <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Peeters Machines BV" autoComplete="organization" />
            </label>
          </div>
          <label>
            What should we look at?
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="One packaging line, documents in PDF/Word, audit expected in spring..."
            />
          </label>
          <a className="btn primary large" href={mailto}>
            Send booking request <Icon name="arrow" size={16} />
          </a>
          <p className="muted small">
            Opens your email client with the message pre-filled. Nothing is sent
            until you press send there.
          </p>
        </div>
      </section>

      <section className="cta-band">
        <h2>Find your gaps while they are still cheap to close</h2>
        <p>
          Start with the free delta check, load the synthetic demo, or upload your
          own documents — parsing stays in your browser. Two minutes to your
          route, gap list and first completeness score.
        </p>
        <div className="hero-actions">
          <button type="button" className="btn primary large" onClick={onDeltaCheck}>
            Free delta check <Icon name="arrow" size={17} />
          </button>
          <button type="button" className="btn large ghost-light" onClick={onTryDemo}>
            Try the demo
          </button>
          <button type="button" className="btn large ghost-light" onClick={onOpenApp}>
            Open the app
          </button>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="grow">
          <strong>EvidencePack</strong> — audit-ready technical files for EU machinery
          compliance. Working aid, not legal advice; AI outputs require qualified
          human review.
        </div>
        <div>
          Machinery Regulation (EU) 2023/1230<br />
          Applies 20 January 2027
        </div>
        <div>
          Contact: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a><br />
          <a className="footer-linkedin" href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">
            <LinkedInIcon size={14} /> Mehrdad Moradi on LinkedIn
          </a>
        </div>
      </footer>
    </div>
  );
}
