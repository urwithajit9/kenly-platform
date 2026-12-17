-- Kenly Skills, second pass (plan document 5).
--   * extra time: a person can ask for double time on a timed quiz before starting (WCAG 2.2.1).
--     It is recorded on the session for the owner's analytics only, never on the public badge.
--   * sponsor opt-in: an offer can collect emails, but only through a separate box that names the
--     sponsor; those opt-ins belong to the offer's workspace (or to Kenly for marketplace offers)
--   * badge export with API keys (scope badges:read) and Skills analytics for the admin

alter table public.sessions
  add column time_factor smallint not null default 1 check (time_factor in (1, 2));

-- Sponsor opt-ins ----------------------------------------------------------------------------------
alter table public.sponsor_offers add column collect_leads boolean not null default false;

create table public.sponsor_leads (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.sponsor_offers(id) on delete cascade,
  tenant_id uuid references public.tenants(id) on delete cascade,  -- the offer's workspace; null = Kenly marketplace
  shown_tenant_id uuid references public.tenants(id) on delete set null,  -- whose quiz showed it
  session_id uuid references public.sessions(id) on delete set null,
  email text not null check (char_length(email) <= 254),
  consent_text text not null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (offer_id, email)
);
create index sponsor_leads_tenant_idx on public.sponsor_leads (tenant_id, created_at desc);
alter table public.sponsor_leads enable row level security;
create policy sponsor_leads_read on public.sponsor_leads for select to authenticated
  using (tenant_id in (select public.auth_tenant_ids_with_role(array['owner','admin'])));
create policy sponsor_leads_soft_delete on public.sponsor_leads for update to authenticated
  using (tenant_id in (select public.auth_tenant_ids_with_role(array['owner','admin'])))
  with check (tenant_id in (select public.auth_tenant_ids_with_role(array['owner','admin'])));
revoke all on public.sponsor_leads from anon;
revoke insert, update, delete on public.sponsor_leads from authenticated;
grant update (deleted_at) on public.sponsor_leads to authenticated;

alter table public.events drop constraint events_name_check;
alter table public.events add constraint events_name_check check (name in ('quiz_view','session_start','question_answered',
  'session_complete','cta_view','cta_click','lead_submit','cert_issued','cert_share','verify_view','badge_code_sent',
  'sponsor_impression','sponsor_click','sponsor_lead'));

-- API keys can read badges as well as leads.
alter table public.api_keys alter column scopes set default '{leads:read,badges:read}';
update public.api_keys set scopes = array_append(scopes, 'badges:read') where not 'badges:read' = any(scopes);

-- Skills analytics -----------------------------------------------------------------------------------
-- Runs as the caller, so RLS limits it to workspaces the member belongs to.
create or replace function public.skills_stats(p_tenant uuid, p_days int default 30)
returns table (day date, codes_sent int, badges int, over_time int, extra_time int, impressions int, clicks int, sponsor_leads int)
language sql stable security invoker set search_path = public as $$
  with days as (
    select generate_series((now() at time zone 'utc')::date - (least(greatest(p_days, 1), 400) - 1), (now() at time zone 'utc')::date, '1 day')::date as day
  )
  select d.day,
    (select count(*)::int from events e where e.tenant_id = p_tenant and e.name = 'badge_code_sent' and e.created_at::date = d.day),
    (select count(*)::int from events e where e.tenant_id = p_tenant and e.name = 'cert_issued' and e.created_at::date = d.day),
    (select count(*)::int from sessions s where s.tenant_id = p_tenant and 'over_time' = any(s.flags) and s.completed_at::date = d.day),
    (select count(*)::int from sessions s where s.tenant_id = p_tenant and s.time_factor > 1 and s.started_at::date = d.day),
    (select coalesce(sum(st.impressions), 0)::int from sponsor_offer_stats st where st.tenant_id = p_tenant and st.day = d.day),
    (select coalesce(sum(st.clicks), 0)::int from sponsor_offer_stats st where st.tenant_id = p_tenant and st.day = d.day),
    (select count(*)::int from events e where e.tenant_id = p_tenant and e.name = 'sponsor_lead' and e.created_at::date = d.day)
  from days d order by d.day
$$;
revoke execute on function public.skills_stats(uuid, int) from public, anon;
grant execute on function public.skills_stats(uuid, int) to authenticated, service_role;

-- Marketplace opt-ins are exported by Kenly staff (pnpm moderate sponsor-leads <offer>).
create or replace function public.mod_sponsor_leads(p_offer uuid)
returns table (email text, consent_text text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select email, consent_text, created_at from sponsor_leads
  where offer_id = p_offer and tenant_id is null and deleted_at is null order by created_at
$$;
revoke execute on function public.mod_sponsor_leads(uuid) from public, anon, authenticated;
grant execute on function public.mod_sponsor_leads(uuid) to service_role;

-- Webhook endpoints receive the Skills events too.
alter table public.webhook_endpoints alter column event_names
  set default '{lead.created,certificate.issued,sponsor.click,sponsor_lead.created}';
update public.webhook_endpoints set event_names = array(select distinct unnest(event_names || '{sponsor.click,sponsor_lead.created}'::text[]));
