# devproof-platform

Hand-written backend for DevProof: database, public API, embeddable widget and contracts.

```text
apps/api/            Hono API on Cloudflare Workers (Hyperdrive → Supabase Postgres)
packages/shared/     zod schemas, OpenAPI generation, limits, question upload parser
packages/widget/     <devproof-quiz> web component (≤ 12 KB gzip, currently ~6 KB)
packages/react/      @devproof/react wrapper
supabase/            migrations, seed, pgTAP tests
scripts/             db-test.sh, validate-questions.ts, backup.sh
.github/workflows/   ci.yml, deploy.yml, backup.yml
docs/adr/            decision records
```

## Local development

```sh
pnpm install
# Postgres 16 with pgTAP on port 54322 (or `supabase start`)
PGHOST=127.0.0.1 PGPORT=54322 PGUSER=postgres pnpm db:test   # migrations + seed + pgTAP
pnpm test          # unit, API integration (uses the same Postgres), widget
pnpm size          # widget budget
pnpm openapi       # regenerate packages/shared/openapi.json
cp apps/api/.dev.vars.example apps/api/.dev.vars && pnpm --filter @devproof/api dev
```

The seed creates tenant `acme` with the published quiz `acme/env-mastery` (69 questions, enough for
the 3x pool rule on every track).

## Moderation

Staff-only commands for the weekly pass (directory listings, badge names, reports, revocations,
ceilings, suspensions). They need a privileged connection string and never run in the Worker:

```sh
MODERATION_DATABASE_URL=postgres://... pnpm moderate summary
pnpm moderate help
```

## What you still do by hand (accounts and secrets)

1. Create the Supabase projects (production on Pro in US East, staging on free), enable email
   magic link and GitHub sign-in, and run `supabase db push`.
2. `wrangler hyperdrive create devproof --connection-string=<pooled Supabase URL>`; put the id in
   `apps/api/wrangler.toml`.
3. `wrangler secret put` for BADGE_SIGNING_SECRET (`k1:<random>`), CLIENT_HASH_SECRET,
   TURNSTILE_SECRET, TURNSTILE_SITE_KEY, RESEND_API_KEY, ALERT_EMAIL.
4. Cloudflare Pages projects: `devproof-cdn` (widget, cdn.devproof.dev) and the web app.
5. GitHub secrets listed in the workflows, and a `production` environment with required reviewers.
