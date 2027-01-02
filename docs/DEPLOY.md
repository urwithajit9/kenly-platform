# Deploying Kenly

Dec 18, 2026 · production on Cloudflare (Workers, Pages, Hyperdrive, R2) and Supabase (Postgres, Auth and one Edge Function, US East). Staging is optional and off for now. See plan document 4 for why these services were chosen.

The first deploy takes about 15 minutes with `scripts/deploy-setup.sh`. After that, merging to `main` deploys to production automatically (`.github/workflows/deploy.yml`).

## 1. Accounts and tools

| You need | Notes |
|---|---|
| Cloudflare account with `kenly.dev` added as a zone | The free Workers plan is enough. Its 10 ms CPU limit is too low to render badge PNGs, so the Supabase Edge Function `badge-png` renders them (2 s CPU, 500,000 calls/month free) and R2 stores each one, so it is rendered once. |
| Supabase project in **US East (N. Virginia)** | One for production; another for staging if you want it |
| Resend account with `kenly.dev` verified | For badge codes, manage links, privacy links and alerts. Without it, emails are only logged. |
| Cloudflare Turnstile site (optional) | Bot check on quiz start |
| Tools | Node 20+, pnpm 10, `npx wrangler login`, Supabase CLI with `supabase login`, psql, openssl, dig. This project doesn't use the GitHub CLI: push with your username and a personal access token, and set secrets on github.com. |

## 2. Collect the Supabase values

In the Supabase dashboard (**Project Settings**):

| Variable | Where |
|---|---|
| `SUPABASE_URL` | API → Project URL |
| `SUPABASE_POOLER_URL` | **Connect** (top bar) → **Session pooler** (port 5432). Copy it exactly: the host can be `aws-0-…` or `aws-1-…`. Hyperdrive connects here. |
| `SUPABASE_DB_URL` | The **same** session pooler string. The direct connection (`db.<ref>.supabase.co`) is IPv6-only on the free plan, and GitHub runners and many home networks have no IPv6. |
| anon key | API → anon public key (for kenly-web, step 6) |
| `SUPABASE_JWT_SECRET` | Only for projects on the legacy JWT secret; new projects use JWKS and need nothing. |

In **Authentication → URL Configuration**, set Site URL to `https://kenly.dev` and add `https://kenly.dev/app` (and staging URLs) to Redirect URLs.

**Sign-in emails.** Supabase's built-in mailer sends about 2 emails an hour for the whole project, which blocks sign-ups. Send them through Resend instead:

1. Resend → API Keys → create `supabase-auth` with **Sending access** for `kenly.dev` only.
2. Authentication → Emails → **SMTP Settings** → enable custom SMTP: sender `noreply@kenly.dev`, name `Kenly`, host `smtp.resend.com`, port `465`, username `resend`, password = that key.
3. Authentication → **Rate Limits** → emails per hour: `30` (editable once custom SMTP is on).
4. Authentication → Emails → **Templates**: for Magic Link, Confirm signup, Invite user and Change email address, paste the subject and the HTML from `supabase/templates/` (run `pnpm auth-emails` to regenerate them; it prints the subjects). They use the same frame as Kenly's own emails.

## 3. DNS

Workers and Pages custom domains create their records when you deploy, as long as the zone is on Cloudflare. After the first deploy, check:

