import { useEffect, useMemo, useState } from 'react';
import type { DocType, ExtractedItem, ReviewStatus, SourceDocument, View } from './types';
import { DEMO_DOCUMENTS } from './data/demo';
import { extractLocally } from './services/extract';
import { extractWithGemini, isGeminiConfigured } from './services/gemini';
import { completenessScore, evaluateChecklist, suggestLinks } from './services/analysis';
import Dashboard from './components/Dashboard';
import Documents from './components/Documents';
import ExtractionReview from './components/ExtractionReview';
import Traceability from './components/Traceability';
import Checklist from './components/Checklist';
import ExportPanel from './components/ExportPanel';
import Landing from './components/Landing';

const APP_VIEWS: View[] = [
  'dashboard', 'documents', 'extraction', 'traceability', 'checklist', 'export',
];

function viewFromHash(): View {
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (hash === '' || hash === 'landing') return 'landing';
  const candidate = hash.replace(/^app\/?/, '') as View;
  return APP_VIEWS.includes(candidate) ? candidate : 'landing';
}

const NAV: { view: View; label: string }[] = [
  { view: 'dashboard', label: 'Dashboard' },
  { view: 'documents', label: 'Documents' },
  { view: 'extraction', label: 'Extraction review' },
  { view: 'traceability', label: 'Traceability' },
  { view: 'checklist', label: 'Checklist & gaps' },
  { view: 'export', label: 'Export' },
];

export default function App() {
  const [view, setViewState] = useState<View>(() => viewFromHash());

  function setView(next: View) {
    setViewState(next);
    const hash = next === 'landing' ? '#/' : `#/app/${next}`;
    if (window.location.hash !== hash) window.location.hash = hash;
  }

  useEffect(() => {
    const onHashChange = () => setViewState(viewFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  const [documents, setDocuments] = useState<SourceDocument[]>([]);
  const [items, setItems] = useState<ExtractedItem[]>([]);
  const [links, setLinks] = useState<Record<string, string[]>>({});
  const [extracting, setExtracting] = useState(false);
  const [notice, setNotice] = useState<string>('');
  const geminiConfigured = isGeminiConfigured();

  const checklist = useMemo(() => evaluateChecklist(documents, items), [documents, items]);
  const score = useMemo(
    () => completenessScore(checklist, items.filter((i) => i.kind === 'requirement'), links, items),
    [checklist, items, links],
  );

  function loadDemo() {
    setDocuments(DEMO_DOCUMENTS);
    const extracted = extractLocally(DEMO_DOCUMENTS);
    setItems(extracted);
    setLinks(suggestLinks(extracted));
    setNotice('Demo dataset loaded and extracted locally. Review the items, then check traceability and gaps.');
    setView('dashboard');
  }

  async function runExtraction() {
    setExtracting(true);
    setNotice('');
    try {
      let extracted: ExtractedItem[];
      if (geminiConfigured) {
        try {
          extracted = await extractWithGemini(documents);
          setNotice(`Gemini extracted ${extracted.length} items. Please review each one.`);
        } catch {
          extracted = extractLocally(documents);
          setNotice('Gemini extraction failed; fell back to local extraction. Please review each item.');
        }
      } else {
        extracted = extractLocally(documents);
        setNotice(`Local extraction found ${extracted.length} items. Add a Gemini API key for AI extraction.`);
      }
      setItems(extracted);
      setLinks(suggestLinks(extracted));
      setView('extraction');
    } finally {
      setExtracting(false);
    }
  }

  function toggleLink(requirementId: string, evidenceId: string) {
    setLinks((prev) => {
      const current = prev[requirementId] ?? [];
      const next = current.includes(evidenceId)
        ? current.filter((id) => id !== evidenceId)
        : [...current, evidenceId];
      return { ...prev, [requirementId]: next };
    });
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand" onClick={() => setView('landing')}>
          <span className="brand-mark">EP</span>
          <span>EvidencePack</span>
        </div>
        <nav>
          <button
            className={view === 'landing' ? 'nav-btn active' : 'nav-btn'}
            onClick={() => setView('landing')}
          >
            Audit sprint
          </button>
          {NAV.map((n) => (
            <button
              key={n.view}
              className={view === n.view ? 'nav-btn active' : 'nav-btn'}
              onClick={() => setView(n.view)}
            >
              {n.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="container">
        {notice && view !== 'landing' && <p className="notice" role="status">{notice}</p>}

        {view === 'landing' && (
          <Landing onTryDemo={loadDemo} onOpenApp={() => setView('dashboard')} />
        )}
        {view === 'dashboard' && (
          <Dashboard
            documents={documents}
            items={items}
            checklist={checklist}
            score={score}
            geminiConfigured={geminiConfigured}
            onNavigate={setView}
            onLoadDemo={loadDemo}
          />
        )}
        {view === 'documents' && (
          <Documents
            documents={documents}
            onAdd={(docs) => setDocuments((prev) => [...prev, ...docs])}
            onRemove={(id) => setDocuments((prev) => prev.filter((d) => d.id !== id))}
            onRetag={(id, type: DocType) =>
              setDocuments((prev) => prev.map((d) => (d.id === id ? { ...d, type } : d)))
            }
            onLoadDemo={loadDemo}
            onExtract={runExtraction}
            extracting={extracting}
            geminiConfigured={geminiConfigured}
          />
        )}
        {view === 'extraction' && (
          <ExtractionReview
            items={items}
            onReview={(id, status: ReviewStatus) =>
              setItems((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)))
            }
            onEditTitle={(id, title) =>
              setItems((prev) => prev.map((i) => (i.id === id ? { ...i, title } : i)))
            }
          />
        )}
        {view === 'traceability' && (
          <Traceability items={items} links={links} onToggleLink={toggleLink} />
        )}
        {view === 'checklist' && <Checklist checklist={checklist} score={score} />}
        {view === 'export' && (
          <ExportPanel
            documents={documents}
            items={items}
            links={links}
            checklist={checklist}
            score={score}
          />
        )}
      </main>

      <footer className="footer">
        EvidencePack MVP — working aid for technical-file preparation. Not legal advice.
        AI outputs require qualified human review before use in a conformity assessment.
      </footer>
    </div>
  );
}
