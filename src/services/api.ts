import type { ProjectState } from '../types';

/**
 * Optional cloud-mode API client.
 *
 * Cloud mode is enabled only when VITE_API_URL is set at build time
 * (e.g. VITE_API_URL=http://localhost:4000). When it is unset the app runs
 * exactly as before: fully local/demo, nothing here is called.
 *
 * Contract (backend built in parallel):
 *   POST /api/auth/register {email,password,name,orgName} -> AuthResponse
 *   POST /api/auth/login    {email,password}              -> AuthResponse
 *   POST /api/auth/refresh  {refreshToken}                -> {accessToken, refreshToken?}
 *   GET  /api/auth/me                                     -> {user, orgs:[{id,name,role}]}
 *   GET  /api/orgs/:orgId/projects
 *   POST /api/orgs/:orgId/projects {name}
 *   GET  /api/projects/:id        -> {id,name,state,version,locked,updatedAt}
 *   PUT  /api/projects/:id/state  {state, baseVersion?} -> {version, updatedAt}
 *   GET  /api/orgs/:orgId/evidence-requests
 *   POST /api/orgs/:orgId/evidence-requests
 *        {component,docType,supplierName,supplierEmail,dueDate} -> {...,uploadUrl,status}
 *   PATCH /api/evidence-requests/:id {status}
 *   POST /api/projects/:id/share-links {label?,expiresInDays?} -> {id,url,expiresAt}
 *   GET  /api/projects/:id/share-links
 *   DELETE /api/share-links/:id
 *   GET  /api/orgs/:orgId/alerts
 *   POST /api/alerts/:id/read
 */

const RAW_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
const API_BASE = RAW_BASE ? RAW_BASE.replace(/\/+$/, '') : '';

export function isCloudConfigured(): boolean {
  return API_BASE.length > 0;
}

export function cloudApiBase(): string {
  return API_BASE;
}

/** Resolve a possibly-relative URL returned by the API (upload/share links). */
export function resolveApiUrl(url: string): string {
  if (!url) return url;
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
}

/* ------------------------------------------------------------------ types */

export interface ApiUser {
  id?: string;
  email: string;
  name?: string;
}

export interface ApiOrg {
  id: string;
  name: string;
  role?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: ApiUser;
  org?: ApiOrg;
}

export interface MeResponse {
  user: ApiUser;
  orgs: ApiOrg[];
}

export interface CloudProjectSummary {
  id: string;
  name: string;
  version?: number;
  locked?: boolean;
  updatedAt?: string;
  createdAt?: string;
}

export interface CloudProject extends CloudProjectSummary {
  /** Full ProjectState JSON, or null/empty for a freshly created project. */
  state: unknown;
  version: number;
  locked: boolean;
  updatedAt: string;
}

export interface PutStateResponse {
  version: number;
  updatedAt: string;
  locked?: boolean;
}

export type EvidenceRequestStatus =
  | 'pending' | 'sent' | 'uploaded' | 'submitted'
  | 'accepted' | 'rejected' | 'overdue' | string;

export interface EvidenceRequest {
  id: string;
  component: string;
  docType: string;
  supplierName: string;
  supplierEmail: string;
  dueDate?: string;
  status: EvidenceRequestStatus;
  uploadUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateEvidenceRequestInput {
  component: string;
  docType: string;
  supplierName: string;
  supplierEmail: string;
  dueDate: string;
}

export interface ShareLink {
  id: string;
  url?: string;
  label?: string;
  expiresAt?: string;
  createdAt?: string;
  revoked?: boolean;
}

export interface CloudAlert {
  id: string;
  title?: string;
  message?: string;
  body?: string;
  kind?: string;
  read?: boolean;
  readAt?: string | null;
  createdAt?: string;
}

/** Error surfaced to the UI. status 0 = network / server unreachable. */
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong. Please try again.';
}

/* ------------------------------------------------------------ token store */

const ACCESS_KEY = 'evidencepack.cloud.accessToken';
const REFRESH_KEY = 'evidencepack.cloud.refreshToken';

