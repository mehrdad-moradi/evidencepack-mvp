# EvidencePack backend

API + hosted pages for the EvidencePack machinery technical-file product.
The browser-local MVP keeps working standalone; this backend adds the things
that *must* be server-side, in priority order:

1. **Supplier evidence portal** — magic-link upload (no supplier account),
   expiry chasing by email.
2. **Standards / change watchtower** — watchlist per org/product line, OJ
   (Official Journal) status changes create alerts; 90/30/7-day expiry alerts.
3. **Hosted digital instructions / DoC** — versioned, multilingual public
   pages (QR-code target) + paper-copy requests (Machinery Regulation).
4. **Multi-user workspace** — orgs, product lines, projects (state JSONB),
   roles, comments, approval with state hash + locking. Reviewers/viewers and
   suppliers are unlimited by design: pricing is per product line, so there
   is deliberately **no seat counting anywhere in this code**.
5. **Auditor sharing room** — expiring, revocable, read-only share links with
   an access log.

## Architecture & rationale

| Choice | Why |
|---|---|
| Node ≥22, TypeScript, Fastify 5 | Same language as the frontend; Fastify is fast, has `inject()` for tests, minimal magic. |
| PostgreSQL via `pg`, plain SQL migrations, **no ORM** | The data model is relational and small; SQL is auditable, migrations are reviewable files, and there is no ORM version/lock-in risk. JSONB holds the frontend project state verbatim. |
| JWT HS256 implemented with `node:crypto` | ~30 lines, no dependency, fully unit-tested (sign/verify/expiry/tamper). Refresh tokens are opaque, **hashed at rest (SHA-256), rotating** (reuse of an old token fails). |
| `bcryptjs` (cost 12) | Pure JS — no native build in Docker/Alpine. |
| `zod` on every request body | One validation style; 400s carry field issues. |
| Storage abstraction | `local` FS driver for dev/single-VPS, `s3` driver (`@aws-sdk/client-s3`) for any S3-compatible EU storage (AWS eu-*, Hetzner Object Storage, MinIO). Supplier files land under `orgs/<orgId>/evidence/<requestId>/…` with SHA-256 + metadata row. |
| Mail abstraction | `console` driver (logs, dev) or `smtp` via nodemailer (any EU SMTP/transactional provider). |
| Manual CORS / security headers / rate limiting | Avoids plugin version churn; allowlist CORS from env, CSP/`nosniff`/`DENY` framing/HSTS in prod, in-memory fixed-window limits (auth 30/min/IP, public 60/min/IP, API 600/min/IP). **Single-instance caveat:** move rate limiting to Redis or the reverse proxy when running >1 replica. |
| Server-rendered HTML for supplier + instructions pages | Suppliers and end-users opening a QR code must not need the SPA, an account, or JS-heavy pages. All interpolated values are HTML-escaped; published instruction HTML is sanitized (scripts/handlers/`javascript:` stripped), markdown is escaped then converted. |

Project state sync is **last-write-wins with an auto-snapshot of the previous
state on every `PUT`** (`baseVersion` is accepted and recorded in the activity
log for future conflict UI, not enforced). Approval stores the SHA-256 of the
state and locks the project; only admin/owner can unlock. The activity log is
**hash-chained per project** (`hash = sha256(prevHash | entry)`), computed
server-side — tampering with history breaks the chain.

## Data model

`users`, `organisations`, `memberships` (role owner/admin/editor/reviewer/
viewer), `product_lines`, `projects` (state JSONB, version, locked),
`project_snapshots`, `files`, `evidence_requests` (token hash + expiry),
`standards` (seeded catalogue, OJ status `pending-verify`), `watchlist`,
`change_events`, `alerts` (dedupe key), `notifications` (outbox, dedupe key),
`instructions_pages` (immutable slug+version+language), `paper_requests`,
`share_links` (token hash, expiry, revoke), `share_access_log`, `comments`,
`approvals` (state hash), `activity_log` (hash-chained), `refresh_tokens`
(hashed), `audit_log`, `schema_migrations`.

Permissions: viewer = read; reviewer = read + comment; editor = + write
state/requests/watchlist + approve; admin = + manage members/share links/
instructions + export; owner = + delete org. Non-members get 404 (no org
existence leak). The matrix is a single table in `src/permissions.ts` and is
unit-tested.

## API

Auth: `Authorization: Bearer <accessToken>` unless noted. Errors:
`{error, issues?}` with 400/401/403/404/409/410/413/423/429 as appropriate.
`GET /api/docs` returns this list as JSON.

