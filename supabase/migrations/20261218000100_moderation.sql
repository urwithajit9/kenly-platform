-- Moderation for DevProof staff. These functions are for the service role and the database
-- owner only (scripts/moderate.ts); tenant members cannot call them.

create or replace function public.mod_pending_listings()
returns table (quiz_id uuid, tenant text, quiz text, title text, product text, domain text, domain_verified boolean, published_at timestamptz)
language sql stable security definer set search_path = public as $$
  select q.id, t.slug, q.slug, q.title, p.name, p.domain, p.domain_verified_at is not null, q.published_at
  from quizzes q join tenants t on t.id = q.tenant_id join products p on p.id = q.product_id
  where q.directory_status = 'pending' order by q.published_at
$$;

create or replace function public.mod_set_listing(p_tenant text, p_quiz text, p_decision text, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_tenant uuid; v_verified timestamptz;
begin
  if p_decision not in ('listed', 'rejected', 'unlisted') then
    raise exception 'decision must be listed, rejected or unlisted' using errcode = 'P0001';
  end if;
  select q.id, q.tenant_id, p.domain_verified_at into v_id, v_tenant, v_verified
    from quizzes q join tenants t on t.id = q.tenant_id join products p on p.id = q.product_id
    where t.slug = p_tenant and q.slug = p_quiz;
  if v_id is null then raise exception 'quiz % not found', p_tenant || '/' || p_quiz using errcode = 'P0002'; end if;
  if p_decision = 'listed' and v_verified is null then
    raise exception 'domain is not verified' using errcode = 'P0001';
  end if;
  update quizzes set directory_status = p_decision where id = v_id;
  insert into audit_log (tenant_id, action, target, detail)
    values (v_tenant, 'moderation.listing', p_tenant || '/' || p_quiz, jsonb_build_object('decision', p_decision, 'note', p_note));
end $$;

create or replace function public.mod_pending_names()
returns table (code text, display_name text, tenant_name text, quiz_title text, issued_at timestamptz)
language sql stable security definer set search_path = public as $$
  select verification_code, display_name, tenant_name, quiz_title, issued_at
  from certificates where name_status = 'pending_review' and status = 'valid' order by issued_at
$$;

-- Approving shows the chosen name; rejecting keeps the badge but shows "Verified developer".
create or replace function public.mod_set_name(p_code text, p_approve boolean)
returns void language plpgsql security definer set search_path = public as $$
declare v_tenant uuid;
begin
  update certificates set name_status = case when p_approve then 'ok' else 'rejected' end
    where verification_code = p_code and name_status = 'pending_review' returning tenant_id into v_tenant;
  if not found then raise exception 'no pending name for %', p_code using errcode = 'P0002'; end if;
  insert into audit_log (tenant_id, action, target, detail)
    values (v_tenant, 'moderation.name', p_code, jsonb_build_object('approved', p_approve));
end $$;

create or replace function public.mod_reports(p_days int default 7)
returns table (code text, reason text, reported_at timestamptz, badge_status text, tenant_name text)
language sql stable security definer set search_path = public as $$
  select a.target, a.detail ->> 'reason', a.created_at, c.status, c.tenant_name
  from audit_log a left join certificates c on c.verification_code = a.target
  where a.action = 'certificate.report' and a.created_at > now() - make_interval(days => p_days)
  order by a.created_at desc
$$;

create or replace function public.mod_revoke(p_code text, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare v_tenant uuid;
begin
  update certificates set status = 'revoked', revoked_reason = left(p_reason, 500)
    where verification_code = p_code and status = 'valid' returning tenant_id into v_tenant;
  if not found then raise exception 'no valid badge %', p_code using errcode = 'P0002'; end if;
  insert into audit_log (tenant_id, action, target, detail)
    values (v_tenant, 'moderation.revoke', p_code, jsonb_build_object('reason', p_reason));
end $$;

create or replace function public.mod_set_ceiling(p_tenant text, p_ceiling int)
returns void language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  update tenants set session_ceiling = p_ceiling where slug = p_tenant returning id into v_id;
  if v_id is null then raise exception 'tenant % not found', p_tenant using errcode = 'P0002'; end if;
  insert into audit_log (tenant_id, action, target, detail)
    values (v_id, 'moderation.ceiling', p_tenant, jsonb_build_object('ceiling', p_ceiling));
end $$;

create or replace function public.mod_set_tenant_status(p_tenant text, p_status text)
returns void language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if p_status not in ('active', 'suspended') then raise exception 'status must be active or suspended' using errcode = 'P0001'; end if;
  update tenants set status = p_status where slug = p_tenant returning id into v_id;
  if v_id is null then raise exception 'tenant % not found', p_tenant using errcode = 'P0002'; end if;
  insert into audit_log (tenant_id, action, target, detail)
    values (v_id, 'moderation.tenant_status', p_tenant, jsonb_build_object('status', p_status));
end $$;

do $$
declare f text;
begin
  foreach f in array array[
    'mod_pending_listings()', 'mod_set_listing(text,text,text,text)', 'mod_pending_names()', 'mod_set_name(text,boolean)',
    'mod_reports(int)', 'mod_revoke(text,text)', 'mod_set_ceiling(text,int)', 'mod_set_tenant_status(text,text)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
