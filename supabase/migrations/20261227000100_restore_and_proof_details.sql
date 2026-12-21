-- Restore an archived quiz (as a draft). The quiz limit trigger counts it back in, so a full
-- workspace gets "This workspace can have N quizzes. Archive one to add another."
create or replace function public.restore_quiz(p_quiz uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_tenant uuid;
begin
  select tenant_id into v_tenant from public.quizzes where id = p_quiz and status = 'archived';
  if v_tenant is null then raise exception 'archived quiz not found' using errcode = 'P0002'; end if;
  perform public.assert_tenant_role(v_tenant, array['owner','admin']);
  update public.quizzes set status = 'draft', archived_at = null where id = p_quiz;
  insert into public.audit_log (tenant_id, actor, action, target) values (v_tenant, auth.uid(), 'quiz.restore', p_quiz::text);
end $$;
revoke all on function public.restore_quiz(uuid) from public, anon;
grant execute on function public.restore_quiz(uuid) to authenticated;

-- How a domain was proven ('dns' or 'meta'), shown next to the date in Setup.
alter table public.products add column domain_verify_method text check (domain_verify_method in ('dns', 'meta'));
