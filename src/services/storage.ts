import type { ProjectState } from '../types';
import { EXAMPLE_STANDARDS } from '../data/checklist';
import { emptyLanguageState } from './languages';

/** Browser-local persistence in IndexedDB (no backend, no dependency). */
const DB_NAME = 'evidencepack';
const STORE = 'projects';
const KEY = 'current-project-v1';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idb<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = run(tx.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

export function emptyProject(): ProjectState {
  return {
    documents: [], items: [], links: {}, suspectLinks: [], partB: false,
    checklistOverrides: {}, ehsr: {}, cyber: {}, software: [], risks: [],
    standards: EXAMPLE_STANDARDS, docDraft: emptyDocDraft(), activity: [],
    snapshots: [], gapMeta: {}, actor: 'Reviewer',
    delta: { answers: {}, completedAt: '', importedDeltaIds: [] },
    customGaps: [], languages: emptyLanguageState(),
  };
}

export function emptyDocDraft() {
  return {
    manufacturer: '', authorisedRep: '', machineDescription: '', model: '',
    serial: '', legislation: 'Regulation (EU) 2023/1230 (Machinery Regulation)',
    standardsApplied: '', notifiedBody: '', signatoryName: '',
    signatoryFunction: '', place: '', date: new Date().toISOString().slice(0, 10),
    language: 'en' as const,
  };
}

/** Merge imported/restored data over defaults so older files still load. */
export function normaliseProject(raw: unknown): ProjectState {
  const base = emptyProject();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<ProjectState>;
  return {
    ...base, ...r,
    docDraft: { ...base.docDraft, ...(r.docDraft ?? {}) },
    documents: r.documents ?? [], items: r.items ?? [], links: r.links ?? {},
    suspectLinks: r.suspectLinks ?? [], checklistOverrides: r.checklistOverrides ?? {},
    ehsr: r.ehsr ?? {}, cyber: r.cyber ?? {}, software: r.software ?? [],
    risks: r.risks ?? [], standards: r.standards ?? base.standards,
    activity: r.activity ?? [], snapshots: r.snapshots ?? [], gapMeta: r.gapMeta ?? {},
    delta: { ...base.delta, ...(r.delta ?? {}), answers: r.delta?.answers ?? {},
      importedDeltaIds: r.delta?.importedDeltaIds ?? [] },
    customGaps: r.customGaps ?? [],
    languages: { ...base.languages, ...(r.languages ?? {}),
      markets: r.languages?.markets ?? [], cells: r.languages?.cells ?? {},
      instructions: r.languages?.instructions ?? {},
      nameplate: { ...base.languages.nameplate, ...(r.languages?.nameplate ?? {}) },
      paperRequests: r.languages?.paperRequests ?? [] },
  };
}

export async function loadProject(): Promise<ProjectState | null> {
  try {
    const raw = await idb<unknown>('readonly', (s) => s.get(KEY));
    return raw ? normaliseProject(raw) : null;
  } catch {
    return null;
  }
}

export async function saveProject(project: ProjectState): Promise<void> {
  try {
    await idb('readwrite', (s) => s.put(project, KEY));
  } catch {
    /* storage unavailable (private mode etc.) — app keeps working in memory */
  }
}

export async function clearProject(): Promise<void> {
  try {
    await idb('readwrite', (s) => s.delete(KEY));
  } catch { /* ignore */ }
}
