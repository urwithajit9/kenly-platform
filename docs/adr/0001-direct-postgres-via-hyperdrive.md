# 0001 — Worker reaches Postgres through Hyperdrive, not supabase-js

Date: 2026-12-17 · Status: accepted

The v2 plan had the Worker call Supabase with supabase-js over HTTPS and listed Hyperdrive as the
fallback. The API now uses postgres.js through a Hyperdrive binding (a plain `DATABASE_URL` locally).

Why: attempts need atomic, conditional writes (final answers, idempotent completion, one badge per
session), which are single SQL statements here; and the full API runs in tests against the real
migrated schema on plain Postgres, with no extra services. Hyperdrive is included in the Workers
plan. Trade-off: the Worker holds a database connection string instead of a service-role key; it
connects as the table owner, so RLS does not apply to it, exactly as the service role before.
