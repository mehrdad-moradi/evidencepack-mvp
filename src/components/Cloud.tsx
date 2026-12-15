import { useEffect, useRef, useState } from 'react';
import type { ProjectState } from '../types';

/** Supplier evidence document types (backend contract enum). */
type EvidenceDocType = 'doi' | 'doc' | 'test-report' | 'other';
const EVIDENCE_DOC_LABELS: Record<EvidenceDocType, string> = {
  doi: 'Declaration of incorporation (DoI)',
  doc: 'EU declaration of conformity (DoC)',
  'test-report': 'Test report',
  other: 'Other evidence',
};
import { normaliseProject } from '../services/storage';
import {
  ApiError, cloudApiBase, createEvidenceRequest, createProject,
  createShareLink, deleteShareLink, errorMessage, fetchMe, getProject,
  hasStoredSession, listAlerts, listEvidenceRequests, listProjects,
  listShareLinks, login, markAlertRead, patchEvidenceRequest,
  putProjectState, register, resolveApiUrl, signOut,
} from '../services/api';
import type {
  ApiOrg, ApiUser, CloudAlert, CloudProjectSummary, EvidenceRequest,
  ShareLink,
} from '../services/api';
import Icon from './icons';

/**
 * Optional cloud workspace. Only rendered when VITE_API_URL is configured
 * (see App.tsx); local/demo mode never mounts this view.
 *
 * Sync model is deliberately explicit: the browser project (IndexedDB) stays
 * the working copy until the user pushes it to, or pulls it from, the cloud.
 * Push/pull are last-write-wins; the server snapshots the previous version.
 */

interface Props {
  project: ProjectState;
  onReplaceProject: (project: ProjectState) => void;
  onNotice: (message: string) => void;
  onLog: (action: string, detail: string) => void;
}

interface CloudMeta {
  version: number;
  locked: boolean;
  updatedAt: string;
}

const SELECTION_KEY = 'evidencepack.cloud.selection';

function loadSelection(): { orgId?: string; projectId?: string } {
  try {
    return JSON.parse(window.localStorage.getItem(SELECTION_KEY) ?? '{}') as {
      orgId?: string; projectId?: string;
    };
  } catch { return {}; }
}
function saveSelection(orgId: string, projectId: string) {
  try {
    window.localStorage.setItem(SELECTION_KEY, JSON.stringify({ orgId, projectId }));
  } catch { /* ignore */ }
}
function clearSelection() {
  try { window.localStorage.removeItem(SELECTION_KEY); } catch { /* ignore */ }
}

function fmtDateTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}
function fmtDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString();
}

function statusPillClass(status: string): string {
  switch (status.toLowerCase()) {
    case 'accepted': case 'approved': case 'done': return 'badge st-good';
    case 'rejected': case 'overdue': case 'expired': return 'badge st-bad';
    case 'uploaded': case 'submitted': case 'received': return 'badge st-info';
    default: return 'badge st-warn';
  }
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}

