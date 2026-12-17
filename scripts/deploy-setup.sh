#!/usr/bin/env bash
# One-time setup of a Kenly environment on Cloudflare and Supabase (docs/DEPLOY.md).
# Safe to re-run: every step checks what already exists. DRY_RUN=1 prints the commands only.
#
#   KENLY_ENV=production|staging        (default production)
#   SUPABASE_URL=https://<ref>.supabase.co
#   SUPABASE_POOLER_URL=postgres://postgres.<ref>:<pw>@aws-<n>-us-east-1.pooler.supabase.com:5432/postgres  (session pooler) # evnx:allow connection-string-credentials reason=false-positive
#   SUPABASE_DB_URL=<same as SUPABASE_POOLER_URL>   (migrations, seeding, CI). The direct host db.<ref>.supabase.co
#     is IPv6-only on Supabase's free plan, and GitHub runners and many home networks have no IPv6.
#   Optional: RESEND_API_KEY, ALERT_EMAIL, TURNSTILE_SITE_KEY, TURNSTILE_SECRET, SUPABASE_JWT_SECRET,
#             GITHUB_REPO=urwithajit9/kenly-platform (sets Actions secrets with gh), KENLY_OWNER_EMAIL
#
#   bash scripts/deploy-setup.sh
set -euo pipefail
cd "$(dirname "$0")/.."

ENV_NAME="${KENLY_ENV:-production}"
DRY="${DRY_RUN:-0}"
if [ "$ENV_NAME" = staging ]; then
  WENV=(--env staging); SUFFIX="-staging"; API="https://api.staging.kenly.dev"; BRANCH=staging
else
  WENV=(); SUFFIX=""; API="https://api.kenly.dev"; BRANCH=main
fi
HD_NAME="kenly${SUFFIX}"
R2_BUCKET="kenly-backups${SUFFIX}"
WRANGLER=(npx --yes wrangler)

say() { printf '\n\033[1m== %s\033[0m\n' "$*"; }
run() { if [ "$DRY" = 1 ]; then printf '  $ %s\n' "$*"; else "$@"; fi; }
need() { [ -n "${!1:-}" ] || { echo "Missing $1 (see the top of this script)"; exit 2; }; }
secret() { # name value
  if [ "$DRY" = 1 ]; then echo "  $ wrangler secret put $1 ${WENV[*]} (value hidden)"; return; fi
  printf '%s' "$2" | (cd apps/api && "${WRANGLER[@]}" secret put "$1" "${WENV[@]}" >/dev/null) && echo "  set $1"
}

say "0. Checks"
need SUPABASE_URL; need SUPABASE_DB_URL; need SUPABASE_POOLER_URL
for t in node npx psql openssl; do command -v "$t" >/dev/null || { echo "Install $t first"; exit 2; }; done
# The Supabase CLI records applied migrations, which the deploy workflow relies on later.
command -v supabase >/dev/null || { echo "Install the Supabase CLI first (https://supabase.com/docs/guides/cli)"; exit 2; }
[ "$DRY" = 1 ] || "${WRANGLER[@]}" whoami >/dev/null || { echo "Run: npx wrangler login"; exit 2; }
echo "  environment: $ENV_NAME"

say "1. Database migrations"
run supabase db push --db-url "$SUPABASE_DB_URL"

say "2. Hyperdrive ($HD_NAME)"
HD_ID=""
if [ "$DRY" != 1 ]; then
  HD_ID=$("${WRANGLER[@]}" hyperdrive list 2>/dev/null | awk -v n="$HD_NAME" '$0 ~ n {for (i=1;i<=NF;i++) if ($i ~ /^[0-9a-f]{32}$/) print $i}' | head -1)
  if [ -z "$HD_ID" ]; then
    HD_ID=$("${WRANGLER[@]}" hyperdrive create "$HD_NAME" --connection-string="$SUPABASE_POOLER_URL" | grep -oE '[0-9a-f]{32}' | head -1)
  fi
  [ -n "$HD_ID" ] || { echo "Could not create or find Hyperdrive $HD_NAME"; exit 1; }
  echo "  id: $HD_ID"
else
  echo "  $ wrangler hyperdrive create $HD_NAME --connection-string=<pooler url>"
fi

say "3. Fill wrangler.toml for $ENV_NAME"
if [ "$DRY" != 1 ]; then
  if [ "$ENV_NAME" = staging ]; then
    sed -i.bak -e "s#REPLACE_WITH_STAGING_HYPERDRIVE_ID#$HD_ID#" -e "s#https://YOUR-STAGING-PROJECT.supabase.co#$SUPABASE_URL#" apps/api/wrangler.toml
  else
    sed -i.bak -e "s#REPLACE_WITH_HYPERDRIVE_ID#$HD_ID#" -e "s#https://YOUR-PROJECT.supabase.co#$SUPABASE_URL#" apps/api/wrangler.toml
  fi
  rm -f apps/api/wrangler.toml.bak
  echo "  updated apps/api/wrangler.toml (commit this change)"
else
  echo "  would write the Hyperdrive id and SUPABASE_URL into apps/api/wrangler.toml"
fi

say "4. Deploy the API Worker"
run pnpm install --frozen-lockfile
(cd apps/api && run "${WRANGLER[@]}" deploy "${WENV[@]}")

say "5. Worker secrets"
# Generated once; re-running keeps the existing values unless ROTATE=1.
if [ "$DRY" = 1 ] || [ "${ROTATE:-0}" = 1 ] || ! (cd apps/api && "${WRANGLER[@]}" secret list "${WENV[@]}" 2>/dev/null | grep -q BADGE_SIGNING_SECRET); then
  secret BADGE_SIGNING_SECRET "k1:$(openssl rand -hex 32)"
  secret CLIENT_HASH_SECRET "$(openssl rand -hex 32)"
