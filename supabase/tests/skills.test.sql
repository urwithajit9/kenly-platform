-- pgTAP: Kenly Skills tables (topics, sponsors, offers, stats, badge claims).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(21);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-4000-8000-0000000000a1', 'sa@example.com'),
  ('bbbbbbbb-0000-4000-8000-0000000000b1', 'sb@example.com');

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

select pg_temp.as_user('aaaaaaaa-0000-4000-8000-0000000000a1');
select public.create_tenant('Skills A', 'skills-a');
select pg_temp.as_user('bbbbbbbb-0000-4000-8000-0000000000b1');
select public.create_tenant('Skills B', 'skills-b');
select pg_temp.as_owner();
create temp table ids as select
  (select id from tenants where slug = 'skills-a') as ta,
  (select id from tenants where slug = 'skills-b') as tb;
grant select on ids to authenticated;
insert into products (tenant_id, name, target_url, domain) select ta, 'SA', 'https://sa.example.com', 'sa.example.com' from ids;
insert into quizzes (tenant_id, product_id, title, slug)
  select ta, (select id from products where name = 'SA'), 'SA Quiz', 'sa-quiz' from ids;
-- A marketplace sponsor and offer, added by Kenly.
insert into sponsors (id, tenant_id, name, website_url) values ('dddddddd-0000-4000-8000-000000000001', null, 'Market Co', 'https://market.example.com');
insert into sponsor_offers (id, sponsor_id, title, url, topics)
  values ('dddddddd-0000-4000-8000-000000000002', 'dddddddd-0000-4000-8000-000000000001', 'Market course', 'https://market.example.com/c', '{rust}');

-- Topics
select pg_temp.as_user('aaaaaaaa-0000-4000-8000-0000000000a1');
select lives_ok($$ insert into questions (tenant_id, quiz_id, level, question_text, options, correct_index, topics)
  select ta, (select id from quizzes where slug = 'sa-quiz'), 'Beginner', 'What is ownership?', '["a","b"]', 0, '{rust,memory}' from ids $$,
  'owners tag questions with topics');
select throws_ok($$ insert into questions (tenant_id, quiz_id, level, question_text, options, correct_index, topics)
  select ta, (select id from quizzes where slug = 'sa-quiz'), 'Beginner', 'Bad topic tags?', '["a","b"]', 0, '{"Not OK"}' from ids $$,
  '23514', null, 'topic tags must be lowercase slugs');
select throws_ok($$ insert into questions (tenant_id, quiz_id, level, question_text, options, correct_index, topics)
  select ta, (select id from quizzes where slug = 'sa-quiz'), 'Beginner', 'Too many tags?', '["a","b"]', 0, '{a,b,c,d,e,f}' from ids $$,
  '23514', null, 'at most five topic tags');

-- Quiz settings
select lives_ok($$ update quizzes set sponsor_sources = 'both', modules = '{"leads":true,"badges":true,"sponsors":true}' where slug = 'sa-quiz' $$,
  'owners choose sponsor sources');
select is((select (config ->> 'seconds_per_question')::int from quizzes where slug = 'sa-quiz'), 90, 'new quizzes get a 90 second limit');

-- Sponsors and offers
select lives_ok($$ insert into sponsors (tenant_id, name, website_url) select ta, 'Own Co', 'https://own.example.com' from ids $$,
  'owners add their own sponsor');
select lives_ok($$ insert into sponsor_offers (sponsor_id, title, url, topics, placements)
  select id, 'Own offer', 'https://own.example.com/x', '{rust}', '{result,verify}' from sponsors where name = 'Own Co' $$,
  'owners add offers; tenant comes from the sponsor');
select is((select tenant_id from sponsor_offers where title = 'Own offer'), (select ta from ids), 'offer tenant copied from sponsor');
select throws_ok($$ insert into sponsor_offers (sponsor_id, title, url) values ('dddddddd-0000-4000-8000-000000000001', 'Sneaky', 'https://x.example.com') $$,
  '42501', null, 'workspaces cannot add offers to marketplace sponsors');
select throws_ok($$ insert into sponsor_offers (sponsor_id, title, url)
  select id, 'Plain http', 'http://own.example.com' from sponsors where name = 'Own Co' $$,
  '23514', null, 'offer links must be https');
select is((select count(*)::int from sponsor_offers where title = 'Market course'), 1, 'active marketplace offers are readable');

select pg_temp.as_user('bbbbbbbb-0000-4000-8000-0000000000b1');
select is((select count(*)::int from sponsors where name = 'Own Co'), 0, 'other workspaces cannot see own sponsors');
select is((select count(*)::int from sponsor_offers where title = 'Own offer'), 0, 'other workspaces cannot see own offers');

-- Stats and claims are written only by the API
select throws_ok($$ select sponsor_count('dddddddd-0000-4000-8000-000000000002', (select tb from ids), 'result', false) $$,
  '42501', null, 'members cannot count impressions');
select throws_ok($$ select * from badge_claims $$, '42501', null, 'badge claims are API-only');

select pg_temp.as_owner();
select sponsor_count('dddddddd-0000-4000-8000-000000000002', (select ta from ids), 'result', false);
select sponsor_count('dddddddd-0000-4000-8000-000000000002', (select ta from ids), 'result', true);
select is((select impressions || '/' || clicks from sponsor_offer_stats where offer_id = 'dddddddd-0000-4000-8000-000000000002'), '1/1',
  'impressions and clicks add up per day and placement');

-- Sponsor opt-ins belong to the offer's workspace; only the API writes them.
insert into sponsor_leads (offer_id, tenant_id, shown_tenant_id, email, consent_text)
  select id, tenant_id, tenant_id, 'fan@example.com', 'Share my email with Own Co' from sponsor_offers where title = 'Own offer';
insert into sponsor_leads (offer_id, tenant_id, email, consent_text)
  values ('dddddddd-0000-4000-8000-000000000002', null, 'market@example.com', 'Share my email with Market Co');
select pg_temp.as_user('aaaaaaaa-0000-4000-8000-0000000000a1');
select is((select count(*)::int from sponsor_leads), 1, 'owners see opt-ins for their own offers only, not marketplace ones');
select throws_ok($$ insert into sponsor_leads (offer_id, tenant_id, email, consent_text)
  select id, tenant_id, 'x@example.com', 'x' from sponsor_offers where title = 'Own offer' $$, '42501', null, 'members cannot write opt-ins');
select lives_ok($$ select * from skills_stats((select ta from ids), 7) $$, 'members read Skills analytics');
select is((select count(*)::int from skills_stats((select ta from ids), 7)), 7, 'one row per day');
select pg_temp.as_user('bbbbbbbb-0000-4000-8000-0000000000b1');
select is((select count(*)::int from sponsor_leads), 0, 'other workspaces see no opt-ins');

select * from finish();
rollback;
