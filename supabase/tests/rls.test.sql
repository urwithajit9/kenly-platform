-- pgTAP: tenant isolation and privilege tests. Run with `pg_prove` or `supabase test db`.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(33);

-- Fixtures (as the migration owner).
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'a@example.com'),
  ('bbbbbbbb-0000-4000-8000-000000000001', 'b@example.com'),
  ('cccccccc-0000-4000-8000-000000000001', 'viewer@example.com');

create function pg_temp.as_user(p uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
end $$;
create function pg_temp.as_anon() returns void language plpgsql as $$
begin
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
end $$;
create function pg_temp.as_owner() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end $$;

-- 1. Default deny
select is((select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity), 0,
  'every public table has RLS enabled');

-- Tenant A (user A) and tenant B (user B), created through the public function.
select pg_temp.as_user('aaaaaaaa-0000-4000-8000-000000000001');
select lives_ok($$ select public.create_tenant('Tenant A', 'tenant-a') $$, 'user A creates a workspace');
select pg_temp.as_user('bbbbbbbb-0000-4000-8000-000000000001');
select lives_ok($$ select public.create_tenant('Tenant B', 'tenant-b') $$, 'user B creates a workspace');

select pg_temp.as_owner();
create temp table ids as select
  (select id from tenants where slug = 'tenant-a') as ta,
  (select id from tenants where slug = 'tenant-b') as tb;
grant select on ids to authenticated, anon;
insert into tenant_members (tenant_id, user_id, role)
  select ta, 'cccccccc-0000-4000-8000-000000000001', 'viewer' from ids;

-- Content for both tenants, written through RLS as each owner.
select pg_temp.as_user('aaaaaaaa-0000-4000-8000-000000000001');
select lives_ok($$ insert into products (tenant_id, name, target_url, domain)
  select ta, 'A Product', 'https://a.example.com', 'a.example.com' from ids $$, 'owner A inserts own product');
select lives_ok($$ insert into quizzes (tenant_id, product_id, title, slug)
  select ta, (select id from products where name = 'A Product'), 'A Quiz', 'a-quiz' from ids $$, 'owner A inserts own quiz');
select pg_temp.as_user('bbbbbbbb-0000-4000-8000-000000000001');
select lives_ok($$ insert into products (tenant_id, name, target_url, domain)
  select tb, 'B Product', 'https://b.example.com', 'b.example.com' from ids $$, 'owner B inserts own product');
select lives_ok($$ insert into quizzes (tenant_id, product_id, title, slug)
  select tb, (select id from products where name = 'B Product'), 'B Quiz', 'getting-started' from ids $$, 'owner B inserts own quiz');

-- 2. Cross-tenant reads
select pg_temp.as_user('aaaaaaaa-0000-4000-8000-000000000001');
select is((select count(*)::int from tenants), 1, 'A sees only its own tenant');
select is((select count(*)::int from products where name = 'B Product'), 0, 'A cannot read B products');
select is((select count(*)::int from quizzes where title = 'B Quiz'), 0, 'A cannot read B quizzes');
select is((select count(*)::int from cta_rules), 3, 'A sees only its own three seeded CTA rules');

-- 3. Cross-tenant writes
select throws_ok($$ insert into products (tenant_id, name, target_url, domain)
  select tb, 'Sneaky', 'https://x.example.com', 'x.example.com' from ids $$, '42501', null,
  'A cannot insert into tenant B');
update quizzes set title = 'hijacked' where title = 'B Quiz';
select pg_temp.as_user('bbbbbbbb-0000-4000-8000-000000000001');
select is((select title from quizzes where slug = 'getting-started'), 'B Quiz', 'A cannot update B quiz');
select lives_ok($$ insert into quizzes (tenant_id, product_id, title, slug)
  select tb, (select id from products where name = 'B Product'), 'B Quiz 2', 'a-quiz' from ids $$,
  'slugs are unique per tenant, not globally');

-- 4. Functions check the caller's role
select throws_ok($$ select publish_quiz((select id from quizzes where title = 'B Quiz')) $$, 'P0001', null,
  'publish refuses an empty pool');
select pg_temp.as_user('aaaaaaaa-0000-4000-8000-000000000001');
select pg_temp.as_owner();
create temp table bq as select id from quizzes where title = 'B Quiz';
grant select on bq to authenticated;
select pg_temp.as_user('aaaaaaaa-0000-4000-8000-000000000001');
select throws_ok($$ select publish_quiz((select id from bq)) $$, '42501', null,
  'A cannot publish B''s quiz');
select throws_ok($$ select job_retention() $$, '42501', null, 'members cannot run jobs');

-- 5. Column and table privileges
select throws_ok($$ update tenants set session_ceiling = 999999 $$, '42501', null,
  'tenants cannot raise their own abuse ceiling');
select throws_ok($$ insert into sessions (tenant_id, quiz_id, track, token_hash, question_ids, option_orders, total_questions)
  select ta, (select id from quizzes where title = 'A Quiz'), 'Beginner', 'x', '{}', '[]', 5 from ids $$, '42501', null,
  'members cannot write sessions');
select throws_ok($$ select key_hash from api_keys $$, '42501', null, 'API key hashes are not readable');

-- 6. Leads are hidden from viewers
select pg_temp.as_owner();
insert into leads (tenant_id, email, consent_share_with_tenant, consent_text_version)
  select ta, 'dev@example.com', true, 'v1' from ids;
select pg_temp.as_user('cccccccc-0000-4000-8000-000000000001');
select is((select count(*)::int from leads), 0, 'viewers cannot read leads');
select pg_temp.as_user('aaaaaaaa-0000-4000-8000-000000000001');
select is((select count(*)::int from leads), 1, 'owners can read their leads');
select pg_temp.as_user('bbbbbbbb-0000-4000-8000-000000000001');
select is((select count(*)::int from leads), 0, 'other tenants cannot read leads');

-- 6b. Member functions
select pg_temp.as_user('cccccccc-0000-4000-8000-000000000001');
select is((select count(*)::int from tenant_members_with_email((select ta from ids))), 2, 'members see who else is in their workspace');
select pg_temp.as_user('bbbbbbbb-0000-4000-8000-000000000001');
select throws_ok($$ select * from tenant_members_with_email((select ta from ids)) $$, '42501', null, 'outsiders cannot list members');
select pg_temp.as_user('cccccccc-0000-4000-8000-000000000001');
select throws_ok($$ select add_member_by_email((select ta from ids), 'b@example.com', 'admin') $$, '42501', null, 'only owners add members');

-- 6c. Products and modules
select pg_temp.as_user('aaaaaaaa-0000-4000-8000-000000000001');
select lives_ok($$ update tenants set products = '{leads}' where slug = 'tenant-a' $$, 'owners choose their products');
select is((select quiz_effective_modules(id) from quizzes where title = 'A Quiz'),
  '{"leads": true, "badges": false, "sponsors": false}'::jsonb, 'badges need the skills product');
select throws_ok($$ update tenants set products = '{billing}' where slug = 'tenant-a' $$, '23514', null, 'unknown products are refused');
select pg_temp.as_user('cccccccc-0000-4000-8000-000000000001');
update quizzes set modules = '{"leads":false,"badges":true,"sponsors":false}';
select pg_temp.as_owner();
select is((select modules ->> 'leads' from quizzes where title = 'A Quiz'), 'true', 'viewers cannot change modules');

-- 7. Anonymous callers reach nothing
select pg_temp.as_anon();
select throws_ok($$ select * from tenants $$, '42501', null, 'anon cannot read tenants');
select throws_ok($$ select * from certificates $$, '42501', null, 'anon cannot read certificates');

-- 8. Integrity: composite keys refuse cross-tenant references, even for the service role
select pg_temp.as_owner();
select throws_ok($$ insert into questions (tenant_id, quiz_id, level, question_text, options, correct_index)
  select ta, (select id from quizzes where title = 'B Quiz'), 'Beginner', 'Cross tenant?', '["a","b"]', 0 from ids $$,
  '23503', null, 'a question cannot point at another tenant''s quiz');

select * from finish();
rollback;
