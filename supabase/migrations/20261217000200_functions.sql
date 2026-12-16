-- Helpers and database functions. SECURITY DEFINER functions pin search_path and
-- check the caller's tenant role themselves.

create or replace function public.request_role() returns text
language sql stable as $$
  select coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
    current_user::text
  )
$$;

create or replace function public.is_service() returns boolean
language sql stable as $$ select public.request_role() = 'service_role' $$;

create or replace function public.auth_tenant_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
  select tenant_id from public.tenant_members where user_id = auth.uid()
$$;

create or replace function public.auth_tenant_ids_with_role(roles text[]) returns setof uuid
language sql stable security definer set search_path = public as $$
  select tenant_id from public.tenant_members where user_id = auth.uid() and role = any(roles)
$$;

create or replace function public.assert_tenant_role(p_tenant uuid, roles text[]) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if public.is_service() then return; end if;
  if auth.uid() is null or not exists (
    select 1 from public.tenant_members where tenant_id = p_tenant and user_id = auth.uid() and role = any(roles)
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
end $$;

-- A signed-in user creates a workspace and becomes its owner.
create or replace function public.create_tenant(p_name text, p_slug text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'sign in required' using errcode = '42501'; end if;
  if (select count(*) from public.tenant_members where user_id = auth.uid() and role = 'owner') >= 5 then
    raise exception 'workspace limit reached' using errcode = 'P0001';
  end if;
  insert into public.tenants (name, slug) values (p_name, p_slug) returning id into v_id;
  insert into public.tenant_members (tenant_id, user_id, role) values (v_id, auth.uid(), 'owner');
  insert into public.audit_log (tenant_id, actor, action, target) values (v_id, auth.uid(), 'tenant.create', p_slug);
  return v_id;
end $$;

-- Every new quiz gets three score-band rules: 0 docs, 60 features, 80 install/signup.
create or replace function public.seed_cta_rules() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_url text;
begin
  select target_url into v_url from public.products where id = new.product_id;
  insert into public.cta_rules (tenant_id, quiz_id, min_score, headline, cta_type, cta_label, cta_value) values
    (new.tenant_id, new.id, 0,  'Start with the fundamentals', 'link', 'Read the docs', v_url),
    (new.tenant_id, new.id, 60, 'You know the basics, see what else it can do', 'link', 'Explore features', v_url),
    (new.tenant_id, new.id, 80, 'You are ready to use it in a real project', 'link', 'Get started', v_url);
  return new;
end $$;
create trigger quizzes_seed_cta after insert on public.quizzes
  for each row execute function public.seed_cta_rules();

-- Pool counts per track, used by the publish check and the setup wizard.
create or replace function public.quiz_pool_counts(p_quiz uuid)
returns table (level text, active int, required int)
language sql stable security invoker set search_path = public as $$
  with q as (select config from public.quizzes where id = p_quiz),
  req as (
    select 'Beginner' as level, (config->>'beginner')::int * 3 as required from q union all
    select 'Expert', (config->>'expert')::int * 3 from q union all
    select 'Master', (config->>'master')::int * 3 from q
  )
  select r.level,
    (select count(*)::int from public.questions where quiz_id = p_quiz and level = r.level and status = 'active'),
    r.required
  from req r
$$;

create or replace function public.publish_quiz(p_quiz uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_tenant uuid; v_short text;
begin
  select tenant_id into v_tenant from public.quizzes where id = p_quiz for update;
  if v_tenant is null then raise exception 'quiz not found' using errcode = 'P0002'; end if;
  perform public.assert_tenant_role(v_tenant, array['owner','admin']);
  select string_agg(level || ' ' || active || '/' || required, ', ') into v_short
    from public.quiz_pool_counts(p_quiz) where active < required;
  if v_short is not null then
    raise exception 'question pools too small: %', v_short using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.cta_rules where quiz_id = p_quiz and min_score = 0) then
    raise exception 'a call to action for score 0 is required' using errcode = 'P0001';
  end if;
  update public.quizzes set status = 'published', published_at = coalesce(published_at, now()), archived_at = null
    where id = p_quiz;
  insert into public.audit_log (tenant_id, actor, action, target) values (v_tenant, auth.uid(), 'quiz.publish', p_quiz::text);
end $$;

create or replace function public.archive_quiz(p_quiz uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_tenant uuid;
begin
  select tenant_id into v_tenant from public.quizzes where id = p_quiz;
  if v_tenant is null then raise exception 'quiz not found' using errcode = 'P0002'; end if;
  perform public.assert_tenant_role(v_tenant, array['owner','admin']);
  update public.quizzes set status = 'archived', archived_at = now(), directory_status = 'unlisted' where id = p_quiz;
  insert into public.audit_log (tenant_id, actor, action, target) values (v_tenant, auth.uid(), 'quiz.archive', p_quiz::text);
end $$;

-- Directory listing needs a published quiz and a proven domain; DevProof moderates 'pending'.
create or replace function public.request_listing(p_quiz uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_tenant uuid; v_status text; v_verified timestamptz;
begin
  select q.tenant_id, q.status, p.domain_verified_at into v_tenant, v_status, v_verified
    from public.quizzes q join public.products p on p.id = q.product_id where q.id = p_quiz;
  if v_tenant is null then raise exception 'quiz not found' using errcode = 'P0002'; end if;
  perform public.assert_tenant_role(v_tenant, array['owner','admin']);
  if v_status <> 'published' then raise exception 'publish the quiz first' using errcode = 'P0001'; end if;
  if v_verified is null then raise exception 'verify the product domain first' using errcode = 'P0001'; end if;
  update public.quizzes set directory_status = 'pending' where id = p_quiz and directory_status in ('unlisted','rejected');
end $$;

create or replace function public.revoke_certificate(p_code text, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare v_tenant uuid;
begin
  select tenant_id into v_tenant from public.certificates where verification_code = p_code;
  if not found then raise exception 'badge not found' using errcode = 'P0002'; end if;
  if v_tenant is null and not public.is_service() then raise exception 'forbidden' using errcode = '42501'; end if;
  if v_tenant is not null then perform public.assert_tenant_role(v_tenant, array['owner','admin']); end if;
  update public.certificates set status = 'revoked', revoked_reason = left(p_reason, 500)
    where verification_code = p_code and status = 'valid';
  insert into public.audit_log (tenant_id, actor, action, target, detail)
    values (v_tenant, auth.uid(), 'certificate.revoke', p_code, jsonb_build_object('reason', p_reason));
end $$;

-- Near-duplicate detection for the question editor (trigram similarity above 0.8).
create or replace function public.similar_questions(p_quiz uuid, p_text text)
returns table (id uuid, question_text text, similarity real)
language sql stable security invoker set search_path = public, extensions as $$
  select q.id, q.question_text, extensions.similarity(q.question_text, p_text)
  from public.questions q
  where q.quiz_id = p_quiz and q.status = 'active' and extensions.similarity(q.question_text, p_text) > 0.8
  order by 3 desc limit 5
$$;

-- Sessions this calendar month (UTC), for the abuse ceiling and the admin usage screen.
create or replace function public.tenant_month_sessions(p_tenant uuid) returns int
language sql stable security invoker set search_path = public as $$
  select count(*)::int from public.sessions
  where tenant_id = p_tenant and started_at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc'
$$;

-- Jobs (called by the Worker's cron handler with the service role).

create or replace function public.job_expire_sessions() returns int
language sql security definer set search_path = public as $$
  with u as (
    update public.sessions set status = 'expired'
    where status = 'in_progress' and expires_at < now() returning 1
  ) select count(*)::int from u
$$;

create or replace function public.job_rollups(p_since timestamptz default now() - interval '2 days') returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into public.daily_stats (tenant_id, quiz_id, day, views, starts, completes, passes, cta_clicks, leads)
  select tenant_id, quiz_id, (created_at at time zone 'utc')::date,
    count(*) filter (where name = 'quiz_view'),
    count(*) filter (where name = 'session_start'),
    count(*) filter (where name = 'session_complete'),
    count(*) filter (where name = 'session_complete' and (props->>'passed')::boolean),
    count(*) filter (where name = 'cta_click'),
    count(*) filter (where name = 'lead_submit')
  from public.events
  where quiz_id is not null and created_at >= date_trunc('day', p_since)
  group by 1, 2, 3
  on conflict (quiz_id, day) do update set
    views = excluded.views, starts = excluded.starts, completes = excluded.completes,
    passes = excluded.passes, cta_clicks = excluded.cta_clicks, leads = excluded.leads;

  insert into public.question_stats (question_id, tenant_id, served, correct, median_ms, updated_at)
  select a.question_id, a.tenant_id, count(*), count(*) filter (where a.is_correct),
    percentile_cont(0.5) within group (order by a.ms_taken)::int, now()
  from public.session_answers a
  where a.question_id is not null
    and a.question_id in (select question_id from public.session_answers where answered_at >= p_since)
  group by a.question_id, a.tenant_id
  on conflict (question_id) do update set
    served = excluded.served, correct = excluded.correct, median_ms = excluded.median_ms, updated_at = now();
end $$;

create or replace function public.job_retention() returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb := '{}';
  n int;
begin
  delete from public.sessions where started_at < now() - interval '90 days';
  get diagnostics n = row_count; r := r || jsonb_build_object('sessions', n);
  delete from public.events where created_at < now() - interval '13 months';
  get diagnostics n = row_count; r := r || jsonb_build_object('events', n);
  delete from public.leads where deleted_at < now() - interval '7 days';
  get diagnostics n = row_count; r := r || jsonb_build_object('leads', n);
  delete from public.webhook_deliveries where created_at < now() - interval '30 days';
  delete from public.privacy_requests where created_at < now() - interval '30 days';
  update public.privacy_requests set status = 'expired' where status = 'pending' and expires_at < now();
  delete from public.audit_log where created_at < now() - interval '24 months';
  return r;
end $$;

-- Function privileges: nothing for anon; members call tenant-facing functions; jobs are service-only.
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated, service_role;
revoke execute on function public.job_expire_sessions(), public.job_rollups(timestamptz), public.job_retention()
  from authenticated;
