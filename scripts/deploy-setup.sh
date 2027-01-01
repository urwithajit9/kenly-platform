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
IMG_BUCKET="kenly-badge-images${SUFFIX}"
WRANGLER=(npx --yes wrangler)

say() { printf '\n\033[1m== %s\033[0m\n' "$*"; }
mask() { # hide connection strings (they hold the database password) in printed commands
  local t="$*"
  [ -n "${SUPABASE_DB_URL:-}" ] && t="${t//"$SUPABASE_DB_URL"/<SUPABASE_DB_URL>}"
  [ -n "${SUPABASE_POOLER_URL:-}" ] && t="${t//"$SUPABASE_POOLER_URL"/<SUPABASE_POOLER_URL>}"
  printf '%s' "$t"
}
run() { if [ "$DRY" = 1 ]; then printf '  $ %s\n' "$(mask "$*")"; else "$@"; fi; }
secret() { # name value
  if [ "$DRY" = 1 ]; then echo "  $ wrangler secret put $1 ${WENV[*]} (value hidden)"; return; fi
  printf '%s' "$2" | (cd apps/api && "${WRANGLER[@]}" secret put "$1" "${WENV[@]}" >/dev/null) && echo "  set $1"
}

say "0. Preflight (read-only; runs in DRY_RUN too)"
FAILS=0
ok()   { printf '  \033[32mOK\033[0m    %s\n' "$*"; }
bad()  { printf '  \033[31mNEEDED\033[0m %s\n' "$1"; if [ -n "${2:-}" ]; then printf '         fix: %s\n' "$2"; fi; FAILS=$((FAILS+1)); }
warn() { printf '  \033[33mWARN\033[0m  %s\n' "$1"; if [ -n "${2:-}" ]; then printf '         %s\n' "$2"; fi; }
atleast() { [ "$(printf '%s\n%s\n' "$2" "$1" | sort -V | head -1)" = "$2" ]; }  # version >= minimum

echo " Tools"
for t in git curl openssl; do
  command -v "$t" >/dev/null && ok "$t" || bad "$t is not installed" "sudo apt install $t"
done
if command -v node >/dev/null; then v=$(node -v | tr -d v); atleast "$v" 20 && ok "node $v" || bad "node $v is older than 20" "install Node 20+ (GUIDE.md section 1)"
else bad "node is not installed" "install Node 20+ (GUIDE.md section 1)"; fi
if command -v pnpm >/dev/null; then v=$(pnpm -v); atleast "$v" 10 && ok "pnpm $v" || bad "pnpm $v is older than 10" "npm install -g pnpm@10.28.0"
else bad "pnpm is not installed" "npm install -g pnpm@10.28.0"; fi
command -v psql >/dev/null && ok "psql $(psql --version | awk '{print $3}')" || bad "psql is not installed" "sudo apt install postgresql-client"
command -v supabase >/dev/null && ok "supabase CLI $(supabase --version 2>/dev/null | tail -1)" \
  || bad "Supabase CLI is not installed" "brew install supabase/tap/supabase (or see supabase.com/docs/guides/cli)"
HAVE_DIG=0; command -v dig >/dev/null && { HAVE_DIG=1; ok "dig"; } || warn "dig is not installed: DNS checks skipped" "sudo apt install dnsutils"

echo " Repository"
b=$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo "?")
if [ "$b" = "$BRANCH" ]; then ok "on branch $b"; else warn "on branch $b, not $BRANCH" "deploy what is merged: git switch $BRANCH && git pull"; fi
[ -z "$(git status --porcelain --untracked-files=no 2>/dev/null)" ] && ok "no uncommitted changes" \
  || warn "uncommitted changes" "step 3 edits apps/api/wrangler.toml; commit your other changes first so that edit stands alone"
[ -d node_modules ] && [ -d apps/api/node_modules ] && ok "dependencies installed" || bad "dependencies are not installed" "pnpm install"

echo " Cloudflare"
if command -v node >/dev/null && WHO=$("${WRANGLER[@]}" whoami 2>&1) && ! grep -qi "not authenticated" <<<"$WHO"; then
  ok "wrangler is logged in"
  n=$(grep -cE '│ .+ │ [0-9a-f]{32} │' <<<"$WHO" || true)
  if [ "${n:-0}" -gt 1 ] && [ -z "${CLOUDFLARE_ACCOUNT_ID:-}" ]; then
    warn "you have $n Cloudflare accounts" "export CLOUDFLARE_ACCOUNT_ID=<the one that holds kenly.dev> (see: npx wrangler whoami)"
  fi
else
  bad "wrangler is not logged in" "npx wrangler login"
fi
if [ "$HAVE_DIG" = 1 ]; then
  ns=$(dig +short NS kenly.dev 2>/dev/null)
  grep -q "ns.cloudflare.com" <<<"$ns" && ok "kenly.dev uses Cloudflare nameservers" \
    || bad "kenly.dev does not use Cloudflare nameservers (got: ${ns:-nothing})" "add the zone in Cloudflare and set its nameservers at the registrar (GUIDE.md section 7)"
