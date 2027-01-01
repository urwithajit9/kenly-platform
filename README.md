# kenly-platform

Hand-written backend for Kenly: database, public API, embeddable widget and contracts.

```text
apps/api/            Hono API on Cloudflare Workers (Hyperdrive → Supabase Postgres)
packages/shared/     zod schemas, OpenAPI generation, limits, question upload parser
packages/widget/     <kenly-quiz> web component (≤ 12 KB gzip, currently ~6 KB)
packages/react/      @kenly-dev/react wrapper
packages/{docusaurus,astro,vitepress}/  @kenly-dev plugins for those docs tools (publishing: docs/NPM.md)
supabase/            migrations, seed, pgTAP tests
scripts/             db-test.sh, validate-questions.ts, backup.sh
.github/workflows/   ci.yml, deploy.yml, release.yml (npm packages), backup.yml
docs/adr/            decision records
```

## Local development

```sh
pnpm install
supabase start     # Postgres 16 with pgTAP on 127.0.0.1:54322 (or your own on that port)

# Once per machine: the test settings in .env.test (git-ignored; names listed in .env.test.example)
evnx add custom PGHOST=127.0.0.1 PGPORT=54322 PGUSER=postgres PGPASSWORD=postgres \
  TEST_PG_ADMIN_URL=postgres://postgres:postgres@127.0.0.1:54322/postgres \
  --env-name test --example .env.test.example --yes

evnx run --env-name test -- pnpm db:test                            # migrations + seed + pgTAP
evnx run --env-name test -- pnpm -r --workspace-concurrency=1 test  # unit, API integration, widget
pnpm size          # widget budget
pnpm openapi       # regenerate packages/shared/openapi.json
cp apps/api/.dev.vars.example apps/api/.dev.vars && pnpm --filter @kenly/api dev
```

`evnx run` gives the command the values in `.env.test`, ahead of anything exported in your shell, so a
production `PGPASSWORD` can't reach the tests. Without evnx, set the same variables yourself, e.g.
`PGHOST=127.0.0.1 PGPORT=54322 PGUSER=postgres PGPASSWORD=postgres pnpm db:test`. CI sets them in
`.github/workflows/ci.yml` (no password: its Postgres uses trust authentication).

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
2. `wrangler hyperdrive create kenly --connection-string=<pooled Supabase URL>`; put the id in
   `apps/api/wrangler.toml`.
3. `wrangler secret put` for BADGE_SIGNING_SECRET (`k1:<random>`), CLIENT_HASH_SECRET,
   TURNSTILE_SECRET, TURNSTILE_SITE_KEY, RESEND_API_KEY, ALERT_EMAIL.
4. Cloudflare Pages projects: `kenly-cdn` (widget, cdn.kenly.dev) and the web app.
5. GitHub secrets listed in the workflows, and a `production` environment with required reviewers.