export default function Cloud(p: Props) {
  const [phase, setPhase] = useState<'checking' | 'signed-out' | 'signed-in'>('checking');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [user, setUser] = useState<ApiUser | null>(null);
  const [orgs, setOrgs] = useState<ApiOrg[]>([]);
  const [orgId, setOrgId] = useState('');
  const [projects, setProjects] = useState<CloudProjectSummary[]>([]);
  const [projectId, setProjectId] = useState('');
  const [meta, setMeta] = useState<CloudMeta | null>(null);
  const [lastSync, setLastSync] = useState('');
  const [conflict, setConflict] = useState(false);
  const [evidence, setEvidence] = useState<EvidenceRequest[]>([]);
  const [shareLinks, setShareLinks] = useState<ShareLink[]>([]);
  const [alerts, setAlerts] = useState<CloudAlert[]>([]);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState('');

  // Auth form
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [orgName, setOrgName] = useState('');
  // Create-project / evidence / share forms
  const [newProjectName, setNewProjectName] = useState('');
  const [ev, setEv] = useState({
    component: '', docType: 'test-report' as EvidenceDocType,
    supplierName: '', supplierEmail: '', dueDate: '',
  });
  const [shareLabel, setShareLabel] = useState('');
  const [shareDays, setShareDays] = useState('30');

  const started = useRef(false);
  const loadGen = useRef(0);

  const org = orgs.find((o) => o.id === orgId);
  const cloudProject = projects.find((pr) => pr.id === projectId);
  const locked = meta?.locked ?? cloudProject?.locked ?? false;

  function setBusyKey(key: string, on: boolean) {
    setBusy((b) => ({ ...b, [key]: on }));
  }

  /** Surface an error; a 401 (after the client's refresh retry) signs out. */
  function handleError(err: unknown) {
    setError(errorMessage(err));
    if (err instanceof ApiError && err.status === 401) {
      resetWorkspace();
      setPhase('signed-out');
    }
  }

  function resetWorkspace() {
    loadGen.current += 1;
    setUser(null); setOrgs([]); setOrgId('');
    setProjects([]); setProjectId(''); setMeta(null);
    setEvidence([]); setShareLinks([]); setAlerts([]);
    setLastSync(''); setConflict(false);
  }

  /* ---------------------------------------------------------- data loads */

  async function loadProjectMeta(id: string, gen: number) {
    try {
      const full = await getProject(id);
      if (loadGen.current !== gen) return;
      setMeta({ version: full.version, locked: Boolean(full.locked), updatedAt: full.updatedAt });
      setProjects((list) => list.map((pr) => (pr.id === id
        ? { ...pr, name: full.name, version: full.version, locked: full.locked, updatedAt: full.updatedAt }
        : pr)));
    } catch (err) {
      if (loadGen.current === gen) handleError(err);
    }
  }

  async function loadShareLinks(id: string, gen: number) {
    setBusyKey('share-list', true);
    try {
      const links = await listShareLinks(id);
      if (loadGen.current === gen) setShareLinks(links);
    } catch (err) {
      if (loadGen.current === gen) handleError(err);
    } finally {
      setBusyKey('share-list', false);
    }
  }

  function selectProject(id: string, forOrgId: string, list: CloudProjectSummary[]) {
    const gen = ++loadGen.current;
    setProjectId(id);
    setMeta(null);
    setShareLinks([]);
    setConflict(false);
    saveSelection(forOrgId, id);
    const summary = list.find((pr) => pr.id === id);
    if (summary && summary.version !== undefined) {
      setMeta({
        version: summary.version,
        locked: Boolean(summary.locked),
        updatedAt: summary.updatedAt ?? '',
      });
    }
    if (id) {
      void loadProjectMeta(id, gen);
      void loadShareLinks(id, gen);
    }
  }

  async function loadOrgData(forOrgId: string, restoreProjectId?: string) {
    const gen = ++loadGen.current;
    setBusyKey('org', true);
    const [projectsRes, evidenceRes, alertsRes] = await Promise.allSettled([
      listProjects(forOrgId),
      listEvidenceRequests(forOrgId),
      listAlerts(forOrgId),
    ]);
    setBusyKey('org', false);
    if (loadGen.current !== gen) return;

    const failures = [projectsRes, evidenceRes, alertsRes]
      .filter((r): r is PromiseRejectedResult => r.status === 'rejected');
    if (failures.length > 0) handleError(failures[0].reason);

    const projectList = projectsRes.status === 'fulfilled' ? projectsRes.value : [];
    setProjects(projectList);
    setEvidence(evidenceRes.status === 'fulfilled' ? evidenceRes.value : []);
    setAlerts(alertsRes.status === 'fulfilled' ? alertsRes.value : []);

    const restore = restoreProjectId && projectList.some((pr) => pr.id === restoreProjectId)
      ? restoreProjectId
      : '';
    if (restore) {
      selectProject(restore, forOrgId, projectList);
    } else {
      setProjectId('');
      setMeta(null);
      setShareLinks([]);
      saveSelection(forOrgId, '');
    }
  }

  function enterWorkspace(meUser: ApiUser, meOrgs: ApiOrg[]) {
    setUser(meUser);
    setOrgs(meOrgs);
    setPhase('signed-in');
    const saved = loadSelection();
    const chosen = meOrgs.find((o) => o.id === saved.orgId) ?? meOrgs[0];
    if (chosen) {
      setOrgId(chosen.id);
      void loadOrgData(chosen.id, saved.projectId);
    } else {
      setError('Your account is not a member of any organisation yet.');
    }
  }

  // Restore a stored session on first mount.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!hasStoredSession()) {
      setPhase('signed-out');
      return;
    }
    fetchMe()
      .then((me) => enterWorkspace(me.user, me.orgs))
      .catch((err: unknown) => {
        setPhase('signed-out');
        if (!(err instanceof ApiError && err.status === 401)) handleError(err);
        else setInfo('Your previous session expired. Please sign in again.');
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* -------------------------------------------------------------- actions */

  async function submitAuth(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setInfo('');
    setBusyKey('auth', true);
    try {
      const auth = authMode === 'login'
        ? await login(email.trim(), password)
        : await register({
          email: email.trim(), password, name: name.trim(), orgName: orgName.trim(),
        });
      setPassword('');
      // /me is the source of truth for org membership + roles; fall back to
      // the org returned by register/login if it is unavailable.
      try {
        const me = await fetchMe();
        enterWorkspace(me.user, me.orgs);
      } catch {
        enterWorkspace(auth.user, auth.org ? [auth.org] : []);
      }
      setInfo(`Signed in as ${auth.user.email}.`);
    } catch (err) {
      handleError(err);
    } finally {
      setBusyKey('auth', false);
    }
  }

  function doSignOut() {
    signOut();
    clearSelection();
    resetWorkspace();
    setPhase('signed-out');
    setError('');
    setInfo('Signed out. Your local project in this browser is unchanged.');
  }

  function changeOrg(nextOrgId: string) {
    setOrgId(nextOrgId);
    setProjects([]); setEvidence([]); setAlerts([]);
    setProjectId(''); setMeta(null); setShareLinks([]); setConflict(false);
    setError(''); setInfo('');
    void loadOrgData(nextOrgId);
  }

  async function submitCreateProject(e: React.FormEvent) {
    e.preventDefault();
    const projectName = newProjectName.trim();
    if (!projectName || !orgId) return;
    setError(''); setInfo('');
    setBusyKey('create-project', true);
    try {
      const created = await createProject(orgId, projectName);
      const list = [created, ...projects.filter((pr) => pr.id !== created.id)];
      setProjects(list);
      setNewProjectName('');
      selectProject(created.id, orgId, list);
      setInfo(`Cloud project “${created.name}” created. Push your local project to fill it, or pull to start from the cloud copy.`);
    } catch (err) {
      handleError(err);
    } finally {
      setBusyKey('create-project', false);
    }
  }

  async function push(force = false) {
    if (!projectId || !cloudProject) return;
    const ok = window.confirm(
      force
        ? `Overwrite the cloud copy of “${cloudProject.name}” with your local project?\n\n` +
          'This is last-write-wins: the current cloud version will be replaced ' +
          '(the server snapshots it first, so it can be recovered server-side).'
        : `Push your local project to “${cloudProject.name}” in the cloud?\n\n` +
          'This replaces the cloud copy (last-write-wins). The server snapshots ' +
          'the previous cloud version before overwriting it.',
    );
    if (!ok) return;
    setError(''); setInfo('');
    setBusyKey('push', true);
    try {
      const res = await putProjectState(
        projectId, p.project, force ? undefined : meta?.version,
      );
      setMeta({ version: res.version, locked: res.locked ?? locked, updatedAt: res.updatedAt });
      setProjects((list) => list.map((pr) => (pr.id === projectId
        ? { ...pr, version: res.version, updatedAt: res.updatedAt } : pr)));
      setConflict(false);
      setLastSync(`Pushed ${new Date().toLocaleTimeString()} · cloud version ${res.version}`);
      setInfo(`Pushed to the cloud. “${cloudProject.name}” is now at version ${res.version}.`);
      p.onNotice(`Cloud sync: pushed local project to “${cloudProject.name}” (version ${res.version}).`);
      p.onLog('cloud-push', `${cloudProject.name} -> version ${res.version}${force ? ' (forced overwrite)' : ''}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setConflict(true);
        setError(
          'The cloud copy changed since you last synced, so the push was rejected ' +
          'to avoid silently overwriting someone else’s work. Pull the cloud copy ' +
          'to see it, or overwrite it with your local project.',
        );
      } else {
        handleError(err);
      }
    } finally {
      setBusyKey('push', false);
    }
  }

  async function pull() {
    if (!projectId || !cloudProject) return;
    setError(''); setInfo('');
    setBusyKey('pull', true);
    try {
      const full = await getProject(projectId);
      const state = full.state as Partial<ProjectState> | null;
      const docCount = Array.isArray(state?.documents) ? state.documents.length : 0;
      const ok = window.confirm(
        `Replace your local project with the cloud copy of “${full.name}” ` +
        `(version ${full.version}, updated ${fmtDateTime(full.updatedAt)}, ` +
        `${docCount} document${docCount === 1 ? '' : 's'})?\n\n` +
        'Your current local project will be overwritten in this browser. ' +
        'Export a project file first (Project menu) if you need to keep it.',
      );
      if (!ok) return;
      p.onReplaceProject(normaliseProject(full.state));
      setMeta({ version: full.version, locked: Boolean(full.locked), updatedAt: full.updatedAt });
      setConflict(false);
      setLastSync(`Pulled ${new Date().toLocaleTimeString()} · cloud version ${full.version}`);
      setInfo(`Pulled “${full.name}” (version ${full.version}) into this browser.`);
      p.onNotice(`Cloud sync: pulled “${full.name}” (version ${full.version}) into this browser.`);
      p.onLog('cloud-pull', `${full.name} version ${full.version}`);
    } catch (err) {
      handleError(err);
    } finally {
      setBusyKey('pull', false);
    }
  }

  async function submitEvidence(e: React.FormEvent) {
    e.preventDefault();
    if (!orgId) return;
    setError(''); setInfo('');
    setBusyKey('create-evidence', true);
    try {
      const created = await createEvidenceRequest(orgId, {
        component: ev.component.trim(),
        docType: ev.docType,
        supplierName: ev.supplierName.trim(),
        supplierEmail: ev.supplierEmail.trim(),
        dueDate: ev.dueDate,
      });
      setEvidence((list) => [created, ...list.filter((r) => r.id !== created.id)]);
      setEv({ component: '', docType: ev.docType, supplierName: '', supplierEmail: '', dueDate: '' });
      setInfo(
        `Evidence request created for ${created.supplierName || 'the supplier'}. ` +
        (created.uploadUrl
          ? 'Copy the upload link from the list below and send it to them.'
          : 'No upload link was returned by the server.'),
      );
    } catch (err) {
      handleError(err);
    } finally {
      setBusyKey('create-evidence', false);
    }
  }

  async function setEvidenceStatus(req: EvidenceRequest, status: 'accepted' | 'rejected') {
    setError(''); setInfo('');
    setBusyKey(`ev-${req.id}`, true);
    try {
      const updated = await patchEvidenceRequest(req.id, status);
      setEvidence((list) => list.map((r) => (r.id === req.id ? { ...r, ...updated } : r)));
      setInfo(`Evidence request for ${req.component} marked ${status}.`);
    } catch (err) {
      handleError(err);
    } finally {
      setBusyKey(`ev-${req.id}`, false);
    }
  }

  async function submitShareLink(e: React.FormEvent) {
    e.preventDefault();
    if (!projectId) return;
    const days = Number.parseInt(shareDays, 10);
    setError(''); setInfo('');
    setBusyKey('create-share', true);
    try {
      const created = await createShareLink(projectId, {
        label: shareLabel.trim() || undefined,
        expiresInDays: Number.isFinite(days) && days > 0 ? days : undefined,
      });
      setShareLinks((list) => [created, ...list.filter((l) => l.id !== created.id)]);
      setShareLabel('');
      setInfo('Share link created. Copy it from the list below — anyone with the link can view this project until it expires or is revoked.');
    } catch (err) {
      handleError(err);
    } finally {
      setBusyKey('create-share', false);
    }
  }

  async function revokeShareLink(link: ShareLink) {
    if (!window.confirm(`Revoke share link${link.label ? ` “${link.label}”` : ''}? Anyone using it will lose access immediately.`)) return;
    setError(''); setInfo('');
    setBusyKey(`share-${link.id}`, true);
    try {
      await deleteShareLink(link.id);
      setShareLinks((list) => list.filter((l) => l.id !== link.id));
      setInfo('Share link revoked.');
    } catch (err) {
      handleError(err);
    } finally {
      setBusyKey(`share-${link.id}`, false);
    }
  }

  async function readAlert(alert: CloudAlert) {
    setBusyKey(`alert-${alert.id}`, true);
    try {
      await markAlertRead(alert.id);
      setAlerts((list) => list.map((a) => (a.id === alert.id ? { ...a, read: true } : a)));
    } catch (err) {
      handleError(err);
    } finally {
      setBusyKey(`alert-${alert.id}`, false);
    }
  }

  async function copyLink(id: string, url: string) {
    if (await copyText(resolveApiUrl(url))) {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((c) => (c === id ? '' : c)), 2500);
    } else {
      setError(`Could not copy automatically. The link is: ${resolveApiUrl(url)}`);
    }
  }

  /* ---------------------------------------------------------------- render */

  const localSummary =
    `${p.project.documents.length} document${p.project.documents.length === 1 ? '' : 's'}, ` +
    `${p.project.items.length} extracted item${p.project.items.length === 1 ? '' : 's'}, ` +
    `${p.project.risks.length} risk row${p.project.risks.length === 1 ? '' : 's'}`;

  return (
    <div>
      <h2>Cloud workspace</h2>
      <p className="muted">
        Optional team sync via <code>{cloudApiBase()}</code>. Your working copy stays in
        this browser (IndexedDB) until you explicitly push it to the cloud or pull a
        cloud copy down — nothing syncs automatically.
      </p>

      {error && <div className="notice bad" role="alert">{error}</div>}
      {info && !error && <div className="notice good" role="status">{info}</div>}

      {phase === 'checking' && (
        <section className="card"><p className="muted">Checking your session…</p></section>
      )}

      {phase === 'signed-out' && (
        <section className="card cloud-auth">
          <div className="tabs" role="tablist" aria-label="Sign in or create account">
            <button type="button" role="tab" aria-selected={authMode === 'login'}
              className={authMode === 'login' ? 'tab active' : 'tab'}
              onClick={() => setAuthMode('login')}>Sign in</button>
            <button type="button" role="tab" aria-selected={authMode === 'register'}
              className={authMode === 'register' ? 'tab active' : 'tab'}
              onClick={() => setAuthMode('register')}>Create account</button>
          </div>
          <form onSubmit={submitAuth}>
            {authMode === 'register' && (
              <>
                <label>
                  Your name
                  <input type="text" required autoComplete="name" value={name}
                    onChange={(e) => setName(e.target.value)} placeholder="e.g. Jane Engineer" />
                </label>
                <label>
                  Organisation name
                  <input type="text" required autoComplete="organization" value={orgName}
                    onChange={(e) => setOrgName(e.target.value)} placeholder="e.g. PackMaster BV" />
                </label>
              </>
            )}
            <label>
              Email
              <input type="email" required autoComplete="email" value={email}
                onChange={(e) => setEmail(e.target.value)} placeholder="you@company.example" />
            </label>
            <label>
              Password
              <input type="password" required
                autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            <div className="actions-row">
              <button type="submit" className="btn primary" disabled={busy.auth}>
                <Icon name="cloud" size={16} />
                {busy.auth
                  ? (authMode === 'login' ? 'Signing in…' : 'Creating account…')
                  : (authMode === 'login' ? 'Sign in' : 'Create account & organisation')}
              </button>
            </div>
          </form>
          <p className="small muted">
            Signing in only connects this browser to your organisation’s cloud workspace.
            Your local project is not uploaded or changed until you push it.
          </p>
        </section>
      )}

      {phase === 'signed-in' && (
        <>
          <section className="card">
            <div className="row-between">
              <div>
                <strong>{user?.name || user?.email}</strong>
                {user?.name && <span className="muted"> · {user.email}</span>}
                {org?.role && <> <span className="badge st-info">{org.role}</span></>}
              </div>
              <button type="button" className="btn small" onClick={doSignOut}>Sign out</button>
            </div>
            <label className="inline-label">
              Organisation
              <select value={orgId} onChange={(e) => changeOrg(e.target.value)}
                disabled={orgs.length === 0}>
                {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
              {busy.org && <span className="muted small">Loading…</span>}
            </label>
          </section>

          <div className="grid-2">
            <section className="card">
              <h3>Cloud projects</h3>
              {projects.length === 0 ? (
                <p className="muted">
                  {busy.org ? 'Loading projects…' : 'No cloud projects in this organisation yet. Create one below.'}
                </p>
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr><th>Project</th><th>Version</th><th>Updated</th><th /></tr>
                    </thead>
                    <tbody>
                      {projects.map((pr) => (
                        <tr key={pr.id} className={pr.id === projectId ? 'cloud-selected' : undefined}>
                          <td>
                            <strong>{pr.name}</strong>
                            {pr.locked && <> <span className="badge st-warn">Locked</span></>}
                          </td>
                          <td>{pr.version !== undefined ? `v${pr.version}` : '—'}</td>
                          <td>{fmtDate(pr.updatedAt)}</td>
                          <td>
                            <button type="button" className="btn small"
                              disabled={pr.id === projectId}
                              onClick={() => selectProject(pr.id, orgId, projects)}>
                              {pr.id === projectId ? 'Selected' : 'Select'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <form onSubmit={submitCreateProject} className="cloud-inline-form">
                <label>
                  New cloud project name
                  <input type="text" required value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    placeholder="e.g. PM-450 technical file" />
                </label>
                <button type="submit" className="btn" disabled={busy['create-project'] || !orgId}>
                  {busy['create-project'] ? 'Creating…' : 'Create project'}
                </button>
              </form>
            </section>

            <section className="card">
              <h3>Sync this browser ⇄ cloud</h3>
              {!cloudProject ? (
                <p className="muted">Select or create a cloud project to push your local project to it, or pull its contents into this browser.</p>
              ) : (
                <>
                  <p>
                    <strong>{cloudProject.name}</strong>{' '}
                    {locked
                      ? <span className="badge st-warn"><Icon name="lock" size={12} /> Locked</span>
                      : <span className="badge st-good">Open</span>}
                  </p>
                  <ul className="cloud-meta">
                    <li>Cloud version: <strong>{meta ? `v${meta.version}` : '…'}</strong></li>
                    <li>Cloud updated: {meta ? fmtDateTime(meta.updatedAt) : '…'}</li>
                    <li>Local project: {localSummary}</li>
                    <li>Sync status: {lastSync || 'not synced in this session'}</li>
                  </ul>
                  {locked && (
                    <p className="notice">This cloud project is locked, so pushing is disabled. You can still pull it into this browser.</p>
                  )}
                  <div className="actions-row">
                    <button type="button" className="btn primary"
                      disabled={busy.push || busy.pull || locked}
                      onClick={() => void push(false)}>
                      {busy.push ? 'Pushing…' : 'Push local project to cloud'}
                    </button>
                    <button type="button" className="btn"
                      disabled={busy.push || busy.pull}
                      onClick={() => void pull()}>
                      {busy.pull ? 'Pulling…' : 'Pull cloud project'}
                    </button>
                    {conflict && !locked && (
                      <button type="button" className="btn danger"
                        disabled={busy.push} onClick={() => void push(true)}>
                        Overwrite cloud copy anyway
                      </button>
                    )}
                  </div>
                  <p className="small muted">
                    Last-write-wins: pushing replaces the cloud copy and pulling replaces
                    your local copy. The server snapshots the previous cloud version on
                    every push, so an overwritten version can be recovered server-side.
                  </p>
                </>
              )}
            </section>
          </div>

          <section className="card">
            <h3>Supplier evidence requests</h3>
            <p className="muted">
              Ask a supplier for a document (e.g. a component test report). They upload
              through a private link — no account needed — and you accept or reject what
              comes back.
            </p>
            <form onSubmit={submitEvidence}>
              <div className="grid-3">
                <label>
                  Component
                  <input type="text" required value={ev.component}
                    onChange={(e) => setEv({ ...ev, component: e.target.value })}
                    placeholder="e.g. Safety relay SR-2" />
                </label>
                <label>
                  Document type
                  <select value={ev.docType}
                    onChange={(e) => setEv({ ...ev, docType: e.target.value as EvidenceDocType })}>
                    {(Object.keys(EVIDENCE_DOC_LABELS) as EvidenceDocType[]).map((t) => (
                      <option key={t} value={t}>{EVIDENCE_DOC_LABELS[t]}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Due date
                  <input type="date" required value={ev.dueDate}
                    onChange={(e) => setEv({ ...ev, dueDate: e.target.value })} />
                </label>
                <label>
                  Supplier name
                  <input type="text" required value={ev.supplierName}
                    onChange={(e) => setEv({ ...ev, supplierName: e.target.value })}
                    placeholder="e.g. Acme Components" />
                </label>
                <label>
                  Supplier email
                  <input type="email" required value={ev.supplierEmail}
                    onChange={(e) => setEv({ ...ev, supplierEmail: e.target.value })}
                    placeholder="quality@supplier.example" />
                </label>
              </div>
              <div className="actions-row">
                <button type="submit" className="btn primary"
                  disabled={busy['create-evidence'] || !orgId}>
                  {busy['create-evidence'] ? 'Creating…' : 'Create evidence request'}
                </button>
              </div>
            </form>

            {evidence.length === 0 ? (
              <p className="muted">{busy.org ? 'Loading…' : 'No evidence requests yet.'}</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Component</th><th>Document</th><th>Supplier</th>
                      <th>Due</th><th>Status</th><th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {evidence.map((req) => (
                      <tr key={req.id}>
                        <td><strong>{req.component}</strong></td>
                        <td>{EVIDENCE_DOC_LABELS[req.docType as EvidenceDocType] ?? req.docType}</td>
                        <td>{req.supplierName}<br /><span className="muted small">{req.supplierEmail}</span></td>
                        <td>{fmtDate(req.dueDate)}</td>
                        <td><span className={statusPillClass(req.status)}>{req.status}</span></td>
                        <td>
                          <div className="cloud-row-actions">
                            {req.uploadUrl && (
                              <button type="button" className="btn small"
                                onClick={() => void copyLink(req.id, req.uploadUrl!)}>
                                <Icon name="link" size={14} />
                                {copiedId === req.id ? 'Copied!' : 'Copy upload link'}
                              </button>
                            )}
                            {req.status.toLowerCase() !== 'accepted' && (
                              <button type="button" className="btn small success"
                                disabled={busy[`ev-${req.id}`]}
                                onClick={() => void setEvidenceStatus(req, 'accepted')}>
                                Accept
                              </button>
                            )}
                            {req.status.toLowerCase() !== 'rejected' && (
                              <button type="button" className="btn small danger"
                                disabled={busy[`ev-${req.id}`]}
                                onClick={() => void setEvidenceStatus(req, 'rejected')}>
                                Reject
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="grid-2">
            <section className="card">
              <h3>Share links</h3>
              {!cloudProject ? (
                <p className="muted">Select a cloud project to create read-only share links for it (e.g. for an auditor or notified body).</p>
              ) : (
                <>
                  <p className="muted">
                    Read-only links to <strong>{cloudProject.name}</strong>. Anyone with a
                    link can view the project until it expires or you revoke it.
                  </p>
                  <form onSubmit={submitShareLink} className="cloud-inline-form">
                    <label>
                      Label (optional)
                      <input type="text" value={shareLabel}
                        onChange={(e) => setShareLabel(e.target.value)}
                        placeholder="e.g. Notified body review" />
                    </label>
                    <label>
                      Expires in (days)
                      <input type="number" min={1} max={365} value={shareDays}
                        onChange={(e) => setShareDays(e.target.value)} />
                    </label>
                    <button type="submit" className="btn primary" disabled={busy['create-share']}>
                      {busy['create-share'] ? 'Creating…' : 'Create share link'}
                    </button>
                  </form>
                  {shareLinks.length === 0 ? (
                    <p className="muted">{busy['share-list'] ? 'Loading…' : 'No share links for this project yet.'}</p>
                  ) : (
                    <div className="table-wrap">
                      <table className="table">
                        <thead><tr><th>Link</th><th>Expires</th><th>Actions</th></tr></thead>
                        <tbody>
                          {shareLinks.map((link) => (
                            <tr key={link.id}>
                              <td>
                                <strong>{link.label || 'Share link'}</strong>
                                {link.url && (
                                  <><br /><span className="muted small cloud-url">{resolveApiUrl(link.url)}</span></>
                                )}
                              </td>
                              <td>{fmtDate(link.expiresAt)}</td>
                              <td>
                                <div className="cloud-row-actions">
                                  {link.url && (
                                    <button type="button" className="btn small"
                                      onClick={() => void copyLink(link.id, link.url!)}>
                                      <Icon name="link" size={14} />
                                      {copiedId === link.id ? 'Copied!' : 'Copy'}
                                    </button>
                                  )}
                                  <button type="button" className="btn small danger"
                                    disabled={busy[`share-${link.id}`]}
                                    onClick={() => void revokeShareLink(link)}>
                                    Revoke
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}
            </section>

            <section className="card">
              <h3>Alerts</h3>
              {alerts.length === 0 ? (
                <p className="muted">{busy.org ? 'Loading…' : 'No alerts for this organisation.'}</p>
              ) : (
                <ul className="cloud-alerts">
                  {alerts.map((alert) => {
                    const unread = !alert.read && !alert.readAt;
                    return (
                      <li key={alert.id} className={unread ? 'unread' : undefined}>
                        <div>
                          {alert.title && <strong>{alert.title}</strong>}
                          {(alert.message || alert.body) && (
                            <div>{alert.message || alert.body}</div>
                          )}
                          <span className="muted small">{fmtDateTime(alert.createdAt)}</span>
                          {unread && <> <span className="badge st-warn">New</span></>}
                        </div>
                        {unread && (
                          <button type="button" className="btn small"
                            disabled={busy[`alert-${alert.id}`]}
                            onClick={() => void readAlert(alert)}>
                            Mark read
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
