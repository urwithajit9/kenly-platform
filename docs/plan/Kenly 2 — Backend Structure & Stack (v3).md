# Kenly 2 — Backend Structure & Stack (v3)

Dec 17, 2026 · @Ajit-megaproject

The backend is built: Supabase Postgres with RLS on every table, a Hono API on Cloudflare Workers reaching the database through Hyperdrive, and one zod contract that generates the OpenAPI file, the widget's types and the web app's client. v3 removes billing and payments and documents what the code does.

## Stack decisions

Two managed services carry everything: Supabase for data and login, Cloudflare for the public API, scheduled jobs and edge caching. Neither needs a server to patch.

| Layer | Choice | Why | Fallback |
| --- | --- | --- | --- |
| Database and auth | Supabase Postgres (US East), RLS, Supabase Auth with GitHub and email links | Data, tenant-admin login and isolation in one managed place; plain Postgres stays portable | Neon with Auth.js, or any Postgres |
| Public runtime API | Hono (TypeScript) on Cloudflare Workers | Edge caching, rate limiting, Turnstile, cron triggers | Hono also runs on Node, Bun and Deno |
| Worker to database | Hyperdrive with postgres.js (ADR 0001) | Pooled connections, single-statement atomic writes, and the whole API tested against the real schema | supabase-js over HTTPS |
| Admin app data access | supabase-js from the web app with the member's JWT, under RLS | Fast to build; isolation is enforced in the database | A tenant admin API in the Worker |
| Contracts | zod schemas in packages/shared → openapi.json → generated client in kenly-web | One source of truth for Worker, widget and web app | None |
| Image rendering | SVG drawn in the Worker, converted to PNG with resvg-wasm and bundled DejaVu fonts | Badge and social images drawn from database rows | Pre-render on issue and store in R2 |
| Email | Resend | Free tier covers launch volume | Postmark or Supabase SMTP |
| Bot protection | Cloudflare Turnstile on session start | Free and privacy-friendly | hCaptcha |
| Scheduled work | Cloudflare Cron Triggers calling SQL functions | One scheduler, no extra service | GitHub Actions schedules |

Payments are gone: Kenly is free (ADR 0002), so there is no merchant of record, checkout or payment webhook.

## Architecture and the scoring flow

1. The widget fetches quiz metadata (`GET /v1/quizzes/{tenant}/{quiz}`, edge cached).
2. On a track click it gets a Turnstile token and calls `POST /v1/sessions`. The Worker checks the kill switch, rate limit, Turnstile, embed origin and monthly ceiling, draws questions from the track's pool, shuffles each question's options, stores only a hash of the session token, and returns questions without any answer key.
3. Each answer goes to `POST /v1/sessions/{id}/answers` with the session token. The Worker maps the shown option back to the original index, stores the answer once, and returns the verdict for that question only.
4. `POST /v1/sessions/{id}/complete` scores the attempt, applies flags, and returns the band, call to action, up to three missed questions with product hooks, and whether a badge can be claimed.
5. Optional: `POST /lead` with consent, and `POST /certificate` with a display name.

The answer key, token hashes and scoring stay in the Worker and the database. The admin app does not use this path; it talks to Supabase directly under RLS.

## Repository structure

> Since the core/modules restructure, shared code lives in `apps/api/src/core/` and product code in `apps/api/src/modules/{leads,skills}/`; document 5 has the current layout. The tree below shows the earlier layout.

```text
kenly-platform/
  apps/api/
    src/
      index.ts                Worker entry: fetch handler and cron triggers
      app.ts                  Hono app, middleware, CORS, routing, errors
      env.ts                  bindings and injected dependencies
      routes/
        sessions.ts           start, answer, complete, lead, certificate claim
        public.ts             quiz metadata, directory, verify, badge image, report,
                              badge manage, privacy requests, beacons
        admin.ts              domain proof, API keys, webhook test (member JWT); lead export (API key)
      lib/
        scoring.ts            pure scoring, draws, option mapping, bands, CTA choice
        cert.ts               codes, canonical snapshot, HMAC signing with key ids
        names.ts              display-name rules and review list
        crypto.ts             tokens, hashes, HMAC, client hash with a daily salt
        webhooks.ts           queueing, signing, delivery with backoff
        auth.ts               Supabase JWT verification (JWKS or legacy secret)
        turnstile.ts, ratelimit.ts, email.ts, http.ts, validate.ts
        render/badge.ts       1200 x 630 badge SVG
      jobs/index.ts           cron dispatch and ceiling warnings
    scripts/dev-node.ts       the API on Node for local work, also serving the widget
    test/                     unit tests and API integration tests
    wrangler.toml
  packages/
    shared/                   zod schemas, openapi.json, limits, question upload parser
    widget/                   <kenly-quiz> (document 3)
    react/                    @kenly/react
  supabase/
    migrations/               schema, functions, RLS, member functions
    seed.sql                  demo tenant "acme" with a published 69-question quiz
    tests/rls.test.sql        pgTAP isolation and privilege tests
    tests/local/              Supabase stand-ins for plain-Postgres CI
  scripts/                    db-test.sh, validate-questions.ts, backup.sh
  .github/workflows/          ci.yml, deploy.yml, backup.yml
  docs/adr/, docs/gtm/
```

