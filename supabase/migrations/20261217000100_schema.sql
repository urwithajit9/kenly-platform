-- DevProof schema (v3). Every tenant-owned table carries tenant_id; child tables use
-- composite foreign keys on (id, tenant_id) so rows cannot point across tenants.
-- gen_random_uuid() is built in, so no uuid-ossp.

create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists pgcrypto with schema extensions;

create table public.tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  status text not null default 'active' check (status in ('active','suspended')),
  -- Abuse ceiling: completed-or-started sessions per calendar month. Null = default from packages/shared.
  session_ceiling int check (session_ceiling is null or session_ceiling > 0),
  consent_text text not null default 'Share my email with {tenant} so they can contact me about {product}.',
  consent_text_version text not null default '2026-12-17',
  created_at timestamptz not null default now()
);

create table public.tenant_members (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'admin' check (role in ('owner','admin','viewer')),
  created_at timestamptz not null default now(),
  primary key (tenant_id, user_id)
);
create index on public.tenant_members (user_id);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  target_url text not null check (target_url ~ '^https?://'),
  domain text not null check (domain ~ '^[a-z0-9.-]+\.[a-z]{2,}$'),
  domain_token text not null default 'devproof-verify=' || encode(extensions.gen_random_bytes(16), 'hex'),
  domain_verified_at timestamptz,
  brand_color text not null default '#4F46E5' check (brand_color ~ '^#[0-9A-Fa-f]{6}$'),
  logo_url text check (logo_url is null or logo_url ~ '^https://'),
  allowed_origins text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (id, tenant_id),
  unique (tenant_id, name)
);

create table public.quizzes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  product_id uuid not null,
  title text not null check (char_length(title) between 1 and 120),
  description text check (description is null or char_length(description) <= 500),
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  config jsonb not null default '{"beginner":5,"expert":8,"master":10,"pass_mark":80,"min_seconds_per_question":2,"cooldown_minutes":10}',
  directory_status text not null default 'unlisted' check (directory_status in ('unlisted','pending','listed','rejected')),
  published_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (product_id, tenant_id) references public.products (id, tenant_id) on delete restrict,
  unique (id, tenant_id),
  unique (tenant_id, slug)
);
create index on public.quizzes (tenant_id, status);
create index on public.quizzes (directory_status) where directory_status = 'listed';

create table public.cta_rules (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  quiz_id uuid not null,
  min_score int not null check (min_score between 0 and 100),
  headline text not null,
  body text,
  cta_type text not null check (cta_type in ('link','command','signup')),
  cta_label text not null,
  cta_value text not null,
  foreign key (quiz_id, tenant_id) references public.quizzes (id, tenant_id) on delete cascade,
  unique (quiz_id, min_score)
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null,
  quiz_id uuid not null,
  external_id text,
  level text not null check (level in ('Beginner','Expert','Master')),
  question_text text not null check (char_length(question_text) between 5 and 2000),
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 6),
  correct_index int not null,
  explanation text,
  product_hook text,
  text_hash text generated always as (md5(lower(regexp_replace(btrim(question_text), '\s+', ' ', 'g')))) stored,
  status text not null default 'active' check (status in ('active','retired')),
  created_at timestamptz not null default now(),
  check (correct_index >= 0 and correct_index < jsonb_array_length(options)),
  foreign key (quiz_id, tenant_id) references public.quizzes (id, tenant_id) on delete cascade,
  unique (quiz_id, external_id)
);
create index on public.questions (quiz_id, level) where status = 'active';
-- Exact duplicates (normalised text) are rejected among active questions of a quiz.
create unique index questions_no_dupes on public.questions (quiz_id, text_hash) where status = 'active';
create index questions_trgm on public.questions using gin (question_text extensions.gin_trgm_ops);

-- Attempts, leads, badges and events: written only by the API with the service role.

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  quiz_id uuid not null,
  track text not null check (track in ('Beginner','Expert','Master')),
  status text not null default 'in_progress' check (status in ('in_progress','completed','expired','flagged')),
  token_hash text not null unique,
  question_ids uuid[] not null,
  option_orders jsonb not null,
  client_hash text,
  origin_host text,
  utm jsonb,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  expires_at timestamptz not null default now() + interval '2 hours',
  score_pct int check (score_pct between 0 and 100),
  correct_count int,
  total_questions int not null,
  flags text[] not null default '{}',
  foreign key (quiz_id, tenant_id) references public.quizzes (id, tenant_id) on delete cascade
);
create index on public.sessions (tenant_id, started_at desc);
create index on public.sessions (quiz_id, completed_at);
create index on public.sessions (client_hash, started_at);