function storageGet(key: string): string | null {
  try { return window.localStorage.getItem(key); } catch { return null; }
}
function storageSet(key: string, value: string | null) {
  try {
    if (value) window.localStorage.setItem(key, value);
    else window.localStorage.removeItem(key);
  } catch { /* private mode etc. — session simply won't persist */ }
}

export function storeTokens(accessToken: string, refreshToken?: string) {
  storageSet(ACCESS_KEY, accessToken);
  if (refreshToken) storageSet(REFRESH_KEY, refreshToken);
}

export function clearTokens() {
  storageSet(ACCESS_KEY, null);
  storageSet(REFRESH_KEY, null);
}

export function hasStoredSession(): boolean {
  return Boolean(storageGet(ACCESS_KEY) || storageGet(REFRESH_KEY));
}

/* -------------------------------------------------------------- transport */

interface RequestOptions {
  method?: string;
  body?: unknown;
  /** Skip the Authorization header (login/register/refresh). */
  anonymous?: boolean;
  /** Internal: this request is already the post-refresh retry. */
  retried?: boolean;
}

let refreshInFlight: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    const refreshToken = storageGet(REFRESH_KEY);
    if (!refreshToken) throw new ApiError('Your session has expired. Please sign in again.', 401);
    const data = await rawRequest<{ accessToken: string; refreshToken?: string }>(
      '/api/auth/refresh',
      { method: 'POST', body: { refreshToken }, anonymous: true },
    );
    storeTokens(data.accessToken, data.refreshToken);
    return data.accessToken;
  })();
  try {
    return await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
}

async function rawRequest<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  if (!isCloudConfigured()) {
    throw new ApiError('Cloud mode is not configured (VITE_API_URL is unset).', 0);
  }
  let res: Response;
  try {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    if (!opts.anonymous) {
      const token = storageGet(ACCESS_KEY);
      if (token) headers.Authorization = `Bearer ${token}`;
    }
    res = await fetch(`${API_BASE}${path}`, {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError(
      `Could not reach the EvidencePack server at ${API_BASE}. ` +
      'Check that the backend is running and VITE_API_URL is correct.',
      0,
    );
  }

  // Access token expired: refresh once, then retry the original request once.
  if (res.status === 401 && !opts.anonymous && !opts.retried && storageGet(REFRESH_KEY)) {
    try {
      await refreshAccessToken();
    } catch {
      clearTokens();
      throw new ApiError('Your session has expired. Please sign in again.', 401);
    }
    return rawRequest<T>(path, { ...opts, retried: true });
  }

  const text = await res.text().catch(() => '');
  let data: unknown = null;
  if (text) {
    try { data = JSON.parse(text); } catch { data = null; }
  }

  if (!res.ok) {
    if (res.status === 401 && !opts.anonymous) clearTokens();
    const fromBody = data && typeof data === 'object'
      ? ((data as Record<string, unknown>).error
        ?? (data as Record<string, unknown>).message
        ?? (data as Record<string, unknown>).detail)
      : undefined;
    const message = typeof fromBody === 'string' && fromBody.trim()
      ? fromBody
      : res.status === 401
        ? 'Sign-in failed or your session has expired. Please sign in again.'
        : res.status === 409
          ? 'Conflict: the cloud copy changed since you last synced.'
          : `Request failed (${res.status} ${res.statusText || 'error'}).`;
    throw new ApiError(message, res.status);
  }

  return (data ?? {}) as T;
}

/** List endpoints may return a bare array or a wrapped {key: [...]} object. */
function asList<T>(data: unknown, ...keys: string[]): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    for (const key of [...keys, 'items', 'results', 'data']) {
      if (Array.isArray(obj[key])) return obj[key] as T[];
    }
  }
  return [];
}

const enc = encodeURIComponent;

/* ------------------------------------------------------------------- auth */