## Data model

The source of truth is `supabase/migrations/`. Every tenant-owned table carries tenant_id, and child tables use composite foreign keys on (id, tenant_id), so the database itself refuses a question that points at another tenant's quiz. gen_random_uuid() is built in; pg_trgm and pgcrypto live in the `extensions` schema.

**Tenancy and content**

| Table | Purpose and notable rules |
| --- | --- |
| tenants | Name, slug (unique), status, `session_ceiling` (null uses the default), consent text and its version |
| tenant_members | user_id and role: owner, admin or viewer |
| products | Target URL, domain, a generated `domain_token`, `domain_verified_at`, brand colour, logo, allowed embed origins |
| quizzes | Slug unique per tenant, status draft/published/archived, `config` (track sizes, pass mark, timing floor, cooldown), directory status |
| cta_rules | Score band to call to action (link, command or signup); three rules are created with each quiz at 0, 60 and 80 |
| questions | Level, text, 2 to 6 options, `correct_index` with a range CHECK, explanation, product hook, `external_id` for idempotent re-upload, a generated `text_hash`; exact duplicates among active questions are refused by a unique index |

**Attempts, leads, badges and events** (written only by the API)

| Table | Purpose and notable rules |
| --- | --- |
| sessions | Track, status, token hash, served question ids, per-question option order, client hash, origin host, UTM, expiry (2 hours), score, flags |
| session_answers | One final answer per position, stored as the original option index |
| leads | Lower-case email unique per tenant, consent must be true, consent version and time, soft delete |
| certificates | Snapshot of what the badge says, signature, manage-token hash, visibility, status valid/revoked/deleted, name review status; one badge per session |
| events | Server-side events plus three client beacons |
| daily_stats, question_stats | Hourly rollups for dashboards |
| api_keys | Hash and prefix only; the key is shown once |
| webhook_endpoints, webhook_deliveries | HTTPS endpoints with a generated signing secret; delivery queue with attempts |
| privacy_requests | Deletion or export requests confirmed by an emailed link |
| audit_log | Publishing, revocations, reports, domain proofs, member changes, privacy actions |

Removed in v3: `subscriptions` and `payment_events`.

**Database functions:** `create_tenant`, `publish_quiz` (refuses unless every pool holds 3x the questions served and a score-0 rule exists), `archive_quiz`, `request_listing` (needs a published quiz and a verified domain), `revoke_certificate`, `quiz_pool_counts`, `similar_questions` (trigram above 0.8), `tenant_month_sessions`, `tenant_members_with_email`, `add_member_by_email`, and the service-only jobs `job_expire_sessions`, `job_rollups` and `job_retention`. Each SECURITY DEFINER function pins its search path and checks the caller's role.

## Row Level Security

- **Two layers.** The anon role has no table or function grants; the public API reaches the database as the table owner through Hyperdrive. Tenant members use the authenticated role, where policies limit every row to their tenants.
- **Default deny.** A migration enables RLS on every table in the public schema, and a pgTAP test fails if any table has it off.
- **Content tables** (products, quizzes, cta_rules, questions, webhook_endpoints): any member reads, owners and admins write.
- **API-written tables** (sessions, answers, events, stats, certificates, deliveries): members read; inserts, updates and deletes are revoked.
- **Leads:** owners and admins only; they may only set `deleted_at`.
- **Column grants** stop members changing `session_ceiling`, `status`, `domain_verified_at`, `domain_token`, quiz `status` and `directory_status`, and stop anyone reading API-key hashes.
- **Tests:** 29 pgTAP assertions cover cross-tenant reads and writes, per-tenant slugs, role checks inside functions, column privileges, viewers and leads, anonymous access and composite-key integrity.

