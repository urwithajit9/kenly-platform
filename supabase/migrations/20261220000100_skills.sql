-- Kenly Skills (plan document 5, roadmap step 3).
--   * topic tags on questions, used to match sponsored offers
--   * badges need a verified email: a one-time code is emailed before a badge is issued, and one
--     person holds at most one valid badge per quiz and track
--   * an optional time limit per question (quizzes.config.seconds_per_question; 0 = off)
--   * sponsors and sponsor offers: Kenly's marketplace (tenant_id null, moderated by Kenly staff)
--     and each workspace's own offers (shown only on that workspace's quizzes)
--   * daily impression and click counts per offer and placement; sponsors never get personal data

-- Topic tags ---------------------------------------------------------------------------------
create or replace function public.valid_topics(t text[]) returns boolean
language sql immutable parallel safe set search_path = public as $$
  select cardinality(t) <= 5 and not exists (select 1 from unnest(t) x where x !~ '^[a-z0-9][a-z0-9-]{0,31}$')
$$;

alter table public.questions
  add column topics text[] not null default '{}' check (public.valid_topics(topics));
create index questions_topics_idx on public.questions using gin (topics);

-- Time limit: new quizzes get 90 seconds per question; existing quizzes keep no limit.
alter table public.quizzes alter column config set default
  '{"beginner":5,"expert":8,"master":10,"pass_mark":80,"min_seconds_per_question":2,"cooldown_minutes":10,"seconds_per_question":90}';

-- Where a quiz's sponsored offers come from.
alter table public.quizzes
  add column sponsor_sources text not null default 'own' check (sponsor_sources in ('own','marketplace','both'));
grant insert (sponsor_sources), update (sponsor_sources) on public.quizzes to authenticated;

-- Verified badge holders -------------------------------------------------------------------------
-- The email itself is never stored on a badge: only an HMAC of it (keyed by the API), so a holder
-- can be recognised without Kenly keeping a readable address on a public record.
alter table public.certificates
  add column holder_hash text,
  add column email_verified_at timestamptz,
  add column sponsor_offer_id uuid;
create unique index certificates_one_per_holder
  on public.certificates (quiz_id, track, holder_hash) where status = 'valid' and holder_hash is not null;

