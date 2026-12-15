import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  ChecklistOverride, DocType, ExtractedItem, ProjectState, ReviewStatus,
  SourceDocument, View,
} from './types';
import { uid } from './types';
import {
  DEMO_CYBER, DEMO_DOC_DRAFT, DEMO_DOCUMENTS, DEMO_EHSR, DEMO_LANGUAGES,
  DEMO_RISKS, DEMO_SOFTWARE,
} from './data/demo';
import { DEMO_DELTA_ANSWERS } from './services/delta';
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
import DeltaCheck from './components/DeltaCheck';
import Languages from './components/Languages';
import Cloud from './components/Cloud';
import { isCloudConfigured } from './services/api';
import Icon, { BrandMark, ScoreRing } from './components/icons';
import type { IconName } from './components/icons';

/** Cloud mode exists only when VITE_API_URL was set at build time. */
const CLOUD_CONFIGURED = isCloudConfigured();

const APP_VIEWS: View[] = [
  'dashboard', 'documents', 'extraction', 'traceability', 'checklist',
  'risk', 'standards', 'gaps', 'declaration', 'activity', 'export',
  'delta', 'languages',
  ...(CLOUD_CONFIGURED ? ['cloud' as View] : []),
];

function viewFromHash(): View {
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (hash === '' || hash === 'landing') return 'landing';
  const candidate = hash.replace(/^app\/?/, '') as View;
  return APP_VIEWS.includes(candidate) ? candidate : 'landing';
}

interface NavItem { view: View; label: string; icon: IconName }
const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Overview',
    items: [
      { view: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
      { view: 'delta', label: 'Free delta check', icon: 'route' },
      { view: 'gaps', label: 'Gap dashboard', icon: 'gaps' },
    ],
  },
  {
    label: 'Evidence',
    items: [
      { view: 'documents', label: 'Documents', icon: 'documents' },
      { view: 'extraction', label: 'Extraction review', icon: 'extraction' },
      { view: 'traceability', label: 'Traceability', icon: 'traceability' },
    ],
  },
  {
    label: 'Compliance',
    items: [
      { view: 'checklist', label: 'Annex IV checklist', icon: 'checklist' },
      { view: 'risk', label: 'Risk register', icon: 'risk' },
      { view: 'standards', label: 'Standards', icon: 'standards' },
      { view: 'declaration', label: 'DoC draft', icon: 'declaration' },
      { view: 'languages', label: 'Languages & instructions', icon: 'languages' },
    ],
  },
  {
    label: 'Project',
    items: [
      { view: 'export', label: 'Export pack', icon: 'export' },
      { view: 'activity', label: 'Activity & snapshots', icon: 'activity' },
      ...(CLOUD_CONFIGURED
        ? [{ view: 'cloud' as View, label: 'Cloud workspace', icon: 'cloud' as IconName }]
        : []),
    ],
  },
];
const VIEW_LABELS: Record<View, string> = {
  landing: 'Audit sprint', dashboard: 'Dashboard', documents: 'Documents',
  extraction: 'Extraction review', traceability: 'Traceability',
  checklist: 'Annex IV checklist', risk: 'Risk register',
  standards: 'Standards register', gaps: 'Gap dashboard',
  declaration: 'Declaration of Conformity draft',
  activity: 'Activity & snapshots', export: 'Export evidence pack',
  delta: 'Free delta check', languages: 'Languages & instructions',
  cloud: 'Cloud workspace',
};