## Public runtime API

The Worker serves `api.kenly.dev`. Bodies are validated by the shared zod schemas, and the same schemas produce `openapi.json`.

| Endpoint | Purpose | Guard | Edge cache |
| --- | --- | --- | --- |
| GET /v1/quizzes/{tenant}/{quiz} | Quiz metadata, tracks, pass mark, Turnstile site key | None | 5 min |
| POST /v1/sessions | Start an attempt | Kill switch, rate limit, Turnstile, origin allowlist, monthly ceiling | No |
| POST /v1/sessions/{id}/answers | Submit one answer, get its verdict | Session token | No |
| POST /v1/sessions/{id}/complete | Score; repeat calls return the same result | Session token | No |
| POST /v1/sessions/{id}/lead | Opt in with email and consent | Session token, attempt finished | No |
| POST /v1/sessions/{id}/certificate | Claim a badge | Session token, passed and unflagged | No |
| PATCH / DELETE /v1/certificates/{code} | Change visibility or delete | Manage token | No |
| GET /v1/verify/{code} | Badge record and state | None | 1 hour |
| GET /v1/verify/{code}/badge.png (and .svg) | Server-drawn 1200 x 630 image | None | 1 day |
| POST /v1/verify/{code}/report | Report for moderation | Rate limit | No |
| GET /v1/directory?q= | Listed quizzes with counts and 30-day completions | None | 15 min |
| POST /v1/privacy/requests | Email a confirmation link; always 202 | Rate limit | No |
| POST /v1/privacy/confirm | Delete or export | One-time token, 24 hours | No |
| POST /v1/beacons | quiz_view, cta_click, cert_share (accepts text/plain for sendBeacon) | Rate limit | No |
| POST /v1/admin/products/{id}/verify-domain | Check DNS TXT (`_kenly.<domain>` or apex) or meta tag | Member JWT, owner or admin | No |
| POST /v1/admin/api-keys | Create a key, shown once | Member JWT, owner or admin | No |
| POST /v1/admin/webhooks/{id}/test | Signed test delivery | Member JWT, owner or admin | No |
| GET /v1/leads?since= | Lead export | Tenant API key with leads:read | No |
| GET /health | Database round trip | None | No |

Removed in v3: `POST /v1/webhooks/payments`.

