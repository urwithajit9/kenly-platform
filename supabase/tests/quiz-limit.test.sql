-- pgTAP: a workspace may have at most max_quizzes live quizzes; Kenly's is unlimited.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(13);

insert into auth.users (id, email) values ('cccccccc-0000-4000-8000-0000000000d1', 'limit@example.com');

create function pg_temp.as_user(p uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
end $$;
create function pg_temp.as_owner() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end $$;

select pg_temp.as_user('cccccccc-0000-4000-8000-0000000000d1');
select public.create_tenant('Limited', 'limited', 'https://limited.dev');
select pg_temp.as_owner();
select is((select max_quizzes from tenants where slug = 'limited'), 3, 'a new workspace may have 3 quizzes');
create temp table ids as select t.id as tenant, p.id as product
  from tenants t join products p on p.tenant_id = t.id where t.slug = 'limited';
grant select on ids to authenticated;

select pg_temp.as_user('cccccccc-0000-4000-8000-0000000000d1');
select lives_ok($$ insert into quizzes (tenant_id, product_id, title, slug)
  select tenant, product, 'Q' || n, 'q' || n from ids, generate_series(1, 3) n $$, 'three quizzes are fine');
select throws_ok($$ insert into quizzes (tenant_id, product_id, title, slug) select tenant, product, 'Q4', 'q4' from ids $$,
  'P0001', 'This workspace can have 3 quizzes. Archive one to add another.', 'a fourth is refused');
select throws_ok($$ update tenants set max_quizzes = 10 where slug = 'limited' $$, '42501', null, 'a workspace cannot raise its own limit');

select lives_ok($$ select public.archive_quiz((select id from quizzes where slug = 'q1')) $$, 'archive one');
select lives_ok($$ insert into quizzes (tenant_id, product_id, title, slug) select tenant, product, 'Q4', 'q4' from ids $$,
  'then a new one fits');

select pg_temp.as_owner();
select throws_ok($$ update quizzes set status = 'draft' where slug = 'q1' $$, 'P0001', null,
  'bringing an archived quiz back counts too');
select lives_ok($$ update quizzes set title = 'Renamed' where slug = 'q2' $$, 'editing a live quiz is not limited');

-- Restore brings an archived quiz back as a draft, and only when there's room.
select pg_temp.as_user('cccccccc-0000-4000-8000-0000000000d1');
select throws_ok($$ select public.restore_quiz((select id from quizzes where slug = 'q1')) $$, 'P0001', null,
  'restore is refused at the limit');
select public.archive_quiz((select id from quizzes where slug = 'q4'));
select lives_ok($$ select public.restore_quiz((select id from quizzes where slug = 'q1')) $$, 'restore works when there is room');
select pg_temp.as_owner();
select is((select status from quizzes where slug = 'q1'), 'draft', 'a restored quiz is a draft');

update tenants set max_quizzes = null where slug = 'limited';
select lives_ok($$ insert into quizzes (tenant_id, product_id, title, slug)
  select tenant, product, 'More' || n, 'more' || n from ids, generate_series(1, 5) n $$, 'no limit when max_quizzes is null');
select is((select count(*)::int from quizzes q join ids on q.tenant_id = ids.tenant where status <> 'archived'), 8,
  'eight live quizzes');

select * from finish();
rollback;
