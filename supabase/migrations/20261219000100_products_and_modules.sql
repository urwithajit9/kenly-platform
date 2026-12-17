-- Kenly Core + products (plan document 5). A workspace chooses its products; each quiz chooses
-- its modules. A module is effective only when its product is enabled for the workspace:
--   leads   needs product 'leads'
--   badges  needs product 'skills'
--   sponsors may appear on any quiz the owner enables it for (plan 5, sponsor placement)
-- Defaults keep current behaviour: both products on, leads and badges on, sponsors off.

alter table public.tenants
  add column products text[] not null default '{leads,skills}'
  check (products <@ array['leads','skills']::text[] and cardinality(products) >= 1);

alter table public.quizzes
  add column modules jsonb not null default '{"leads": true, "badges": true, "sponsors": false}'
  check (
    jsonb_typeof(modules) = 'object'
    and jsonb_typeof(modules -> 'leads') = 'boolean'
    and jsonb_typeof(modules -> 'badges') = 'boolean'
    and jsonb_typeof(modules -> 'sponsors') = 'boolean'
  );

-- Owners choose products; owners and admins choose modules per quiz.
grant update (products) on public.tenants to authenticated;
grant insert (modules), update (modules) on public.quizzes to authenticated;

-- Effective modules for a quiz, used by the API and the admin app.
create or replace function public.quiz_effective_modules(p_quiz uuid) returns jsonb
language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'leads',    (q.modules ->> 'leads')::boolean and 'leads' = any(t.products),
    'badges',   (q.modules ->> 'badges')::boolean and 'skills' = any(t.products),
    'sponsors', (q.modules ->> 'sponsors')::boolean)
  from quizzes q join tenants t on t.id = q.tenant_id where q.id = p_quiz
$$;
revoke execute on function public.quiz_effective_modules(uuid) from public, anon;
grant execute on function public.quiz_effective_modules(uuid) to authenticated, service_role;
