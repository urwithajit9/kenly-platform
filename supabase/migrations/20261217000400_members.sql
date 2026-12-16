-- Member management for the admin app. auth.users is not readable under RLS, so these
-- SECURITY DEFINER functions expose only what a member of the tenant may see.

create or replace function public.tenant_members_with_email(p_tenant uuid)
returns table (user_id uuid, role text, email text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.assert_tenant_role(p_tenant, array['owner','admin','viewer']);
  return query select m.user_id, m.role, u.email::text
    from public.tenant_members m join auth.users u on u.id = m.user_id
    where m.tenant_id = p_tenant order by m.created_at;
end $$;

-- Owners add people who have signed in to DevProof at least once.
create or replace function public.add_member_by_email(p_tenant uuid, p_email text, p_role text) returns void
language plpgsql security definer set search_path = public as $$
declare v_user uuid;
begin
  perform public.assert_tenant_role(p_tenant, array['owner']);
  if p_role not in ('admin','viewer') then raise exception 'role must be admin or viewer' using errcode = 'P0001'; end if;
  select id into v_user from auth.users where lower(email) = lower(p_email);
  if v_user is null then
    raise exception 'No DevProof account uses that email yet. Ask them to sign in once, then add them.' using errcode = 'P0001';
  end if;
  insert into public.tenant_members (tenant_id, user_id, role) values (p_tenant, v_user, p_role)
    on conflict (tenant_id, user_id) do update set role = excluded.role;
  insert into public.audit_log (tenant_id, actor, action, target) values (p_tenant, auth.uid(), 'member.add', lower(p_email));
end $$;

revoke execute on function public.tenant_members_with_email(uuid), public.add_member_by_email(uuid, text, text) from public, anon;
grant execute on function public.tenant_members_with_email(uuid), public.add_member_by_email(uuid, text, text) to authenticated, service_role;
