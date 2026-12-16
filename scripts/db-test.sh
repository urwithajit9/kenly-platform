#!/usr/bin/env bash
# Apply migrations to a throwaway local Postgres database and run the pgTAP suite.
# Usage: PGHOST=/tmp PGPORT=54322 PGUSER=postgres scripts/db-test.sh
set -euo pipefail
cd "$(dirname "$0")/.."
DB="${DB:-devproof_test}"
psql -q -v ON_ERROR_STOP=1 -d postgres -c "drop database if exists $DB" -c "create database $DB"
psql -q -v ON_ERROR_STOP=1 -d "$DB" -f supabase/tests/local/bootstrap.sql
for f in supabase/migrations/*.sql; do psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$f"; done
psql -q -v ON_ERROR_STOP=1 -d "$DB" -f supabase/seed.sql
pg_prove -d "$DB" supabase/tests/*.test.sql
