-- pgTAP: moderation functions are staff-only and do what they say.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(10);

insert into certificates (verification_code, tenant_id, tenant_name, product_name, quiz_title, track, display_name,
  name_status, score_pct, correct_count, total_questions, pool_size, signature, manage_token_hash)
values ('dp_aaaaaaaaaaaaaaaaaaaaaaaaaa', '00000000-0000-4000-8000-000000000001', 'Acme Tools', 'Acme Env', 'Env Mastery',
  'Expert', 'Admin Official', 'pending_review', 88, 7, 8, 24, 'k1.x', 'h');
update quizzes set directory_status = 'pending' where slug = 'env-mastery';

select is((select count(*)::int from mod_pending_listings()), 1, 'pending listings are listed');
select lives_ok($$ select mod_set_listing('acme', 'env-mastery', 'listed', 'looks fine') $$, 'staff can list a quiz');
select is((select directory_status from quizzes where slug = 'env-mastery'), 'listed', 'listing status changed');
select is((select count(*)::int from mod_pending_names()), 1, 'names awaiting review are listed');
select lives_ok($$ select mod_set_name('dp_aaaaaaaaaaaaaaaaaaaaaaaaaa', false) $$, 'staff can reject a name');
select is((select name_status from certificates where verification_code = 'dp_aaaaaaaaaaaaaaaaaaaaaaaaaa'), 'rejected', 'name rejected');
select lives_ok($$ select mod_revoke('dp_aaaaaaaaaaaaaaaaaaaaaaaaaa', 'reported impersonation') $$, 'staff can revoke');
select lives_ok($$ select mod_set_ceiling('acme', 25000) $$, 'staff can raise a ceiling');

insert into auth.users (id, email) values ('aaaaaaaa-0000-4000-8000-000000000009', 'm@example.com');
insert into tenant_members values ('00000000-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000009', 'owner');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-4000-8000-000000000009","role":"authenticated"}', true);
select throws_ok($$ select mod_set_ceiling('acme', 999999) $$, '42501', null, 'tenant owners cannot moderate');
select throws_ok($$ select * from mod_pending_listings() $$, '42501', null, 'tenant owners cannot see the queue');

select * from finish();
rollback;