else
  echo "  signing and client-hash secrets already set (ROTATE=1 to replace; see DEPLOY.md before rotating)"
fi
[ -n "${RESEND_API_KEY:-}" ] && secret RESEND_API_KEY "$RESEND_API_KEY"
[ -n "${ALERT_EMAIL:-}" ] && secret ALERT_EMAIL "$ALERT_EMAIL"
[ -n "${TURNSTILE_SITE_KEY:-}" ] && secret TURNSTILE_SITE_KEY "$TURNSTILE_SITE_KEY"
[ -n "${TURNSTILE_SECRET:-}" ] && secret TURNSTILE_SECRET "$TURNSTILE_SECRET"
[ -n "${SUPABASE_JWT_SECRET:-}" ] && secret SUPABASE_JWT_SECRET "$SUPABASE_JWT_SECRET"
[ -z "${RESEND_API_KEY:-}" ] && echo "  WARNING: no RESEND_API_KEY: badge codes and privacy links will only be logged, not emailed"

say "6. Widget CDN (Pages project kenly-cdn)"
if [ "$DRY" = 1 ] || ! "${WRANGLER[@]}" pages project list 2>/dev/null | grep -q kenly-cdn; then
  run "${WRANGLER[@]}" pages project create kenly-cdn --production-branch main
fi
run pnpm --filter @kenly/widget size
(cd packages/widget && run "${WRANGLER[@]}" pages deploy dist --project-name kenly-cdn --branch "$BRANCH")

say "7. Backups (R2 bucket $R2_BUCKET and a read-only database role)"
if [ "$DRY" = 1 ] || ! "${WRANGLER[@]}" r2 bucket list 2>/dev/null | grep -q "$R2_BUCKET"; then
  run "${WRANGLER[@]}" r2 bucket create "$R2_BUCKET"
fi
BACKUP_PW="$(openssl rand -hex 24)"
if [ "$DRY" != 1 ]; then
  psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -q <<SQL
do \$\$ begin
  if not exists (select 1 from pg_roles where rolname = 'kenly_backup') then
    create role kenly_backup login password '$BACKUP_PW';
  else
    alter role kenly_backup password '$BACKUP_PW';
  end if;
end \$\$;
grant pg_read_all_data to kenly_backup;
SQL
  echo "  role kenly_backup ready (new password generated)"
fi
# Through the session pooler, a role logs in as <role>.<project ref>, like postgres.<ref>.
POOL_REST="${SUPABASE_POOLER_URL#*://}"; POOL_USER="${POOL_REST%%:*}"
BACKUP_URL="postgres://kenly_backup${POOL_USER#postgres}:$BACKUP_PW@${POOL_REST#*@}"  # evnx:allow connection-string-credentials reason=false-positive

say "8. Kenly's own quizzes"
run env KENLY_DATABASE_URL="$SUPABASE_DB_URL" KENLY_OWNER_EMAIL="${KENLY_OWNER_EMAIL:-}" pnpm seed:kenly

say "9. GitHub Actions secrets"
BACKUP_PASSPHRASE="$(openssl rand -hex 32)"
if [ -n "${GITHUB_REPO:-}" ] && command -v gh >/dev/null; then
  run gh secret set SUPABASE_DB_URL -R "$GITHUB_REPO" -b "$SUPABASE_DB_URL"
  run gh secret set BACKUP_DATABASE_URL -R "$GITHUB_REPO" -b "$BACKUP_URL"
  run gh secret set BACKUP_PASSPHRASE -R "$GITHUB_REPO" -b "$BACKUP_PASSPHRASE"
  run gh secret set R2_BUCKET -R "$GITHUB_REPO" -b "$R2_BUCKET"
  echo "  Also add by hand: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, SUPABASE_ACCESS_TOKEN,"
  echo "  R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, WEB_REPO_TOKEN (see docs/DEPLOY.md)."
else
  echo "  Add these in GitHub → Settings → Secrets and variables → Actions:"
  echo "    SUPABASE_DB_URL, BACKUP_DATABASE_URL (role kenly_backup), BACKUP_PASSPHRASE, R2_BUCKET=$R2_BUCKET,"
  echo "    CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, SUPABASE_ACCESS_TOKEN, R2_ENDPOINT,"
  echo "    R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, WEB_REPO_TOKEN"
  if [ "$DRY" != 1 ]; then
    umask 077
    printf 'BACKUP_DATABASE_URL=%s\nBACKUP_PASSPHRASE=%s\n' "$BACKUP_URL" "$BACKUP_PASSPHRASE" > ".deploy-secrets-$ENV_NAME"
    echo "  The generated backup URL and passphrase are in .deploy-secrets-$ENV_NAME (git-ignored). Store the"
    echo "  passphrase in your password manager: backups cannot be restored without it. Then delete the file."
  fi
fi

say "10. Smoke test"
if [ "$DRY" != 1 ]; then
  for i in 1 2 3 4 5 6; do curl -fsS "$API/health" && break; sleep 5; done || echo "  $API/health did not answer yet: check DNS (docs/DEPLOY.md, step 3)"
  curl -fsS "$API/v1/quizzes/kenly/git-essentials" >/dev/null && echo "  seed quiz is served"
fi

say "Done. Next: deploy kenly-web (docs/DEPLOY.md, step 6)."
