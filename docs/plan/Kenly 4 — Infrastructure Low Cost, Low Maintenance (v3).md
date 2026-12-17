# Kenly 4 — Infrastructure: Low Cost, Low Maintenance (v3)

Dec 17, 2026 · @Ajit-megaproject

Kenly runs on three managed services (Cloudflare, Supabase and Resend) with no servers to patch, targeting under 2 hours of upkeep per month. v3 removes payments and Lovable, fixes the region at US East, and connects the Worker to Postgres through Hyperdrive.

## Topology

Visitors and tenants reach Cloudflare: the web app Worker on kenly.dev, the API Worker on api.kenly.dev, and the widget files on cdn.kenly.dev. The API Worker reaches Supabase Postgres (US East) through Hyperdrive and sends email through Resend. The admin app also talks to Supabase Auth and Postgres directly, under RLS. GitHub Actions is the only way anything changes.



## Service inventory and monthly cost

Fixed cost at launch is about $31 per month. Prices come from vendor pages and pricing summaries found by search on 2026-10-29; confirm each on the vendor's page before paying.

| Service | Role | Plan and limits | Cost |
| --- | --- | --- | --- |
| Supabase | Postgres, Auth, RLS | Free: 500 MB database, no automatic backups, projects pause after 1 week idle. Pro: 8 GB database, 250 GB egress, daily backups kept 7 days, 100,000 MAU | Free for development; Pro $25/mo for production |
| Cloudflare Workers | API, server-rendered web app, cron | Free: 100,000 requests/day, 10 ms CPU per call. Paid: from $5/mo, 10 million requests/mo included, then $0.30 per million | $0 at launch. Badge PNGs are rendered by a Supabase Edge Function and cached in R2 (decision below); move to Paid ($5/mo) if free limits are reached |
| Supabase Edge Functions | Badge PNG rendering (`badge-png`) | Free: 500,000 calls/month, 2 s CPU per request ([limits](https://supabase.com/docs/guides/functions/limits)) | $0; each badge image is rendered once, then served from R2 |
| Cloudflare Hyperdrive | Pooled Postgres connections for the Worker | Included in both Workers plans; Free allows 100,000 queries/day, Paid is unlimited ([Hyperdrive pricing](https://developers.cloudflare.com/hyperdrive/platform/pricing/)) | $0 |
| Cloudflare Pages, DNS, CDN | Widget files on cdn.kenly.dev | Static asset requests are free and unlimited; basic DNS, CDN and WAF on the free plan | $0 |
| Cloudflare Turnstile and R2 | Bot check, backup storage | Free tiers (confirm R2's free storage allowance) | $0 |
| Resend | Transactional email | Free: 3,000 emails/mo, 100/day. Pro: $20/mo for 50,000 | $0, or $20 if volume passes the free caps |
| GitHub | Repositories, CI | Free tier for private repos and Actions (confirm included minutes) | $0 |
| Sentry, uptime monitor | Errors, uptime | Free tiers (confirm limits) | $0 |
| Domain | kenly.dev | Registrar price, estimated | About $1/mo |

**Fixed cost by stage**

| Stage | Fixed cost per month |
| --- | --- |
| Build (weeks 0 to 8) | About $1: the domain; Supabase, Workers and Hyperdrive on free tiers |
| Launch (first outside tenant) | About $26: Supabase Pro $25, domain $1. Workers stay on Free while PNGs render on Supabase. |
| Growth (about 10 tenants) | About $31 to $51: the same, plus Resend Pro $20 if email passes the free caps |

**Sources:** [Supabase pricing](https://supabase.com/pricing), [Supabase docs pricing](https://supabase.com/docs/pricing), [Cloudflare Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), [Cloudflare Pages Functions pricing](https://developers.cloudflare.com/pages/functions/pricing), [Resend pricing](https://resend.com/pricing).

**Decisions (Dec 18, 2026)**

| Question | Choice | Why |
|---|---|---|
| Workers plan at launch | Free | Badge PNGs (resvg) need more than the free 10 ms CPU, so the Supabase Edge Function `badge-png` renders them and R2 keeps each image. Alternatives considered: Workers Paid at $5/mo (simplest, no extra part) and SVG only (no share previews). |
| Staging | None for now | Production only; staging comes back with `KENLY_ENV=staging` when needed. |
| Email | Resend free plan, shared with another project | 3 domains, but 100 emails/day and 3,000/month in total. |

## Environments and deployment

Three environments, all deployed by GitHub Actions; nobody deploys from a laptop.

| Environment | Where it runs | Notes |
| --- | --- | --- |
| Local | Postgres 16 (or `supabase start`), the API on Node (`pnpm --filter @kenly/api dev:node`, which also serves the widget), `bun run dev` for the web app | Seeded with tenant `acme`; the admin runs in demo mode without Supabase settings |
| Staging | A Supabase project in a separate free organization, staging Workers (api.staging, staging web app), a staging branch of the CDN project | A second project in the paid organization would add compute cost; free projects pause when idle, so staging wakes on the first CI run |
| Production | Supabase in US East (Free until the first outside tenant, then Pro), production Workers, CDN production branch | Deployed on every merge to `main` while there is no staging (Dec 18, 2026); back to tagged releases once staging exists |

| Trigger | What the pipeline does |
| --- | --- |
| Pull request | Typecheck, pgTAP RLS tests and API integration tests on a Postgres service container, unit and widget tests, widget size check, OpenAPI diff, dependency audit |
| Merge to main | Apply migrations to staging, deploy the staging Worker and widget, smoke test, open the API-client pull request in kenly-web |
| Tag `v*` | After manual approval on the `production` environment: apply migrations, deploy the Worker, publish the versioned widget file, run a smoke test |
| Weekly schedule | Database backup job (see backups) |

**Rollback.** Workers and Pages keep earlier versions, so a bad release is rolled back by redeploying the previous tag. Database changes are not rolled back; they are fixed forward, and destructive changes ship in two steps (document 2).

## Domains, DNS and caching

DNS lives in Cloudflare so the CDN, Worker routes and Turnstile need no extra setup.

| Hostname | Served by | Cache rule |
| --- | --- | --- |
| kenly.dev | Web app Worker (server-rendered) | Hashed assets immutable; pages rendered per request |
| api.kenly.dev | Worker | Per route: quiz metadata 5 min, verify 1 hour, directory 15 min, sessions never |
| cdn.kenly.dev | Pages project `kenly-cdn` for widget files | `/v1/widget.<hash>.js` immutable for a year; `widget.js` loader 5 minutes; CORS open for scripts |
| Email records | SPF, DKIM and DMARC for the sending domain | Set once when Resend is verified |

- **Purging.** Publishing a quiz, revoking a badge or changing badge visibility deletes the affected cache entries from the Worker.
- **Security headers** added by the Worker on kenly.dev: HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and a CSP allowing only the app's own scripts, `challenges.cloudflare.com` for Turnstile, and connections to `api.kenly.dev` and the Supabase project.
- **Framing.** `frame-ancestors 'none'` everywhere except `/embed/*`, which any site may frame.
- **Turnstile and rate limits** protect session start; limits live in the Worker (document 2).

## Security baseline and secrets

| Secret | Lives in | Rotation |
| --- | --- | --- |
| Supabase service-role key | Worker secret only | On suspicion, or yearly |
| Badge signing secret with key id | Worker secret | Yearly, using the key id so old badges still verify |
| Daily salt seed for client hashes | Worker secret | Yearly |
| Turnstile and Resend secrets | Worker secrets | Yearly |
| Database connection string | The Hyperdrive config (not readable from code) | On suspicion, or yearly |
| Legacy Supabase JWT secret (only for projects without signing keys) | Worker secret | With the Supabase project |
| Supabase URL and anon key | Public, in the web app's build settings | Not secret; safe because of RLS |
| CI tokens: scoped Cloudflare token, Supabase access token and database URL, read-only backup database role, R2 keys, backup passphrase, a token for opening pull requests in kenly-web | GitHub Actions secrets | Yearly |

- **No secrets in the web repository.** GitHub secret scanning and push protection are on in both repositories.
- **Accounts.** Two-factor on every vendor account, a hardware key for Cloudflare, GitHub and Supabase owners, and a shared password manager.
- **Least privilege.** The Cloudflare token covers only Workers, Pages and DNS; the backup role can only read.
- **Dependencies.** Dependabot weekly and an audit step in CI.
- **Edge protection.** Cloudflare managed WAF rules and bot fight mode on the free plan, with rate limiting in the Worker.
- **Logs carry no personal data.** No emails or names are written to logs.
- **Kill switch.** Setting `SESSIONS_ENABLED=false` stops new sessions within seconds if scoring is ever compromised, and badges can be revoked per tenant with `revoke_certificate`.

## Observability and alerting

Everything runs on free tiers, and only four conditions are allowed to interrupt you.

| Signal | Tool | Notes |
| --- | --- | --- |
| Uptime | A free external monitor on `/health` for the API and the web app | Check frequency on free plans varies; confirm |
| Errors | Sentry free tier for the Worker and the web app | New-issue alert |
| Logs | Cloudflare Workers Logs | The free plan keeps 200,000 events a day for 3 days; paid keeps 7 days ([Cloudflare docs](https://developers.cloudflare.com/workers/platform/pricing/)) |
| Product metrics | `events` and rollup tables | Dashboards in the admin app (document 2) |
| Database size | A weekly job comparing size with the plan's 8 GB | Emails above 70% |
| Spend | Vendor billing alerts and Supabase's spend cap on Pro | Prevents surprise bills |
| Real-user speed | Cloudflare Web Analytics | Cookieless |

**Alerts that interrupt you:** the API is down for 5 minutes, error rate stays above 5% for 10 minutes, a badge signature mismatch is logged, or the weekly backup fails. Everything else goes into a weekly digest email.

## Backups and disaster recovery

Targets: lose at most 24 hours of data (RPO) and be back within 4 hours (RTO).

- **Daily backups** come with Supabase Pro and are kept for 7 days. The Free plan has no automatic backups, which is one reason production must be on Pro ([Supabase pricing](https://supabase.com/docs/pricing)).
- **Weekly off-vendor dump.** `backup.yml` runs `scripts/backup.sh`: `pg_dump` with a read-only role, AES-256 encryption with a passphrase from GitHub secrets, upload to R2, and pruning to the last 8 dumps.
- **Monthly restore drill.** Restore the latest dump into a scratch Supabase project and run the RLS and smoke tests against it; a backup that was never restored is not trusted.
- **Point-in-time recovery** is not planned at launch; check Supabase's add-on and price if the 24-hour RPO becomes too loose.

**Restore steps**

1. Create a new Supabase project and apply `supabase/migrations`.
2. Load the latest dump data.
3. Point the Hyperdrive config at the new database, and set the new Supabase URL and anon key in the web app's build settings, taken from the password manager.
4. Redeploy the last good tag.
5. Run the smoke test, then switch the API hostname.
6. Note the incident and what changed.

**Deletion requests and backups.** Deleted personal data can remain in backups until they expire, at most 8 weeks; the privacy policy says so.

## Scaling triggers

Pay for more only when a signal crosses its line, and try the free fix first.

| Signal | Threshold | First action | Cost if it continues |
| --- | --- | --- | --- |
| Database size | Over 6 GB of the 8 GB included | Tighten retention, drop unused indexes | $0.125 per extra GB per month |
| Worker requests | Nearing the 10 million a month included | Cache more at the edge | $0.30 per extra million |
| Database CPU or memory | Above 70% for days | Add indexes, slow the rollups | Larger Supabase compute size |
| Egress | Near 250 GB a month | Cache verify and directory responses longer | Per-GB overage |
| Email | Over 100 a day or 3,000 a month | Trim notification emails | Resend Pro, $20 a month |
| Sessions | Over 15,000 a month across tenants | Review rollup and index plan | Compute upgrade |
| One tenant near its ceiling | 80% of its monthly ceiling (automatic email) | Check the traffic is genuine, then raise `tenants.session_ceiling` | Within the rows above |

Supabase's Team plan ($599 per month) is only for needs such as SOC 2 or SSO and is not planned. Figures are from the pricing pages cited in the cost section.

## Maintenance runbook

The target is under 2 hours of upkeep per month, about 105 minutes.

| Cadence | Task | Time |
| --- | --- | --- |
| Weekly | Read the digest (errors, uptime, usage); confirm the backup job is green; clear the moderation queue with `pnpm moderate summary`, then `listings`, `names` and `reports` | 15 min |
| Monthly | Merge Dependabot updates; compare spend with alerts; check Supabase's advisor for security and performance notes; review tenants near their monthly ceiling | 45 min |
| Quarterly | Run the restore drill; review the RLS test matrix; update the public subprocessor list | 1 hour, outside the monthly budget |
| Yearly | Rotate secrets; renew the domain; have legal documents reviewed | Half a day |

Anything that needs more than this is a sign to automate it or to drop a feature.

## Vendor lock-in and exit paths

Business logic stays in plain TypeScript and SQL that run anywhere, so each vendor can be replaced.

| Vendor | What ties you to it | Exit path | Effort |
| --- | --- | --- | --- |
| Supabase | Auth users and RLS conventions; the data is plain Postgres | Any managed Postgres plus another auth library | Days to 2 weeks |
| Cloudflare Workers | Rate-limit binding, Hyperdrive, cron triggers | Hono already runs on Node (`dev-node.ts`); swap rate limiting and cron | Days |
| Cloudflare Pages | Nothing beyond static hosting for the widget | Any static host | Hours |
| TanStack Start on Workers | The nitro preset | Other nitro presets (Node, Vercel, Netlify) | Hours |
| Resend | An API key and DNS records | Any email API or SMTP | Hours |
| GitHub | Actions workflow syntax | Another CI service | Days |

With payments removed, Supabase Auth is now the stickiest choice, and it is still days of work to leave.