| Method & path | Role | Notes |
|---|---|---|
| `GET /health` | — | liveness |
| `POST /api/auth/register` `{email,password,name,orgName}` | — | → `{accessToken,refreshToken,user,org}` (201) |
| `POST /api/auth/login` `{email,password}` | — | same shape, `org` = first membership or null |
| `POST /api/auth/refresh` `{refreshToken}` | — | rotates; old token revoked |
| `GET /api/auth/me` | user | `{user,orgs[]}` |
| `DELETE /api/auth/me` | user | deletes account; orgs where sole owner are deleted too |
| `GET /api/orgs` / `POST /api/orgs` `{name}` | user | |
| `GET/POST /api/orgs/:orgId/members` `{email,role}` | read / admin | invite = add existing account (reviewer/viewer free) |
| `PATCH/DELETE /api/orgs/:orgId/members/:userId` | admin | owner role protected |
| `GET/POST /api/orgs/:orgId/product-lines` `{name,slug?}` | read / editor | slug unique per org |
| `GET/POST /api/orgs/:orgId/projects` `{name,productLineId?,state?}` | read / editor | |
| `GET /api/projects/:id` | read | `{id,orgId,productLineId,name,state,version,locked,updatedAt}` |
| `PUT /api/projects/:id/state` `{state,baseVersion?}` | editor | last-write-wins, auto-snapshot, 423 if locked → `{version,updatedAt}` |
| `POST/GET /api/projects/:id/snapshots` `{label}` | editor / read | |
| `GET /api/projects/:id/activity` | read | hash-chained entries |
| `POST/GET /api/projects/:id/comments` `{body}` | reviewer+ / read | |
| `POST /api/projects/:id/approve` `{note?}` | editor+ | stores state hash, locks |
| `POST /api/projects/:id/unlock` | admin | |
| `GET/POST /api/orgs/:orgId/evidence-requests` | read / editor | POST `{component,docType,supplierName,supplierEmail,productLineId?,projectId?,dueDate,expiresInDays?}` → `{…,uploadUrl}` and emails the supplier |
| `PATCH /api/evidence-requests/:id` `{status}` | editor | accepted / rejected / requested |
| `GET /supplier/:token` | magic link | server-rendered upload page |
| `POST /api/supplier/:token/upload` `{fileName,contentType,dataBase64,note?}` | magic link | size-capped, sets status `received`, stores file + metadata |
| `GET /api/standards` | user | seeded catalogue with OJ status |
| `GET/POST /api/orgs/:orgId/watchlist` `{designation,title,productLineId?}` | read / editor | |
| `POST /api/admin/standards/:designation/oj-status` `{ojStatus,edition?,note?,cessationDate?}` | `x-admin-key` | change event + alerts to watching orgs |
| `GET /api/orgs/:orgId/alerts`, `POST /api/alerts/:id/read` | read | |
| `POST /api/jobs/run` | `x-admin-key` | reminders + 90/30/7 alerts + outbox dispatch → summary |
| `POST /api/orgs/:orgId/instructions` `{productLineId,slug,version,language,title,html\|markdown,kind}` | admin | immutable per slug/version/language |
| `GET /api/orgs/:orgId/instructions` | read | list |
| `GET /public/instructions/:slug/:version?lang=nl` | — | HTML; `version=latest` supported, language fallback |
| `POST /api/public/instructions/:slug/paper-request` `{name,email,language,address?}` | — | |
| `GET /api/orgs/:orgId/paper-requests` | read | fulfilment queue |
| `POST /api/projects/:id/share-links` `{label?,expiresInDays?}` | admin | → `{id,url,expiresAt}` (token shown once) |
| `GET /api/projects/:id/share-links` | admin | includes access count |
| `DELETE /api/share-links/:id` | admin | revokes |
| `GET /api/public/share/:token` | share token | read-only `{projectName,summary,gaps,stateMeta,approvals}` + access-log row |
| `GET /api/orgs/:orgId/export` | admin | JSON dump (token hashes stripped) |
| `DELETE /api/orgs/:orgId` | owner | cascades |

## Local development

With Docker (recommended):

```bash
cd backend
cp .env.example .env        # adjust if you like; defaults work for dev
docker compose up --build   # api on :8080, postgres:16, migrations auto-run
curl localhost:8080/health
```

Without Docker (needs a local Postgres):

```bash
cd backend
npm install
cp .env.example .env        # set DATABASE_URL to your Postgres
export $(grep -v '^#' .env | xargs)   # or use your shell's env loading
npm run migrate
npm run dev                 # tsx watch, :8080
```

Point the frontend at it with its API-base setting / `CORS_ORIGINS`
(default allows `http://localhost:5173`).

## Environment variables

See `.env.example` for the full annotated list. Required for a real
deployment: `DATABASE_URL`, `JWT_SECRET` (≥32 chars, app refuses to boot in
production without it), `ADMIN_KEY`, `CORS_ORIGINS` (your frontend origin),
`PUBLIC_BASE_URL` (public origin for magic/share/instruction links),
`NODE_ENV=production`, plus `STORAGE_DRIVER=s3` + `S3_*` and
`MAIL_DRIVER=smtp` + `SMTP_*`/`MAIL_FROM` unless you deliberately run the
local/console drivers. Optional: `PORT`, `HOST`, `RUN_MIGRATIONS`,
`JWT_ACCESS_TTL_SEC`, `JWT_REFRESH_TTL_SEC`, `MAX_UPLOAD_MB`, `BODY_LIMIT_MB`,
`STORAGE_LOCAL_DIR`, and `POSTGRES_*` (compose only).

## Jobs / cron

