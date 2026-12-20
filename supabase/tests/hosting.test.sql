-- pgTAP: a workspace is created with its product; a host may only place quizzes it can host.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(12);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-4000-8000-0000000000c1', 'host@example.com'),
  ('bbbbbbbb-0000-4000-8000-0000000000c2', 'maker@example.com');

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

-- Workspace + product in one call.
select pg_temp.as_user('aaaaaaaa-0000-4000-8000-0000000000c1');
select throws_ok($$ select public.create_tenant('Bad', 'bad-site', 'localhost:3000') $$, '22023', null, 'a local address is refused');
select throws_ok($$ select public.create_tenant('Bad', 'bad-site', 'not a url') $$, '22023', null, 'junk is refused');
select lives_ok($$ select public.create_tenant('Hosty', 'hosty', 'WWW.Hosty.dev/docs') $$, 'workspace with a website');
select pg_temp.as_owner();
select results_eq(
  $$ select p.name, p.target_url, p.domain, p.allowed_origins from products p join tenants t on t.id = p.tenant_id where t.slug = 'hosty' $$,
  $$ values ('Hosty'::text, 'https://www.hosty.dev/docs'::text, 'hosty.dev'::text, array['https://www.hosty.dev']::text[]) $$,
  'product created with the site as its allowed domain');
select is((select count(*)::int from tenants where slug = 'bad-site'), 0, 'nothing is left behind by a refused website');

-- The maker's quizzes: one listed, one not.
select pg_temp.as_user('bbbbbbbb-0000-4000-8000-0000000000c2');
select public.create_tenant('Maker', 'maker', 'https://maker.dev');
select pg_temp.as_owner();
insert into quizzes (tenant_id, product_id, title, slug, status, directory_status)
  select t.id, p.id, 'Listed', 'listed', 'published', 'listed' from tenants t join products p on p.tenant_id = t.id where t.slug = 'maker';
insert into quizzes (tenant_id, product_id, title, slug, status, directory_status)
  select t.id, p.id, 'Private', 'private', 'published', 'unlisted' from tenants t join products p on p.tenant_id = t.id where t.slug = 'maker';
create temp table ids as select
  (select id from tenants where slug = 'hosty') as host,
  (select id from quizzes where slug = 'listed') as listed,
  (select id from quizzes where slug = 'private') as private;
grant select on ids to authenticated;

select pg_temp.as_user('aaaaaaaa-0000-4000-8000-0000000000c1');
select lives_ok($$ insert into host_placements (tenant_id, quiz_id, headline, cta_label, cta_value)
  select host, listed, 'Try Hosty', 'Go', 'https://hosty.dev' from ids $$, 'a listed quiz can be hosted');
select throws_ok($$ insert into host_placements (tenant_id, quiz_id, headline, cta_label, cta_value)
  select host, private, 'Try Hosty', 'Go', 'https://hosty.dev' from ids $$, '22023', null, 'an unlisted quiz of another workspace cannot');
select throws_ok($$ update host_placements set next_quiz_ids = array[(select private from ids)] $$, '22023', null, 'nor be a next badge');
select throws_ok($$ update host_placements set next_quiz_ids = array[(select listed from ids)] $$, '22023', null, 'a quiz is not its own next badge');
select throws_ok($$ update host_placements set cta_value = 'javascript:alert(1)' $$, '23514', null, 'a link must be https');
select lives_ok($$ update host_placements set status = 'paused' $$, 'other edits are fine');
select is((select count(*)::int from host_placements where status = 'paused'), 1, 'and are saved');

select * from finish();
rollback;