export async function register(input: {
  email: string; password: string; name: string; orgName: string;
}): Promise<AuthResponse> {
  const data = await rawRequest<AuthResponse>('/api/auth/register', {
    method: 'POST', body: input, anonymous: true,
  });
  storeTokens(data.accessToken, data.refreshToken);
  return data;
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const data = await rawRequest<AuthResponse>('/api/auth/login', {
    method: 'POST', body: { email, password }, anonymous: true,
  });
  storeTokens(data.accessToken, data.refreshToken);
  return data;
}

export function signOut() {
  clearTokens();
}

export async function fetchMe(): Promise<MeResponse> {
  const data = await rawRequest<MeResponse>('/api/auth/me');
  return { user: data.user, orgs: asList<ApiOrg>(data.orgs ?? data, 'orgs') };
}

/* --------------------------------------------------------------- projects */

export async function listProjects(orgId: string): Promise<CloudProjectSummary[]> {
  return asList<CloudProjectSummary>(
    await rawRequest(`/api/orgs/${enc(orgId)}/projects`), 'projects',
  );
}

export async function createProject(orgId: string, name: string): Promise<CloudProjectSummary> {
  return rawRequest<CloudProjectSummary>(`/api/orgs/${enc(orgId)}/projects`, {
    method: 'POST', body: { name },
  });
}

export async function getProject(projectId: string): Promise<CloudProject> {
  return rawRequest<CloudProject>(`/api/projects/${enc(projectId)}`);
}

/**
 * Push the full local ProjectState. When baseVersion is given the server can
 * reject with 409 if the cloud copy moved on; omitting it is last-write-wins.
 * Either way the server snapshots the previous version before overwriting.
 */
export async function putProjectState(
  projectId: string,
  state: ProjectState,
  baseVersion?: number,
): Promise<PutStateResponse> {
  return rawRequest<PutStateResponse>(`/api/projects/${enc(projectId)}/state`, {
    method: 'PUT',
    body: baseVersion === undefined ? { state } : { state, baseVersion },
  });
}

/* ------------------------------------------------------- evidence requests */

export async function listEvidenceRequests(orgId: string): Promise<EvidenceRequest[]> {
  return asList<EvidenceRequest>(
    await rawRequest(`/api/orgs/${enc(orgId)}/evidence-requests`),
    'evidenceRequests', 'evidence-requests', 'requests',
  );
}

export async function createEvidenceRequest(
  orgId: string,
  input: CreateEvidenceRequestInput,
): Promise<EvidenceRequest> {
  return rawRequest<EvidenceRequest>(`/api/orgs/${enc(orgId)}/evidence-requests`, {
    method: 'POST', body: input,
  });
}

export async function patchEvidenceRequest(
  id: string,
  status: string,
): Promise<EvidenceRequest> {
  return rawRequest<EvidenceRequest>(`/api/evidence-requests/${enc(id)}`, {
    method: 'PATCH', body: { status },
  });
}

/* ------------------------------------------------------------- share links */

export async function createShareLink(
  projectId: string,
  input: { label?: string; expiresInDays?: number },
): Promise<ShareLink> {
  return rawRequest<ShareLink>(`/api/projects/${enc(projectId)}/share-links`, {
    method: 'POST', body: input,
  });
}

export async function listShareLinks(projectId: string): Promise<ShareLink[]> {
  return asList<ShareLink>(
    await rawRequest(`/api/projects/${enc(projectId)}/share-links`),
    'shareLinks', 'share-links', 'links',
  );
}

export async function deleteShareLink(id: string): Promise<void> {
  await rawRequest(`/api/share-links/${enc(id)}`, { method: 'DELETE' });
}

/* ------------------------------------------------------------------ alerts */

export async function listAlerts(orgId: string): Promise<CloudAlert[]> {
  return asList<CloudAlert>(
    await rawRequest(`/api/orgs/${enc(orgId)}/alerts`), 'alerts',
  );
}

export async function markAlertRead(id: string): Promise<void> {
  await rawRequest(`/api/alerts/${enc(id)}/read`, { method: 'POST', body: {} });
}