| Host | Serves |
|---|---|
| `api.kenly.dev` | Worker `kenly-api` (custom domain in `apps/api/wrangler.toml`) |
| `cdn.kenly.dev` | Pages project `kenly-cdn`. Add it under Pages → kenly-cdn → Custom domains. |
| `kenly.dev` | Worker `kenly-web` (from kenly-web's `wrangler.json`) |

For staging, use `api.staging.kenly.dev` and `staging.kenly.dev`.

## 4. Run the setup script (kenly-platform)

```bash
cd kenly-platform && git switch main && git pull
export KENLY_ENV=production
export SUPABASE_URL=https://<ref>.supabase.co
export SUPABASE_POOLER_URL='postgres://postgres.<ref>:<password>@aws-<n>-us-east-1.pooler.supabase.com:5432/postgres' # evnx:allow connection-string-credentials reason=false-positive
export SUPABASE_DB_URL="$SUPABASE_POOLER_URL"
export RESEND_API_KEY=re_...           # strongly recommended
export ALERT_EMAIL=you@example.com     # signature-mismatch and ceiling alerts
# KENLY_OWNER_EMAIL: leave unset on the first run (kenly.dev isn't up yet). After you sign up, run
#   KENLY_DATABASE_URL="$SUPABASE_DB_URL" KENLY_OWNER_EMAIL=you@example.com pnpm seed:kenly

DRY_RUN=1 bash scripts/deploy-setup.sh    # preflight checks, then what it will do
bash scripts/deploy-setup.sh
```

The script, step by step:

0. **Preflight** (read-only, also in a dry run). Checks the tools (git, curl, openssl, Node 20+, pnpm 10+, psql, Supabase CLI, dig), the branch and uncommitted changes, `wrangler` and `supabase` logins and kenly.dev's Cloudflare nameservers, the Supabase URL and session pooler string (same project, port 5432, no `[YOUR-PASSWORD]`) and a test connection, and the Resend key with kenly.dev's DKIM and DMARC records. Each problem prints a `fix:` line. If anything is NEEDED, the script stops before changing anything.

1. Applies migrations with `supabase db push`.
2. Creates Hyperdrive `kenly` on the session pooler, with query caching off (cached reads can be up to 60 s old after a write, and Kenly reads its own writes: a finished quiz looked unfinished when claiming the badge).
3. Writes the Hyperdrive id, `SUPABASE_URL` and `PNG_RENDER_URL` into `apps/api/wrangler.toml`. **Commit this change.**
   - 3b. Creates the R2 bucket `kenly-badge-images` and deploys the Edge Function `badge-png` (`supabase/functions/badge-png`).
4. Deploys the API Worker.
5. Generates `BADGE_SIGNING_SECRET` (`k1:…`), `CLIENT_HASH_SECRET` and `PNG_RENDER_KEY` once (the last on both the Worker and the function), and sets the optional secrets you exported.
6. Creates Pages `kenly-cdn` and deploys the widget.
7. Creates the R2 bucket `kenly-backups` and a read-only role `kenly_backup`.
8. Seeds Kenly's own 11 quizzes (`kenly/git-essentials`, `kenly/docker`, …).
9. Prints the GitHub secrets to add (section 5; add them at github.com → Settings → Secrets and variables → Actions). It also writes the backup URL and passphrase to `.deploy-secrets-production`. That file is git-ignored. Save the passphrase in a password manager, then delete the file.
10. Smoke-tests `/health`, a seed quiz and the `badge-png` function (it must answer 403 without the key).

Re-running is safe: existing resources and secrets are kept. `ROTATE=1` replaces the signing secrets; read section 8 first.

## 5. GitHub Actions secrets (kenly-platform)

| Secret | Value |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Token with Workers Scripts, Pages, Hyperdrive and R2 edit for the account |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare dashboard sidebar |
| `SUPABASE_ACCESS_TOKEN` | supabase.com → Account → Access tokens |
| `SUPABASE_DB_URL` | Session pooler string (same as in step 4) |
| `BACKUP_DATABASE_URL`, `BACKUP_PASSPHRASE`, `R2_BUCKET` | From the script |
| `R2_ENDPOINT` | `https://<account-id>.r2.cloudflarestorage.com` |
| `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | R2 → Manage API tokens → object read/write on the bucket |
| `WEB_REPO_TOKEN` | Fine-grained token for `kenly-web` with contents and pull-requests write; lets the deploy open the API-client PR |

And one **variable** (Variables tab): `SUPABASE_PROJECT_REF` (the project ID, e.g. `wyxwtukxfgwstlfpgjwf`), used to deploy the `badge-png` function.


**Turn deploys on last.** `deploy.yml` runs only when the repository variable `DEPLOY_ENABLED` is `true`. Until then, pushes to `main` run CI only. After all the secrets above are set, add the variable under **Settings → Secrets and variables → Actions → Variables**.

## 6. Deploy kenly-web

In kenly-web, under **Settings → Secrets and variables → Actions**:

- **Variables:** `VITE_API_URL=https://api.kenly.dev`, `VITE_WEB_URL=https://kenly.dev`, `VITE_WIDGET_URL=https://cdn.kenly.dev/widget.js`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`.
- **Secrets:** `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.

Run the **Deploy** workflow, or deploy from your machine:

```bash
cd kenly-web && bun install
VITE_API_URL=https://api.kenly.dev VITE_WEB_URL=https://kenly.dev VITE_WIDGET_URL=https://cdn.kenly.dev/widget.js \
VITE_SUPABASE_URL=https://<ref>.supabase.co VITE_SUPABASE_PUBLISHABLE_KEY=<publishable key> bun run build
npx wrangler deploy
```

## 7. Check the deploy

1. `curl https://api.kenly.dev/health` returns `{"ok":true}`.
2. Open `https://kenly.dev/q/kenly/git-essentials`, pass a track, and claim a badge. The code should arrive by email.
3. The verify page shows "Valid badge" and "Holder: Email confirmed", and its badge image loads. `curl -sI https://api.kenly.dev/v1/verify/<code>/badge.png` shows `content-type: image/png` (if it shows `image/svg+xml`, the function failed: see its logs under Supabase → Edge Functions → badge-png).
4. Sign up at `https://kenly.dev/app`, create a workspace, and walk through Setup.
5. Run the **Backup** workflow once by hand, and check that a `.enc` file appears in R2.

## 8. Day-2 notes

- **Pause new attempts:** set `SESSIONS_ENABLED=false` in `wrangler.toml` vars and deploy. Running attempts can still finish.
- **Moderation:** `MODERATION_DATABASE_URL=$SUPABASE_DB_URL pnpm moderate summary`. Other commands: `offers` and `sponsor-leads <offer>`.
- **Rotating the badge signing key:** set the new secret as `k2:<hex>` and move the old one into `BADGE_SIGNING_SECRETS_OLD` (`k1:<hex>`), so existing badges still verify. Never just replace it: every badge would show as altered.
- **Rotating `CLIENT_HASH_SECRET`:** safe at any time. It only resets rate limits and cooldowns.
- **Badge PNGs:** rendered by the `badge-png` Edge Function and kept in the R2 bucket `kenly-badge-images` under `badge/<code>/<hash>.png`. When the drawing changes (revoked, sponsor ends), the hash changes and a new image is rendered. If the function is down, the API serves the SVG for five minutes. To render in the Worker instead (Workers Paid), remove `PNG_RENDER_URL` from `wrangler.toml`.
- **Restore a backup:** download the `.enc` file, then run `openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in kenly-<date>.dump.enc -out kenly.dump -pass env:BACKUP_PASSPHRASE`, then `pg_restore --no-owner --no-privileges -d <target> kenly.dump`. The passphrase is in the evnx vault `kenly-platform-deploy/production`. The dump has no extensions: in an empty database, first create the schema `extensions` with `pgcrypto`, `pg_trgm` and `uuid-ossp` in it. The error `schema "public" already exists` is harmless. Tested on Dec 31, 2026.
- **Staging:** set `KENLY_ENV=staging` with the staging project's values. Everything gets a `-staging` suffix and the `staging.kenly.dev` hosts.

## Question generation (kenly-qgen, plan 7)

The admin's **Questions → Generate from docs** calls the kenly-qgen job API on Modal. Set two Worker secrets once:

```bash
cd apps/api
printf '%s' 'https://<workspace>--kenly-qgen-api.us-east.modal.run' | npx wrangler secret put QGEN_API_URL
# the token from kenly-qgen's .env, without printing it:
(cd ../../../kenly-qgen && evnx get KENLY_QGEN_API_TOKEN --reveal) | npx wrangler secret put QGEN_API_TOKEN
```

Without them the button answers "Generation is not set up on this server". A workspace can generate only from its own allowed domains (Kenly's own workspace from any site), up to 5 runs a day; jobs and their drafts are kept in `qgen_jobs`.

## Kenly's own quizzes: the admin is the source of truth

Kenly's workspace is the first user of its own admin. `content/kenly-quizzes/*.md` only bootstraps it:
`pnpm seed:kenly` creates missing quizzes and adds questions whose id isn't there yet, and never changes
what was edited, retired or re-configured in the admin. New questions (hand-written, or drafted with
**Questions → Generate from docs**) are reviewed and imported in the admin.
`KENLY_SEED_OVERWRITE=1 pnpm seed:kenly` restores the files over the database: a deliberate reset only.

## Quizzes per workspace

A workspace may have **3** live quizzes (draft or published; archived ones don't count), enough for one product's tool, its topic and one more. Kenly's own workspace is unlimited. The database enforces it (`tenants.max_quizzes`, trigger `quizzes_limit`), and the admin shows "2 of 3 quizzes". Workspaces can't change their own limit. To change one:

```sql
update tenants set max_quizzes = 5 where slug = '<workspace>';     -- or null for unlimited
```

`pnpm seed:kenly` keeps Kenly's workspace unlimited.
