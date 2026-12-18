-- Hosts (plan document 6): a workspace that runs another workspace's quiz on its own site
-- (evnx.dev runs kenly/env-and-secrets) and adds its own recommendation and next badges.
-- The host never copies questions; it only configures a placement.

create table public.host_placements (
  id uuid primary key default gen_random_uuid(),
  -- The host workspace. Named tenant_id so the usual row-level policies apply.
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  -- The host's card on the result page ("Recommended by evnx.dev").
  headline text not null check (char_length(headline) between 1 and 80),
  body text check (char_length(body) <= 200),
  cta_type text not null default 'link' check (cta_type in ('link','command','signup')),
  cta_label text not null check (char_length(cta_label) between 1 and 40),
  cta_value text not null check (char_length(cta_value) between 1 and 500),
  -- Up to three quizzes to suggest after the result.
  next_quiz_ids uuid[] not null default '{}' check (cardinality(next_quiz_ids) <= 3),
  status text not null default 'active' check (status in ('active','paused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, quiz_id)
);
alter table public.host_placements enable row level security;
create policy host_placements_read on public.host_placements for select to authenticated
  using (tenant_id in (select public.auth_tenant_ids()));
create policy host_placements_write on public.host_placements for all to authenticated
  using (tenant_id in (select public.auth_tenant_ids_with_role(array['owner','admin'])))
  with check (tenant_id in (select public.auth_tenant_ids_with_role(array['owner','admin'])));
grant select, insert, update, delete on public.host_placements to authenticated;

-- Which attempts ran on a host's site, and the domain shown on the badge ("taken on evnx.dev").
alter table public.sessions add column host_tenant_id uuid references public.tenants(id) on delete set null;
alter table public.sessions add column host_domain text check (host_domain ~ '^[a-z0-9.-]{1,253}(:[0-9]{1,5})?$');
-- Kenly's hosted page only: the validated "Back to …" address.
alter table public.sessions add column host_return_url text check (char_length(host_return_url) <= 500);
create index on public.sessions (host_tenant_id, started_at desc) where host_tenant_id is not null;
alter table public.certificates add column host_domain text;

-- Quizzes a workspace may host: its own, and every published quiz listed in the directory.
create or replace function public.hostable_quizzes(p_tenant uuid)
returns table (quiz_id uuid, ref text, title text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.assert_tenant_role(p_tenant, array['owner','admin','viewer']);
  return query
    select q.id, t.slug || '/' || q.slug, q.title
    from quizzes q join tenants t on t.id = q.tenant_id
    where q.status = 'published' and t.status = 'active'
      and (q.directory_status = 'listed' or q.tenant_id = p_tenant)
    order by q.title;
end $$;

-- A host's own numbers for the quizzes it runs (no personal data).
create or replace function public.host_stats(p_tenant uuid, p_days int default 30)
returns table (quiz_id uuid, ref text, title text, started bigint, completed bigint, passed bigint, badges bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.assert_tenant_role(p_tenant, array['owner','admin','viewer']);
  return query
    select q.id, t.slug || '/' || q.slug, q.title,
      count(*),
      count(*) filter (where s.status in ('completed','flagged')),
      count(*) filter (where s.status = 'completed' and s.score_pct >= coalesce((q.config->>'pass_mark')::int, 80)),
      count(c.id)
    from sessions s
      join quizzes q on q.id = s.quiz_id
      join tenants t on t.id = q.tenant_id
      left join certificates c on c.session_id = s.id and c.status = 'valid'
    where s.host_tenant_id = p_tenant and s.started_at > now() - make_interval(days => p_days)
    group by q.id, t.slug, q.slug, q.title
    order by count(*) desc;
end $$;
revoke execute on function public.hostable_quizzes(uuid), public.host_stats(uuid, int) from public, anon;
grant execute on function public.hostable_quizzes(uuid), public.host_stats(uuid, int) to authenticated, service_role;

-- Clicks on a host's card, its next badges and its return link are the host's events.
alter table public.events drop constraint events_name_check;
alter table public.events add constraint events_name_check check (name in ('quiz_view','session_start','question_answered',
  'session_complete','cta_view','cta_click','lead_submit','cert_issued','cert_share','verify_view','badge_code_sent',
  'sponsor_impression','sponsor_click','sponsor_lead','host_click'));
