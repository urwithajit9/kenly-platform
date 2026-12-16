`bootstrap.sql` recreates the few Supabase pieces the migrations rely on (roles, `auth.users`,
`auth.uid()`, the `extensions` schema) so CI can run migrations and pgTAP on plain Postgres
without Docker. Never apply it to a real Supabase project.