`POST /api/jobs/run` (header `x-admin-key: $ADMIN_KEY`) does, idempotently
(dedupe keys; safe to run repeatedly):

- supplier reminders for evidence due ≤30d / overdue (max 1/day/request),
- 90/30/7-day expiry alerts for evidence requests,
- 90/30/7-day alerts before a watched standard's OJ cessation date,
- dispatch of the notification outbox via the mail driver.

Run it daily, e.g. system cron / platform scheduler:

```bash
curl -fsS -X POST -H "x-admin-key: $ADMIN_KEY" https://api.example.com/api/jobs/run
```

The watchtower's *source* of truth is deliberately manual for now: when an OJ
citation changes, an operator (or a future scraper/feed) calls
`POST /api/admin/standards/:designation/oj-status`. Seeded standards carry
`ojStatus: "pending-verify"` — **verify current OJ citations before telling
customers a standard gives presumption of conformity.**

## Deployment options (EU data residency)

| Option | Shape | Pros | Cons |
|---|---|---|---|
| **Hetzner VPS (DE/FI) + docker compose** ⭐ | This repo's compose file as-is behind Caddy/nginx TLS | Cheapest (~€5–10/mo), full control, EU-owned, data + files + DB in one place, backups = volume snapshots + `pg_dump` | You patch the OS, own uptime/backups, single node |
| Fly.io (EU regions, e.g. fra/ams) | Dockerfile deploy + Fly Postgres or external PG | Easy deploys, scaling, TLS handled | US company (data in EU region, but CLOUD Act exposure to discuss with customers), Postgres is unmanaged-ish |
| Render (Frankfurt) | Web service + managed Postgres | Managed DB/backups, zero ops | Pricier, US company, cold starts on cheap tiers |
| Supabase (EU) + separate API host | Supabase Postgres/storage, this API on Fly/Render/Hetzner | Managed PG + storage + backups | Two vendors; you still host the API (this code doesn't use Supabase Auth/RLS) |

**Recommendation:** start on a Hetzner VPS with compose + Caddy (automatic
HTTPS), `STORAGE_DRIVER=local` on the volume (or Hetzner Object Storage via
the S3 driver), daily `pg_dump` + volume snapshot to a second EU location,
and the jobs cron above. It matches per-product-line pricing economics, keeps
all customer data in the EU under one DPA, and the Dockerfile/compose setup
ports unchanged to Fly/Render if scale or a customer's procurement demands it.

## Security / GDPR notes

- Passwords bcrypt-hashed; refresh/magic/share tokens stored only as SHA-256
  hashes, expiring, single-purpose; share + supplier tokens shown once.
- Security headers, CORS allowlist, rate limits, body/upload size caps,
  zod validation, HTML escaping/sanitization on rendered pages, non-root
  container, production boot refuses missing/short `JWT_SECRET`.
- GDPR: EU hosting (above), export (`GET /api/orgs/:orgId/export`) and
  erasure (`DELETE /api/orgs/:orgId`, `DELETE /api/auth/me`) endpoints,
  access logging on share links, audit + hash-chained activity logs.
  You still need: a DPA template for customers, sub-processor list (host,
  SMTP, object storage), privacy notice, retention policy for paper-request
  addresses and access logs, and backups encryption. Supplier emails/names
  and paper-request addresses are personal data — treat exports accordingly.
- Not yet: MFA, SSO/SAML, email verification / password reset, invite emails
  for non-registered members, virus scanning of uploads, presigned S3
  downloads (files are write-only via API today — retrieval is via storage
  access; add an authenticated download endpoint before promising it).

## Tests

```bash
npm test        # vitest
npm run build   # tsc
```

Unit: JWT sign/verify/expiry/tamper, magic-token hashing/expiry, hash-chain
verify + tamper detection, 90/30/7 alert buckets + expiry status, the full
permission matrix, state summary + HTML sanitization.
Integration: **pg-mem** running the real SQL migrations, then `app.inject`
end-to-end: health/public 404s, auth validation, register → product line →
project → state (auto-snapshot) → comment → approve/lock/unlock, refresh
rotation, supplier magic-link upload → accept, watchlist → admin OJ change →
alert → jobs (idempotent second run), hosted instructions + paper request,
share-link create/read/revoke with access count, free-reviewer permissions,
org export. pg-mem is an in-memory Postgres emulation — it covers this SQL
(JSONB, constraints, `ON CONFLICT`) but is not a substitute for a smoke test
against real Postgres 16 via compose before launch.

## Roadmap / limitations

- Real OJ/EUR-Lex change feed instead of manual admin updates; standards
  catalogue curation + cessation dates.
- Authenticated file download + AV scanning; presigned URLs for S3.
- Invite emails, password reset, email verification, MFA/SSO.
- Optimistic-concurrency conflict UI using `baseVersion`; CRDT/OT is out of
  scope (last-write-wins + snapshots is the current contract).
- Billing hooks keyed to product lines (count `product_lines` per org) —
  intentionally no seat metering.
- Redis-backed rate limiting / multi-replica; structured log shipping;
  metrics/alerting.