-- Pending claims: written only by the API. Codes are hashed and expire after 15 minutes.
create table public.badge_claims (
  session_id uuid primary key references public.sessions(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  email text not null check (char_length(email) <= 254),
  holder_hash text not null,
  code_hash text not null,
  attempts int not null default 0,
  sends int not null default 1,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table public.badge_claims enable row level security;
revoke all on public.badge_claims from anon, authenticated;

-- Sponsors and offers ---------------------------------------------------------------------------
create table public.sponsors (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade,  -- null: Kenly marketplace
  name text not null check (char_length(name) between 1 and 80),
  website_url text not null check (website_url ~ '^https://'),
  status text not null default 'active' check (status in ('pending','active','paused','rejected')),
  created_at timestamptz not null default now()
);
create index sponsors_tenant_idx on public.sponsors (tenant_id);

create table public.sponsor_offers (
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid not null references public.sponsors(id) on delete cascade,
  tenant_id uuid references public.tenants(id) on delete cascade,  -- copied from the sponsor
  title text not null check (char_length(title) between 3 and 80),
  body text check (body is null or char_length(body) <= 200),
  url text not null check (url ~ '^https://' and char_length(url) <= 500),
  cta_label text not null default 'Learn more' check (char_length(cta_label) between 2 and 30),
  topics text[] not null default '{}' check (public.valid_topics(topics)),
  tracks text[] not null default '{}' check (tracks <@ array['Beginner','Expert','Master']::text[]),
  bands text[] not null default '{}' check (bands <@ array['80+','60-79','<60']::text[]),
  placements text[] not null default '{result}'
    check (cardinality(placements) >= 1 and placements <@ array['result','verify','badge_image']::text[]),
  status text not null default 'active' check (status in ('pending','active','paused','rejected')),
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);
create index sponsor_offers_tenant_idx on public.sponsor_offers (tenant_id, status);
create index sponsor_offers_topics_idx on public.sponsor_offers using gin (topics);

-- An offer always belongs to its sponsor's workspace. The trigger runs as the caller: another
-- workspace's sponsors are invisible, and a marketplace sponsor gives tenant_id null, which the
-- write policy refuses. Only Kenly (service role) adds marketplace offers.
create or replace function public.sponsor_offer_defaults() returns trigger
language plpgsql security invoker set search_path = public as $$
declare v_tenant uuid;
begin
  select tenant_id into v_tenant from sponsors where id = new.sponsor_id;
  if not found then raise exception 'unknown sponsor' using errcode = '23503'; end if;
  new.tenant_id := v_tenant;
  return new;
end $$;
create trigger sponsor_offer_defaults before insert or update of sponsor_id on public.sponsor_offers
  for each row execute function public.sponsor_offer_defaults();

create table public.sponsor_offer_stats (
  offer_id uuid not null references public.sponsor_offers(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,  -- where it was shown
  day date not null,
  placement text not null check (placement in ('result','verify','badge_image')),
  impressions int not null default 0,
  clicks int not null default 0,
  primary key (offer_id, day, placement, tenant_id)
);

-- RLS: members read their workspace's sponsors, offers and stats; owners and admins write sponsors
-- and offers. Marketplace rows (tenant_id null) are managed by Kenly staff with the service role.
alter table public.sponsors enable row level security;
alter table public.sponsor_offers enable row level security;
alter table public.sponsor_offer_stats enable row level security;
do $$
declare t text;
begin
  foreach t in array array['sponsors','sponsor_offers'] loop
    execute format($f$create policy %1$s_read on public.%1$I for select to authenticated
      using (tenant_id in (select public.auth_tenant_ids()))$f$, t);
    execute format($f$create policy %1$s_write on public.%1$I for all to authenticated
      using (tenant_id in (select public.auth_tenant_ids_with_role(array['owner','admin'])))
      with check (tenant_id in (select public.auth_tenant_ids_with_role(array['owner','admin'])))$f$, t);
  end loop;
end $$;
-- A workspace sees counts for its own offers and for marketplace offers shown on its quizzes.
create policy sponsor_offer_stats_read on public.sponsor_offer_stats for select to authenticated
  using (tenant_id in (select public.auth_tenant_ids()));
-- Marketplace offers shown on a workspace's quizzes are readable there (title and sponsor only matter).
create policy sponsor_offers_marketplace_read on public.sponsor_offers for select to authenticated
  using (tenant_id is null and status = 'active');
create policy sponsors_marketplace_read on public.sponsors for select to authenticated
  using (tenant_id is null and status = 'active');
revoke insert, update, delete on public.sponsor_offer_stats from authenticated;
revoke update (tenant_id) on public.sponsor_offers from authenticated;
revoke all on public.sponsors, public.sponsor_offers, public.sponsor_offer_stats from anon;

-- Count an impression or a click (API only).
create or replace function public.sponsor_count(p_offer uuid, p_tenant uuid, p_placement text, p_click boolean)
returns void language sql security definer set search_path = public as $$
  insert into sponsor_offer_stats as s (offer_id, tenant_id, day, placement, impressions, clicks)
  values (p_offer, p_tenant, (now() at time zone 'utc')::date, p_placement, case when p_click then 0 else 1 end, case when p_click then 1 else 0 end)
  on conflict (offer_id, day, placement, tenant_id) do update
    set impressions = s.impressions + excluded.impressions, clicks = s.clicks + excluded.clicks
$$;
revoke execute on function public.sponsor_count(uuid, uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.sponsor_count(uuid, uuid, text, boolean) to service_role;

-- New event names for funnels.
alter table public.events drop constraint events_name_check;
alter table public.events add constraint events_name_check check (name in ('quiz_view','session_start','question_answered',
  'session_complete','cta_view','cta_click','lead_submit','cert_issued','cert_share','verify_view','badge_code_sent',
  'sponsor_impression','sponsor_click'));

-- Moderation of marketplace sponsors and offers (Kenly staff, service role only).
create or replace function public.mod_sponsor_queue()
returns table (kind text, id uuid, sponsor text, title text, url text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select 'sponsor', s.id, s.name, null, s.website_url, s.created_at from sponsors s where s.tenant_id is null and s.status = 'pending'
  union all
  select 'offer', o.id, s.name, o.title, o.url, o.created_at from sponsor_offers o join sponsors s on s.id = o.sponsor_id
    where o.tenant_id is null and o.status = 'pending'
  order by created_at
$$;
create or replace function public.mod_set_offer_status(p_offer uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_status not in ('active','paused','rejected') then raise exception 'bad status' using errcode = '22023'; end if;
  update sponsor_offers set status = p_status where id = p_offer;
  insert into audit_log (tenant_id, action, target, detail) values (null, 'sponsor_offer.' || p_status, p_offer::text, '{}');
end $$;
revoke execute on function public.mod_sponsor_queue() from public, anon, authenticated;
revoke execute on function public.mod_set_offer_status(uuid, text) from public, anon, authenticated;
grant execute on function public.mod_sponsor_queue() to service_role;
grant execute on function public.mod_set_offer_status(uuid, text) to service_role;