**CORS.** No cookies are used anywhere, so the API answers CORS for any origin; embed origins are enforced at session start, where a session from a site not in `allowed_origins` gets 403 `origin_not_allowed` (kenly.dev's own pages are exempt).

**Diagnostic rule.** The CTA is the cta_rules row with the highest min_score at or below the score. `missed` lists up to three missed questions that have a product hook, so hooks appear only where the visitor was wrong.

**Errors** share one shape, `{ "error": { "code": "...", "message": "..." } }`: 400 validation, 401 bad token, 403 origin or Turnstile failure or ineligible badge, 404, 409 conflicting answer or unanswered questions, 410 expired, 429 rate limit or `ceiling_reached`, 503 `paused` when the kill switch is on.

## Scoring integrity and anti-abuse

Scoring happens only in the Worker, and the answer key never reaches a browser. These controls keep casual cheating and scripts out; they are not proctoring.

| Control | Rule | Default |
| --- | --- | --- |
| Answer key stays server-side | Questions are served without correct\_index; a verdict is returned only for the question just submitted, and answers are final | Always on |
| Random draws, shuffled options | Each session draws from the track's active pool and shuffles option order per question | Pool at least 3x questions served |
| Session token | 256 random bits, stored only as a SHA-256 hash, bound to one quiz | Expires in 2 hours |
| Bot check and rate limits | Turnstile at start; 6 starts per client per minute, 60 answers per session per minute | Tuned from traffic |
| Monthly ceiling | New sessions stop at the tenant's monthly ceiling | 10,000 |
| Kill switch | SESSIONS_ENABLED=false stops new sessions within seconds | Off |
| Origin allowlist | Widget sessions must start from an origin in products.allowed\_origins; hosted links are exempt | Required for embeds |
| Attempt cooldown | Another attempt by the same client on the same track inside the cooldown still runs, but is flagged and cannot earn a badge | 10 minutes |
| Timing check | A median time per answer below the floor marks the session too\_fast | 2 seconds |
| Repeat-client check | Many completed sessions from one client on one quiz mark it repeat\_client | 5 or more in 24 hours |
| Flagged sessions | Still see their result and diagnostic, but cannot claim a badge | Always on |
| Revocation | Tenants and Kenly can revoke any badge, and caches are purged | Immediate |

**What this does not stop.** A determined person can look answers up or share them. That is why badges say "Passed the Expert track" instead of "certified" (document 1), and why per-question stats flag questions that are suspiciously easy.

**Implementation notes.** `scoring.ts` is a pure function (answers and config in; score, band and flags out) covered by unit tests over every score combination. `client_hash` is HMAC-SHA256 of IP and user agent with a salt that rotates daily, so it cannot follow anyone across days. All numeric defaults live in `quizzes.config` and are starting points to tune from data.

## Certificates, verification and OG images

Badges are issued, signed and drawn on the server. Nothing the browser draws is authoritative.

- **Code.** `kn_` plus 26 base32 characters from 128 random bits, unique in the table, so codes cannot be guessed or enumerated.
- **Signature.** HMAC-SHA256 over a canonical string of the snapshot fields (code, tenant, product, quiz, track, display name, score, total, issued\_at), using a secret held in Worker settings. The verify route recomputes it; a mismatch shows "record altered" and raises an alert. A key id prefix lets the secret rotate.
- **Issue rules.** One badge per session, only for a completed, passing, unflagged session. The holder types the display name at claim time, and the response returns a one-time manage link.
- **Name safety.** Names are Unicode-normalised, 1 to 60 characters, using letters, digits, spaces and . - ' only, with no URLs or @. A blocklist check sends doubtful names to a review queue; until approved they show as "Verified developer" and the badge stays unlisted.
- **Visibility.** `unlisted` (default) is reachable by code, noindex and listed nowhere. `public` is indexable and eligible for the tenant's badge wall. `private` makes the verify page say the holder keeps it private. The manage link (code and token in the URL fragment) changes visibility or deletes the badge, which blanks the name and keeps an anonymous record.
- **Rendering.** The Worker draws a 1200 x 630 SVG from the database snapshot (all text escaped) and converts it to PNG with resvg-wasm and bundled DejaVu fonts; it is cached for a day. `badge.svg` serves the vector version. A PDF can follow from the same data.
- **Meta tags.** The web app renders the verify page on the server, so og:title, og:description and og:image come from the snapshot, for example "{display\_name} passed the {track} track of {quiz\_title}". Unlisted and private badges are noindex.
- **Verify page states.** Valid, revoked, unknown, private, and altered (signature mismatch, which also logs an alert). A Report button writes to audit\_log for moderation.
- **Survives deletion.** Archiving or deleting a quiz or tenant never removes issued badges, because the snapshot carries the text (data model, part 2).

## Privacy, consent and retention

Kenly collects little, keeps it briefly, and separates who is responsible for which data. This is a design baseline, not legal advice; have a lawyer review the terms and data processing agreement before accepting EU tenants.

| Data | Responsible party | Notes |
| --- | --- | --- |
| Leads (email, name, consent record) | Tenant is controller, Kenly is processor | A data processing agreement is part of the tenant terms; subprocessors are listed publicly |
| Badges and the public verify record | Kenly is controller | The holder controls visibility and can delete |
| Anonymous sessions, answers and events | Tenant is controller, Kenly is processor | No direct identifiers stored |

**Principles**

- No cookies and no third-party trackers in the widget. The session token lives in memory.
- Email is requested only after the result, with an unticked consent box naming the tenant. Tenants edit the text in Settings; every edit creates a new version, and the version and time are stored with the lead. Marketing from Kenly itself needs its own separate opt-in.
- Raw IP addresses are never stored; the Worker hashes them immediately with a daily-rotating salt.
- Badge display names are chosen by the holder and can differ from their real name.

**Retention**

| Data | Kept for |
| --- | --- |
| Sessions and answers | 90 days, then deleted; aggregates stay in daily\_stats |
| Events | 13 months |
| Leads | Until the tenant deletes them or the person asks; 30 days after tenant offboarding |
| Badges | Until the holder deletes or Kenly revokes |
| Webhook deliveries | 30 days |
| Audit log | 24 months |
| Backups | Daily Supabase backups roll off in about a week; weekly dumps after 8 weeks |

**Rights requests.** `POST /v1/privacy/requests` always answers 202, so it cannot reveal whether an email is known, and emails a one-time link (token in the URL fragment, valid 24 hours) only when the address has leads. Confirming a deletion marks the lead deleted at once, removes it from exports, and hard-deletes it within 7 days; confirming an export returns the person's data as JSON. Deleted data can persist in backups until they expire, which the privacy policy states.

**Region.** One primary region, US East. An EU-resident option can follow if tenants require it.

## Analytics events and question quality

Events are written by the API, not trusted from the browser (except beacons for clicks and shares), and rolled up hourly so dashboards read small tables. `origin_host` comes from the request, not from the client.

| Event | Emitted by | Key properties |
| --- | --- | --- |
| quiz\_view | Widget beacon | origin\_host, utm |
| session\_start | API | track, total |
| question\_answered | API | position, question\_id, correct, ms |
| session\_complete | API | score\_pct, band, passed, flagged |
| cta\_view | API at completion | cta\_type, min\_score |
| cta\_click | Widget beacon | cta\_type, band |
| lead\_submit | API | consent flags |
| cert\_issued | API | track, score\_pct |
| cert\_share | Verify page beacon | channel |
| verify\_view | API | referrer host |

**Tenant dashboard** (from daily\_stats and question\_stats): the funnel from view to start to completion to CTA click, pass rate, lead opt-in rate, per-question correct rate and median time, and attribution by origin\_host and utm.

**Question quality**

- **Duplicate detection at upload.** An exact match on the normalised text hash is rejected; trigram similarity above 0.8 is flagged for review.
- **Upload validation.** 2 to 6 options, correct\_index in range, no duplicate options, no empty fields, valid level, size limits per file, and idempotent re-upload by external\_id.
- **Calibration flags.** After 30 or more serves, a question over 95% correct (too easy), under 20% correct (too hard, or a wrong key) or with a median time three times the pool's lands in a needs-review list.
- **AI-assisted drafting (phase 3).** Drafts questions from a tenant's docs; a human approves each one, nothing is auto-published, and the audit log records the source.

## Webhooks and jobs

**Webhooks.** Tenants subscribe to `lead.created` and `certificate.issued`. Each delivery carries `Kenly-Signature: t=<unix>,v1=<hex>`, an HMAC-SHA256 of `<t>.<body>` with the endpoint's secret. Failed deliveries retry after 1, 5, 30, 120 and 720 minutes; after the fifth failure the owner is emailed. Deliveries are kept 30 days.

| Job | Cron | What it does |
| --- | --- | --- |
| Webhook delivery | Every minute | Sends due rows from webhook_deliveries |
| Rollups and expiry | Hourly | `job_rollups()` updates daily_stats and question_stats; `job_expire_sessions()` expires old attempts |
| Retention and ceiling | Daily 03:15 UTC | `job_retention()` purges per the retention table; owners are emailed once a month at 80% and 100% of the ceiling |
| Backup | Weekly (GitHub Actions) | Encrypted dump to R2 (document 4) |

## Testing and migration discipline

- **Migrations.** Supabase CLI timestamped SQL files are the only way the schema changes; applied files are never edited. Destructive changes ship in two steps. CI applies them to a fresh database on every run, and deploys apply them to staging before production.
- **RLS tests.** 29 pgTAP assertions, run in CI on plain Postgres with `supabase/tests/local/bootstrap.sql` standing in for Supabase's roles and `auth.uid()`.
- **Unit tests.** Scoring (bands, draws, option mapping round trips, monotonic scores, flags), CTA choice, signatures and key rotation, codes, display names, client hashes: 13 tests.
- **API integration tests.** 22 tests run the real Hono app against a migrated, seeded database: full attempt to badge, final answers, idempotent completion, expiry, flags, origin allowlist, rate limits, ceiling, Turnstile, kill switch, privacy export and delete, admin JWTs, API keys, domain proof, signed webhook retries, rollups and ceiling emails.
- **Contract.** `openapi.json` is generated from the zod schemas; CI fails if it is out of date, and deploys open a pull request that regenerates the client in kenly-web.
- **Upload parser.** 6 tests for JSON, CSV and Markdown parsing and row-level errors.
- **Seed data.** `supabase/seed.sql` creates tenant `acme` with a published, listed quiz of 69 questions (v2 said 40, which cannot pass the 3x rule).
