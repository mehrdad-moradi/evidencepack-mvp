import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  ChecklistOverride, DocType, ExtractedItem, ProjectState, ReviewStatus,
  SourceDocument, View,
} from './types';
import { uid } from './types';
import {
  DEMO_CYBER, DEMO_DOC_DRAFT, DEMO_DOCUMENTS, DEMO_EHSR, DEMO_RISKS, DEMO_SOFTWARE,
} from './data/demo';
import { EXAMPLE_STANDARDS } from './data/checklist';
import { extractLocally } from './services/extract';
import { extractWithGemini, isGeminiConfigured } from './services/gemini';
import { completenessScore, evaluateChecklist, suggestLinks } from './services/analysis';
import {
  clearProject, emptyProject, loadProject, normaliseProject, saveProject,
} from './services/storage';
import { makeEntry } from './services/activity';
import { downloadText } from './services/csv';
import Dashboard from './components/Dashboard';
import Documents from './components/Documents';
import ExtractionReview from './components/ExtractionReview';
import Traceability from './components/Traceability';
import Checklist from './components/Checklist';
import RiskRegister from './components/RiskRegister';
import Standards from './components/Standards';
import Gaps from './components/Gaps';
import Declaration from './components/Declaration';
import Activity from './components/Activity';
import ExportPanel from './components/ExportPanel';
import Landing from './components/Landing';

const APP_VIEWS: View[] = [
  'dashboard', 'documents', 'extraction', 'traceability', 'checklist',
  'risk', 'standards', 'gaps', 'declaration', 'activity', 'export',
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
  { view: 'extraction', label: 'Extraction' },
  { view: 'traceability', label: 'Traceability' },
  { view: 'checklist', label: 'Checklist' },
  { view: 'risk', label: 'Risk register' },
  { view: 'standards', label: 'Standards' },
  { view: 'gaps', label: 'Gaps' },
  { view: 'declaration', label: 'DoC draft' },
  { view: 'activity', label: 'Activity' },
  { view: 'export', label: 'Export' },
];

