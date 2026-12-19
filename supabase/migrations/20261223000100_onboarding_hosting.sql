-- 1. A new workspace is created together with its product, so it can embed or host a quiz
--    straight away (a workspace without a product has no allowed domains).
-- 2. A host may only place quizzes it is allowed to host: its own, or listed in the directory.

create or replace function public.create_tenant(p_name text, p_slug text, p_website text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_url text := lower(btrim(p_website));
  v_host text;
begin
  if v_url !~ '^https?://' then v_url := 'https://' || v_url; end if;
  v_host := substring(v_url from '^https?://([a-z0-9.-]+)(:[0-9]+)?(/.*)?$');
  if v_host is null or v_host !~ '^[a-z0-9.-]+\.[a-z]{2,}$' then
    raise exception 'website must be a public address like https://example.com' using errcode = '22023';
  end if;
  v_id := public.create_tenant(p_name, p_slug);
  insert into public.products (tenant_id, name, target_url, domain, allowed_origins)
  values (v_id, left(btrim(p_name), 120), v_url, regexp_replace(v_host, '^www\.', ''),
          array['https://' || v_host]);
  return v_id;
end $$;
revoke execute on function public.create_tenant(text, text, text) from public, anon;
grant execute on function public.create_tenant(text, text, text) to authenticated;

create or replace function public.check_host_placement() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_bad int;
begin
  select count(*) into v_bad
  from unnest(array[new.quiz_id] || new.next_quiz_ids) as x(id)
  where not exists (
    select 1 from quizzes q join tenants t on t.id = q.tenant_id
    where q.id = x.id and q.status = 'published' and t.status = 'active'
      and (q.directory_status = 'listed' or q.tenant_id = new.tenant_id));
  if v_bad > 0 then
    raise exception 'only your own quizzes or quizzes listed in the directory can be hosted' using errcode = '22023';
  end if;
  if new.quiz_id = any(new.next_quiz_ids) then
    raise exception 'a quiz cannot be its own next badge' using errcode = '22023';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger host_placements_check before insert or update on public.host_placements
  for each row execute function public.check_host_placement();