export default function App() {
  const [view, setViewState] = useState<View>(() => viewFromHash());
  const [project, setProject] = useState<ProjectState>(() => emptyProject());
  const [hydrated, setHydrated] = useState(false);
  const [savedNote, setSavedNote] = useState('not saved yet.');
  const [extracting, setExtracting] = useState(false);
  const [notice, setNotice] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const geminiConfigured = isGeminiConfigured();
  const logQueue = useRef<Promise<void>>(Promise.resolve());
  const projectRef = useRef(project);
  projectRef.current = project;

  function setView(next: View) {
    setViewState(next);
    setSidebarOpen(false);
    const hash = next === 'landing' ? '#/' : `#/app/${next}`;
    if (window.location.hash !== hash) window.location.hash = hash;
  }

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 7000);
    return () => clearTimeout(t);
  }, [notice]);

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
      delta: { answers: DEMO_DELTA_ANSWERS, completedAt: '', importedDeltaIds: [] },
      customGaps: [],
      languages: DEMO_LANGUAGES,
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

  const pendingCount = project.items.filter((i) => i.status === 'pending').length;
  const navBadges: Partial<Record<View, { count: number; alert?: boolean }>> = {
    documents: { count: project.documents.length },
    extraction: { count: pendingCount, alert: pendingCount > 0 },
    gaps: { count: counts.checklistGaps, alert: counts.checklistGaps > 0 },
    traceability: { count: counts.suspectLinks, alert: counts.suspectLinks > 0 },
    risk: { count: project.risks.length },
    standards: { count: project.standards.length },
  };

  function exportProjectFile() {
    downloadText('evidencepack-project.json', JSON.stringify(project, null, 2), 'application/json');
    log('project-exported', 'Project file (JSON) downloaded');
  }

  function newProject() {
    if (!window.confirm('Start a new empty project? Export the current project file first if you need it.')) return;
    const actor = project.actor;
    setProject({ ...emptyProject(), actor });
    clearProject();
    setNotice('New empty project started.');
    setView('dashboard');
  }

  function closeProjectMenu(e: React.SyntheticEvent) {
    e.currentTarget.closest('details')?.removeAttribute('open');
  }

  const toast = notice && view !== 'landing' ? (
    <div className="toast" role="status">
      <Icon name="check" size={18} className="toast-icon" />
      <span>{notice}</span>
      <button type="button" aria-label="Dismiss notification" onClick={() => setNotice('')}>
        <Icon name="close" size={16} />
      </button>
    </div>
  ) : null;

  if (view === 'landing') {
    return (
      <div className="app">
        <header className="topbar">
          <button type="button" className="brand" onClick={() => setView('landing')} aria-label="EvidencePack home">
            <BrandMark size={32} />
            <span>EvidencePack</span>
          </button>
          <nav aria-label="Landing">
            <a className="nav-btn" href="#use-cases" style={{ textDecoration: 'none' }}>Use cases</a>
            <a className="nav-btn" href="#pricing" style={{ textDecoration: 'none' }}>Pricing</a>
            <a className="nav-btn" href="#about" style={{ textDecoration: 'none' }}>About</a>
            <button type="button" className="nav-btn" onClick={() => setView('delta')}>Free delta check</button>
            <button type="button" className="nav-btn" onClick={() => setView('dashboard')}>Open the app</button>
            <button type="button" className="nav-btn cta" onClick={loadDemo}>Try the demo</button>
          </nav>
        </header>
        <main className="container wide">
          <Landing onTryDemo={loadDemo} onOpenApp={() => setView('dashboard')} onDeltaCheck={() => setView('delta')} />
        </main>
        <footer className="footer">
          EvidencePack MVP — working aid for technical-file preparation. Not legal advice.
          AI outputs require qualified human review before use in a conformity assessment.
        </footer>
        {toast}
      </div>
    );
  }

  return (
    <div className="app">
      <div className="shell">
        {sidebarOpen && (
          <button type="button" className="sidebar-scrim" aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)} />
        )}
        <aside className={`sidebar${sidebarOpen ? ' open' : ''}`} aria-label="Application">
          <button type="button" className="sidebar-brand" onClick={() => setView('landing')}>
            <BrandMark size={36} />
            <span>
              <span className="brand-name">EvidencePack</span>
              <span className="brand-sub" style={{ display: 'block' }}>Technical file copilot</span>
            </span>
          </button>
          <div className="sidebar-score">
            <ScoreRing score={score} size={62} stroke={7} dark />
            <div className="score-meta">
              <strong>Completeness</strong>
              <span>
                {counts.checklistSatisfied} of {checklist.length} Annex IV points satisfied
                {counts.checklistGaps > 0 ? ` · ${counts.checklistGaps} gap${counts.checklistGaps === 1 ? '' : 's'}` : ''}
              </span>
            </div>
          </div>
          <nav aria-label="Primary">
            {NAV_GROUPS.map((group) => (
              <div className="nav-group" key={group.label}>
                <p className="nav-group-label">{group.label}</p>
                {group.items.map((n) => {
                  const badge = navBadges[n.view];
                  return (
                    <button
                      key={n.view}
                      type="button"
                      className={view === n.view ? 'nav-item active' : 'nav-item'}
                      aria-current={view === n.view ? 'page' : undefined}
                      onClick={() => setView(n.view)}
                    >
                      <Icon name={n.icon} size={18} />
                      {n.label}
                      {badge && badge.count > 0 && (
                        <span className={`nav-badge${badge.alert ? ' alert' : ''}`}>{badge.count}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
            <div className="nav-group">
              <p className="nav-group-label">Offer</p>
              <button type="button" className="nav-item" onClick={() => setView('landing')}>
                <Icon name="landing" size={18} />
                Audit sprint
              </button>
            </div>
          </nav>
          <div className="sidebar-foot">
            <span className="saved-dot">●</span> Auto-saves in this browser — {savedNote}
            <br />
            {geminiConfigured ? 'Gemini extraction enabled' : 'Demo mode: local extraction, no API key'}
          </div>
        </aside>

        <div className="main-column">
          <div className="app-topstrip">
            <button type="button" className="menu-btn" aria-label="Open navigation"
              aria-expanded={sidebarOpen} onClick={() => setSidebarOpen(true)}>
              <Icon name="menu" size={20} />
            </button>
            <span className="crumb">EvidencePack&nbsp;/&nbsp;<strong>{VIEW_LABELS[view]}</strong></span>
            <span className="spacer" />
            <span className={`mode-badge ${geminiConfigured ? 'gemini' : 'demo'}`}>
              {geminiConfigured ? 'Gemini extraction' : 'Local demo mode'}
            </span>
            <details className="project-menu">
              <summary aria-haspopup="menu">
                <Icon name="folder" size={16} /> Project
              </summary>
              <div className="project-menu-panel" role="menu">
                <button type="button" role="menuitem" onClick={(e) => { closeProjectMenu(e); loadDemo(); }}>
                  <Icon name="extraction" size={16} /> Load demo dataset
                </button>
                <button type="button" role="menuitem" onClick={(e) => { closeProjectMenu(e); exportProjectFile(); }}>
                  <Icon name="export" size={16} /> Export project file (JSON)
                </button>
                <label role="menuitem">
                  <Icon name="documents" size={16} /> Import project file
                  <input
                    type="file" accept=".json,application/json" hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void importProjectFile(f);
                      e.target.value = '';
                    }}
                  />
                </label>
                <hr />
                <button type="button" role="menuitem" className="danger-item" onClick={(e) => { closeProjectMenu(e); newProject(); }}>
                  <Icon name="refresh" size={16} /> New empty project
                </button>
                <p className="menu-note">Work is stored only in this browser (IndexedDB).</p>
              </div>
            </details>
          </div>

          <main className="container">
            <div className="view">
        {view === 'dashboard' && (
          <Dashboard
            documents={project.documents}
            items={project.items}
            checklist={checklist}
            score={score}
            geminiConfigured={geminiConfigured}
            onNavigate={setView}
            onLoadDemo={loadDemo}
            links={project.links}
            suspectLinks={project.suspectLinks}
            risks={project.risks}
            activity={project.activity}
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
            onNavigate={setView}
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
            onNavigate={setView}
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
            customGaps={project.customGaps}
            onRemoveCustomGap={(id) => {
              patch({
                customGaps: project.customGaps.filter((g) => g.id !== id),
                delta: {
                  ...project.delta,
                  importedDeltaIds: project.delta.importedDeltaIds
                    .filter((d) => `gap-delta-${d}` !== id),
                },
              });
              log('gap-removed', id);
            }}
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
            onExportProject={exportProjectFile}
            onImportProject={importProjectFile}
            onNewProject={newProject}
            savedNote={savedNote}
          />
        )}
        {view === 'delta' && (
          <DeltaCheck
            delta={project.delta}
            onChange={(delta, logDetail) => {
              patch({ delta });
              if (logDetail) log('delta-check', logDetail);
            }}
            onImportGaps={(gaps) => {
              const existing = new Set(project.customGaps.map((g) => g.id));
              patch({ customGaps: [...project.customGaps, ...gaps.filter((g) => !existing.has(g.id))] });
              setNotice(`${gaps.length} delta item(s) added to the gap dashboard.`);
            }}
            onNavigate={setView}
          />
        )}
        {view === 'languages' && (
          <Languages
            state={project.languages}
            risks={project.risks}
            machineLabel={project.docDraft.model}
            onChange={(languages, logDetail) => {
              patch({ languages });
              if (logDetail) log('languages', logDetail);
            }}
            onNavigate={setView}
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
        {view === 'cloud' && CLOUD_CONFIGURED && (
          <Cloud
            project={project}
            onReplaceProject={(next) => setProject(normaliseProject(next))}
            onNotice={setNotice}
            onLog={log}
          />
        )}
            </div>
          </main>

          <footer className="footer">
        EvidencePack MVP — working aid for technical-file preparation. Not legal advice.
            AI outputs require qualified human review before use in a conformity assessment.
          </footer>
        </div>
      </div>
      {toast}
    </div>
  );
}