export default function App() {
  const [view, setViewState] = useState<View>(() => viewFromHash());
  const [project, setProject] = useState<ProjectState>(() => emptyProject());
  const [hydrated, setHydrated] = useState(false);
  const [savedNote, setSavedNote] = useState('not saved yet.');
  const [extracting, setExtracting] = useState(false);
  const [notice, setNotice] = useState('');
  const geminiConfigured = isGeminiConfigured();
  const logQueue = useRef<Promise<void>>(Promise.resolve());
  const projectRef = useRef(project);
  projectRef.current = project;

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

  // Restore persisted project, then auto-save on every change.
  useEffect(() => {
    let cancelled = false;
    loadProject().then((saved) => {
      if (cancelled) return;
      if (saved && (saved.documents.length > 0 || saved.activity.length > 0)) {
        setProject(saved);
        setNotice('Restored your saved project from this browser.');
      }
      setHydrated(true);
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const t = setTimeout(() => {
      saveProject(project).then(() =>
        setSavedNote(`last saved ${new Date().toLocaleTimeString()}.`));
    }, 400);
    return () => clearTimeout(t);
  }, [project, hydrated]);

  const checklist = useMemo(
    () => evaluateChecklist(project.documents, project.items, {
      partB: project.partB, overrides: project.checklistOverrides,
      risks: project.risks, standards: project.standards, ehsr: project.ehsr,
      cyber: project.cyber, software: project.software,
    }),
    [project],
  );
  const score = useMemo(
    () => completenessScore(
      checklist,
      project.items.filter((i) => i.kind === 'requirement'),
      project.links, project.items,
    ),
    [checklist, project],
  );

  const counts = useMemo(() => ({
    documents: project.documents.length,
    requirements: project.items.filter((i) => i.kind === 'requirement' && i.status !== 'rejected').length,
    hazards: project.items.filter((i) => i.kind === 'hazard' && i.status !== 'rejected').length,
    evidence: project.items.filter((i) => i.kind === 'evidence' && i.status !== 'rejected').length,
    riskRows: project.risks.length,
    standards: project.standards.length,
    checklistSatisfied: checklist.filter((c) => c.status === 'covered').length,
    checklistGaps: checklist.filter((c) => c.status !== 'covered').length,
    suspectLinks: project.suspectLinks.length,
  }), [project, checklist]);

  /** Append a hash-chained log entry (serialised to keep the chain ordered). */
  function log(action: string, detail: string) {
    logQueue.current = logQueue.current.then(async () => {
      const prev = projectRef.current.activity[projectRef.current.activity.length - 1];
      const entry = await makeEntry(prev, projectRef.current.actor || 'Reviewer', action, detail);
      setProject((p) => ({ ...p, activity: [...p.activity, entry] }));
    });
  }

  function patch(partial: Partial<ProjectState>) {
    setProject((p) => ({ ...p, ...partial }));
  }

  function loadDemo() {
    const extracted = extractLocally(DEMO_DOCUMENTS);
    setProject((p) => ({
      ...emptyProject(),
      actor: p.actor,
      documents: DEMO_DOCUMENTS,
      items: extracted,
      links: suggestLinks(extracted),
      risks: DEMO_RISKS,
      standards: EXAMPLE_STANDARDS,
      ehsr: DEMO_EHSR,
      cyber: DEMO_CYBER,
      software: DEMO_SOFTWARE,
      docDraft: DEMO_DOC_DRAFT,
      activity: p.activity,
      snapshots: p.snapshots,
    }));
    log('demo-loaded', 'Demo dataset loaded (PackMaster PM-450, synthetic)');
    setNotice('Demo dataset loaded: documents, risk register, EHSR/cyber sections, standards and DoC draft are pre-filled with deliberate gaps.');
    setView('dashboard');
  }

  async function runExtraction() {
    setExtracting(true);
    setNotice('');
    try {
      let extracted: ExtractedItem[];
      if (geminiConfigured) {
        try {
          extracted = await extractWithGemini(project.documents);
          setNotice(`Gemini extracted ${extracted.length} items. Please review each one.`);
        } catch {
          extracted = extractLocally(project.documents);
          setNotice('Gemini extraction failed; fell back to local extraction. Please review each item.');
        }
      } else {
        extracted = extractLocally(project.documents);
        setNotice(`Local extraction found ${extracted.length} items. Add a Gemini API key for AI extraction.`);
      }
      patch({ items: extracted, links: suggestLinks(extracted), suspectLinks: [] });
      log('extraction', `Extracted ${extracted.length} items from ${project.documents.length} document(s)`);
      setView('extraction');
    } finally {
      setExtracting(false);
    }
  }

  function toggleLink(requirementId: string, evidenceId: string) {
    const current = project.links[requirementId] ?? [];
    const adding = !current.includes(evidenceId);
    patch({
      links: {
        ...project.links,
        [requirementId]: adding
          ? [...current, evidenceId]
          : current.filter((id) => id !== evidenceId),
      },
      suspectLinks: project.suspectLinks.filter((k) => k !== `${requirementId}:${evidenceId}`),
    });
    log('trace-link', `${adding ? 'Linked' : 'Unlinked'} evidence ${evidenceId} ${adding ? 'to' : 'from'} requirement ${requirementId}`);
  }

  /** Editing a linked item marks its trace links suspect until re-confirmed. */
  function editItem(id: string, field: 'title' | 'detail', value: string) {
    const item = project.items.find((i) => i.id === id);
    const suspect = new Set(project.suspectLinks);
    for (const [reqId, evIds] of Object.entries(project.links)) {
      for (const evId of evIds) {
        if (reqId === id || evId === id) suspect.add(`${reqId}:${evId}`);
      }
    }
    patch({
      items: project.items.map((i) => (i.id === id ? { ...i, [field]: value } : i)),
      suspectLinks: [...suspect],
    });
    log('item-edited', `${item?.refId ?? id} ${field} edited; ${suspect.size} suspect link(s)`);
  }

  function reviewItem(id: string, status: ReviewStatus) {
    const item = project.items.find((i) => i.id === id);
    patch({ items: project.items.map((i) => (i.id === id ? { ...i, status } : i)) });
    log(`extraction-${status}`, `${item?.refId ?? id} (${item?.kind ?? ''}) marked ${status}`);
  }

  function addDocuments(docs: SourceDocument[]) {
    patch({ documents: [...project.documents, ...docs] });
    for (const d of docs) log('document-added', `${d.name} (${d.type})`);
  }

  async function importProjectFile(file: File) {
    try {
      const parsed = normaliseProject(JSON.parse(await file.text()));
      setProject(parsed);
      setNotice(`Imported project from ${file.name}.`);
      log('project-imported', file.name);
    } catch {
      setNotice(`Could not import ${file.name} — not a valid EvidencePack project file.`);
    }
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
            documents={project.documents}
            items={project.items}
            checklist={checklist}
            score={score}
            geminiConfigured={geminiConfigured}
            onNavigate={setView}
            onLoadDemo={loadDemo}
          />
        )}
        {view === 'documents' && (
          <Documents
            documents={project.documents}
            onAdd={addDocuments}
            onRemove={(id) => {
              const doc = project.documents.find((d) => d.id === id);
              patch({ documents: project.documents.filter((d) => d.id !== id) });
              log('document-removed', doc?.name ?? id);
            }}
            onRetag={(id, type: DocType) =>
              patch({ documents: project.documents.map((d) => (d.id === id ? { ...d, type } : d)) })}
            onLoadDemo={loadDemo}
            onExtract={runExtraction}
            extracting={extracting}
            geminiConfigured={geminiConfigured}
            onImportRequirements={(items, sourceName) => {
              patch({ items: [...project.items, ...items] });
              log('requirements-imported', `${items.length} requirement(s) from ${sourceName}`);
              setNotice(`Imported ${items.length} requirement(s) from ${sourceName}.`);
              setView('extraction');
            }}
          />
        )}
        {view === 'extraction' && (
          <ExtractionReview
            items={project.items}
            onReview={reviewItem}
            onEditTitle={(id, title) => editItem(id, 'title', title)}
            onEditDetail={(id, detail) => editItem(id, 'detail', detail)}
          />
        )}
        {view === 'traceability' && (
          <Traceability
            items={project.items}
            links={project.links}
            suspectLinks={project.suspectLinks}
            onToggleLink={toggleLink}
            onConfirmSuspect={(reqId, evId) => {
              patch({ suspectLinks: project.suspectLinks.filter((k) => k !== `${reqId}:${evId}`) });
              log('suspect-link-confirmed', `${reqId} : ${evId}`);
            }}
          />
        )}
        {view === 'checklist' && (
          <Checklist
            checklist={checklist}
            score={score}
            partB={project.partB}
            onTogglePartB={(on) => { patch({ partB: on }); log('checklist-partb', `Annex IV Part B ${on ? 'enabled' : 'disabled'}`); }}
            overrides={project.checklistOverrides}
            onOverride={(id, value: ChecklistOverride) => {
              patch({ checklistOverrides: { ...project.checklistOverrides, [id]: value } });
              log('checklist-change', `${id} set to ${value}`);
            }}
            ehsr={project.ehsr}
            onEhsr={(id, entry) => patch({ ehsr: { ...project.ehsr, [id]: entry } })}
            cyber={project.cyber}
            onCyber={(id, entry) => {
              patch({ cyber: { ...project.cyber, [id]: entry } });
              log('cyber-change', `${id} set to ${entry.status}`);
            }}
            software={project.software}
            onSoftware={(software) => patch({ software })}
          />
        )}
        {view === 'risk' && (
          <RiskRegister
            risks={project.risks}
            hazards={project.items.filter((i) => i.kind === 'hazard' && i.status !== 'rejected')}
            onChange={(risks, logDetail) => {
              patch({ risks });
              if (logDetail) log('risk-register', logDetail);
            }}
          />
        )}
        {view === 'standards' && (
          <Standards
            standards={project.standards}
            onChange={(standards, logDetail) => {
              patch({ standards });
              if (logDetail) log('standards', logDetail);
            }}
          />
        )}
        {view === 'gaps' && (
          <Gaps
            checklist={checklist}
            items={project.items}
            links={project.links}
            risks={project.risks}
            standards={project.standards}
            gapMeta={project.gapMeta}
            onGapMeta={(id, meta) => patch({ gapMeta: { ...project.gapMeta, [id]: meta } })}
            score={score}
            onNavigate={setView}
          />
        )}
        {view === 'declaration' && (
          <Declaration draft={project.docDraft} onChange={(docDraft) => patch({ docDraft })} />
        )}
        {view === 'activity' && (
          <Activity
            activity={project.activity}
            snapshots={project.snapshots}
            currentCounts={counts}
            currentScore={score}
            actor={project.actor}
            onActor={(actor) => patch({ actor })}
            onSnapshot={(name) => {
              patch({
                snapshots: [...project.snapshots, {
                  id: uid('snap'), name, timestamp: new Date().toISOString(),
                  score, counts,
                  checklistStatuses: Object.fromEntries(checklist.map((c) => [c.definition.id, c.status])),
                }],
              });
              log('snapshot', name);
            }}
            onExportProject={() => {
              downloadText('evidencepack-project.json', JSON.stringify(project, null, 2), 'application/json');
              log('project-exported', 'Project file (JSON) downloaded');
            }}
            onImportProject={importProjectFile}
            onNewProject={() => {
              const actor = project.actor;
              setProject({ ...emptyProject(), actor });
              clearProject();
              setNotice('New empty project started.');
            }}
            savedNote={savedNote}
          />
        )}
        {view === 'export' && (
          <ExportPanel
            documents={project.documents}
            items={project.items}
            links={project.links}
            suspectLinks={project.suspectLinks}
            checklist={checklist}
            score={score}
            risks={project.risks}
            standards={project.standards}
            ehsr={project.ehsr}
            cyber={project.cyber}
            software={project.software}
            activity={project.activity}
            docDraft={project.docDraft}
            onExported={(what, signOffName) => log('export-signoff', `${what} signed off by ${signOffName}`)}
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