fi

echo " Supabase"
if command -v supabase >/dev/null; then
  supabase projects list >/dev/null 2>&1 && ok "Supabase CLI is logged in" \
    || bad "Supabase CLI is not logged in (needed to deploy the badge PNG function)" "supabase login"
fi
need() { [ -n "${!1:-}" ] && return 0; bad "$1 is not set" "$2"; return 1; }
REF=""
if need SUPABASE_URL "export SUPABASE_URL=https://<ref>.supabase.co"; then
  if [[ "$SUPABASE_URL" =~ ^https://([a-z0-9]{20})\.supabase\.co/?$ ]]; then REF="${BASH_REMATCH[1]}"; ok "SUPABASE_URL (project $REF)"
  else bad "SUPABASE_URL should look like https://<20-letter ref>.supabase.co" "copy Project URL from Project Settings → Data API"; fi
fi
if need SUPABASE_POOLER_URL "read -rs SUPABASE_POOLER_URL && export SUPABASE_POOLER_URL   # Connect → Session pooler"; then
  P="$SUPABASE_POOLER_URL"
  if [[ "$P" == *"[YOUR-PASSWORD]"* ]]; then bad "SUPABASE_POOLER_URL still contains [YOUR-PASSWORD]" "put the database password in its place"
  elif ! [[ "$P" =~ ^postgres(ql)?://postgres\.([a-z0-9]{20}):[^@]+@[^/]+\.pooler\.supabase\.com:([0-9]+)/ ]]; then
    bad "SUPABASE_POOLER_URL is not a session pooler string" "Connect → Session pooler: postgres://postgres.<ref>:<password>@aws-…-us-east-1.pooler.supabase.com:5432/postgres"  # evnx:allow connection-string-credentials reason=false-positive
  else
    pref="${BASH_REMATCH[2]}"; port="${BASH_REMATCH[3]}"
    if [ "$port" != 5432 ]; then bad "SUPABASE_POOLER_URL uses port $port (transaction mode)" "use the Session pooler string, port 5432"
    elif [ -n "$REF" ] && [ "$pref" != "$REF" ]; then bad "SUPABASE_POOLER_URL is for project $pref, SUPABASE_URL for $REF" "copy both from the same project"
    else ok "SUPABASE_POOLER_URL (session pooler, project $pref)"; fi
  fi
fi
if need SUPABASE_DB_URL 'export SUPABASE_DB_URL="$SUPABASE_POOLER_URL"'; then
  if command -v psql >/dev/null && PGCONNECT_TIMEOUT=10 psql "$SUPABASE_DB_URL" -tAc 'select 1' >/dev/null 2>&1; then
    ok "database answers on SUPABASE_DB_URL"
  else
    bad "cannot connect with SUPABASE_DB_URL" "check the password (URL-encode @ : / or reset it), and status.supabase.com"
  fi
fi

echo " Email and alerts"
if [ -n "${RESEND_API_KEY:-}" ]; then
  [[ "$RESEND_API_KEY" == re_* ]] && ok "RESEND_API_KEY is set" || bad "RESEND_API_KEY does not start with re_" "copy the key from Resend → API Keys"
  if [ "$HAVE_DIG" = 1 ]; then
    [ -n "$(dig +short TXT resend._domainkey.kenly.dev 2>/dev/null)" ] && ok "Resend DKIM record for kenly.dev found" \
      || warn "no Resend DKIM record on kenly.dev" "verify kenly.dev in Resend → Domains, or emails will be rejected"
    [ -n "$(dig +short TXT _dmarc.kenly.dev 2>/dev/null)" ] && ok "DMARC record found" \
      || warn "no DMARC record on kenly.dev" "add TXT _dmarc = v=DMARC1; p=none;  (mail is more likely to land in spam without it)"
  fi
else
  warn "RESEND_API_KEY is not set" "badge codes and privacy links will only be logged, not emailed"
fi
[ -n "${ALERT_EMAIL:-}" ] && ok "ALERT_EMAIL is set" || warn "ALERT_EMAIL is not set" "signature-mismatch and ceiling alerts go nowhere"
[ -z "${KENLY_OWNER_EMAIL:-}" ] || warn "KENLY_OWNER_EMAIL is set" "it only works for an account that already exists; on the first run leave it unset (DEPLOY.md step 4)"

echo
if [ "$FAILS" -gt 0 ]; then
  echo "  $FAILS item(s) NEEDED. Fix them and run this script again (nothing has been changed)."
  exit 2
fi
echo "  environment: $ENV_NAME. Preflight passed."
echo "  Not checked here (do them by hand): Supabase Auth URL configuration (Site URL https://kenly.dev,"
echo "  redirect https://kenly.dev/app), and the GitHub secrets in DEPLOY.md step 5."

say "1. Database migrations"
# --yes: supabase refuses to prompt when output is piped (e.g. into tee), and CI has no terminal.
run supabase db push --yes --remote="$SUPABASE_DB_URL"

say "2. Hyperdrive ($HD_NAME)"
HD_ID=""
if [ "$DRY" != 1 ]; then
  HD_ID=$("${WRANGLER[@]}" hyperdrive list 2>/dev/null | awk -v n="$HD_NAME" '$0 ~ n {for (i=1;i<=NF;i++) if ($i ~ /^[0-9a-f]{32}$/) print $i}' | head -1)
  if [ -z "$HD_ID" ]; then
    HD_ID=$("${WRANGLER[@]}" hyperdrive create "$HD_NAME" --connection-string="$SUPABASE_POOLER_URL" --caching-disabled | grep -oE '[0-9a-f]{32}' | head -1)
  else
    # Query caching would serve reads up to 60 s old after a write (a finished quiz still looked
    # unfinished when claiming the badge). Kenly reads its own writes everywhere, so it stays off.
    "${WRANGLER[@]}" hyperdrive update "$HD_ID" --caching-disabled >/dev/null && echo "  query caching off"
  fi
  [ -n "$HD_ID" ] || { echo "Could not create or find Hyperdrive $HD_NAME"; exit 1; }
  echo "  id: $HD_ID"
else
  echo "  $ wrangler hyperdrive create $HD_NAME --connection-string=<pooler url> --caching-disabled"
fi

say "3. Fill wrangler.toml for $ENV_NAME"
if [ "$DRY" != 1 ]; then
  if [ "$ENV_NAME" = staging ]; then
    sed -i.bak -e "s#REPLACE_WITH_STAGING_HYPERDRIVE_ID#$HD_ID#" -e "s#https://YOUR-STAGING-PROJECT.supabase.co#${SUPABASE_URL%/}#g" apps/api/wrangler.toml
  else
    sed -i.bak -e "s#REPLACE_WITH_HYPERDRIVE_ID#$HD_ID#" -e "s#https://YOUR-PROJECT.supabase.co#${SUPABASE_URL%/}#g" apps/api/wrangler.toml
  fi
  rm -f apps/api/wrangler.toml.bak
  echo "  updated apps/api/wrangler.toml (commit this change)"
else
  echo "  would write the Hyperdrive id, SUPABASE_URL and PNG_RENDER_URL into apps/api/wrangler.toml"
fi

say "3b. Badge images (R2 bucket $IMG_BUCKET and the Supabase function badge-png)"
# The free Workers plan has too little CPU to render PNGs; the Edge Function renders, R2 keeps the result.
if [ "$DRY" = 1 ] || ! "${WRANGLER[@]}" r2 bucket list 2>/dev/null | grep -q "$IMG_BUCKET"; then
  run "${WRANGLER[@]}" r2 bucket create "$IMG_BUCKET"
fi
run supabase functions deploy badge-png --yes --project-ref "$REF" --no-verify-jwt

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
# Shared by the Worker and the badge-png function; generated once like the secrets above.
if [ "$DRY" = 1 ] || [ "${ROTATE:-0}" = 1 ] || ! (cd apps/api && "${WRANGLER[@]}" secret list "${WENV[@]}" 2>/dev/null | grep -q PNG_RENDER_KEY); then
  PNG_KEY="$(openssl rand -hex 32)"
  if [ "$DRY" = 1 ]; then
    echo "  $ supabase secrets set --yes PNG_RENDER_KEY=<hidden> --project-ref $REF"
  else
    KEYFILE="$(umask 077; mktemp)"
    printf 'PNG_RENDER_KEY=%s\n' "$PNG_KEY" > "$KEYFILE"
    supabase secrets set --yes --env-file "$KEYFILE" --project-ref "$REF" >/dev/null && echo "  set PNG_RENDER_KEY on the badge-png function"
    rm -f "$KEYFILE"
  fi
  secret PNG_RENDER_KEY "$PNG_KEY"
else
  echo "  PNG_RENDER_KEY already set (ROTATE=1 to replace)"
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
-- pg_dump stops at tables with row-level security (all of auth) unless the role may bypass it.
alter role kenly_backup bypassrls;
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
  echo "  and on the Variables tab: SUPABASE_PROJECT_REF=$REF (DEPLOY_ENABLED=true last)"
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
  code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "${SUPABASE_URL%/}/functions/v1/badge-png" -d '<svg/>')
  [ "$code" = 403 ] && echo "  badge-png function is up and requires the key" || echo "  badge-png answered HTTP $code (expected 403): check: supabase functions list --project-ref $REF"
fi

say "Done. Next: deploy kenly-web (docs/DEPLOY.md, step 6)."
