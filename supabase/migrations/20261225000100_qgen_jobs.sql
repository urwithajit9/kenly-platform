-- Plan 7 phase B: generation jobs started from the admin (kenly-qgen on Modal).
-- Written and read only by the API with the service role; members see their jobs through it.
create table public.qgen_jobs (
  id text primary key,                         -- the Modal function-call id
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  quiz_id uuid not null,
  created_by uuid not null,
  url text not null,
  kind text not null check (kind in ('tool', 'domain')),
  status text not null default 'running' check (status in ('running', 'done', 'failed')),
  markdown text check (char_length(markdown) <= 1000000),
  report jsonb,
  error text,
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  foreign key (quiz_id, tenant_id) references public.quizzes (id, tenant_id) on delete cascade
);
create index on public.qgen_jobs (tenant_id, created_at desc);
alter table public.qgen_jobs enable row level security;