create table public.session_answers (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  session_id uuid not null references public.sessions(id) on delete cascade,
  question_id uuid references public.questions(id) on delete set null,
  position int not null,
  chosen_index int not null,
  is_correct boolean not null,
  ms_taken int,
  answered_at timestamptz not null default now(),
  primary key (session_id, position)
);
create index on public.session_answers (question_id);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  session_id uuid references public.sessions(id) on delete set null,
  email text not null check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  name text check (name is null or char_length(name) <= 120),
  consent_share_with_tenant boolean not null check (consent_share_with_tenant),
  consent_text_version text not null,
  consent_at timestamptz not null default now(),
  source jsonb,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (tenant_id, email)
);

create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  verification_code text not null unique check (verification_code ~ '^dp_[a-z2-7]{26}$'),
  tenant_id uuid references public.tenants(id) on delete set null,
  quiz_id uuid references public.quizzes(id) on delete set null,
  session_id uuid unique references public.sessions(id) on delete set null,
  tenant_name text not null,
  product_name text not null,
  quiz_title text not null,
  track text not null,
  display_name text not null check (char_length(display_name) between 1 and 60),
  name_status text not null default 'ok' check (name_status in ('ok','pending_review','rejected')),
  score_pct int not null check (score_pct between 0 and 100),
  correct_count int not null,
  total_questions int not null,
  pool_size int not null,
  signature text not null,
  manage_token_hash text not null,
  visibility text not null default 'unlisted' check (visibility in ('unlisted','public','private')),
  status text not null default 'valid' check (status in ('valid','revoked','deleted')),
  revoked_reason text,
  issued_at timestamptz not null default now()
);
create index on public.certificates (tenant_id, issued_at desc);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  quiz_id uuid,
  session_id uuid,
  name text not null check (name in ('quiz_view','session_start','question_answered','session_complete',
    'cta_view','cta_click','lead_submit','cert_issued','cert_share','verify_view')),
  props jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index on public.events (tenant_id, quiz_id, created_at desc);
create index on public.events (name, created_at);

create table public.daily_stats (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  quiz_id uuid not null,
  day date not null,
  views int not null default 0, starts int not null default 0, completes int not null default 0,
  passes int not null default 0, cta_clicks int not null default 0, leads int not null default 0,
  primary key (quiz_id, day)
);
create index on public.daily_stats (tenant_id, day);

create table public.question_stats (
  question_id uuid primary key references public.questions(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  served int not null default 0,
  correct int not null default 0,
  median_ms int,
  updated_at timestamptz not null default now()
);

create table public.api_keys (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  key_prefix text not null,
  key_hash text not null unique,
  scopes text[] not null default '{leads:read}',
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.webhook_endpoints (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  url text not null check (url ~ '^https://'),
  secret text not null default encode(extensions.gen_random_bytes(32), 'hex'),
  event_names text[] not null default '{lead.created,certificate.issued}',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.webhook_deliveries (
  id uuid primary key default gen_random_uuid(),
  endpoint_id uuid not null references public.webhook_endpoints(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  event_name text not null,
  payload jsonb not null,
  attempt int not null default 0,
  next_attempt_at timestamptz default now(),
  delivered_at timestamptz,
  failed_at timestamptz,
  last_status int,
  created_at timestamptz not null default now()
);
create index on public.webhook_deliveries (next_attempt_at) where delivered_at is null and failed_at is null;

-- Rights requests: deletion or export, confirmed through an emailed magic link.
create table public.privacy_requests (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(email)),
  kind text not null check (kind in ('delete','export')),
  token_hash text not null unique,
  status text not null default 'pending' check (status in ('pending','confirmed','done','expired')),
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  expires_at timestamptz not null default now() + interval '24 hours'
);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete set null,
  actor uuid,
  action text not null,
  target text,
  detail jsonb,
  created_at timestamptz not null default now()
);
create index on public.audit_log (tenant_id, created_at desc);
