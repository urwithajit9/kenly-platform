-- How many quizzes a workspace may have (archived ones don't count).
-- Every workspace gets 3, which fits one product: its tool, the topic around it,
-- and one more. Kenly's own workspace is unlimited (null), since it runs the
-- public quiz catalogue. Only Kenly changes a limit (authenticated users have no
-- update grant on this column).

alter table public.tenants
  add column max_quizzes int default 3 check (max_quizzes is null or max_quizzes > 0);
comment on column public.tenants.max_quizzes is
  'Most non-archived quizzes this workspace may have; null = unlimited.';

update public.tenants set max_quizzes = null where slug = 'kenly';

create or replace function public.check_quiz_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_max int; v_count int;
begin
  -- Only a quiz that becomes live counts: a new one, or an archived one brought back.
  if new.status = 'archived' then return new; end if;
  if tg_op = 'UPDATE' and old.status <> 'archived' then return new; end if;
  -- Lock the workspace row so two quizzes created at once can't both slip under the limit.
  select max_quizzes into v_max from public.tenants where id = new.tenant_id for update;
  if v_max is null then return new; end if;
  select count(*) into v_count from public.quizzes
    where tenant_id = new.tenant_id and status <> 'archived' and id <> new.id;
  if v_count >= v_max then
    raise exception 'This workspace can have % quizzes. Archive one to add another.', v_max
      using errcode = 'P0001', hint = 'quiz_limit';
  end if;
  return new;
end $$;

create trigger quizzes_limit
  before insert or update of status on public.quizzes
  for each row execute function public.check_quiz_limit();
