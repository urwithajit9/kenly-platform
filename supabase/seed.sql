-- Local and staging seed: one demo tenant with a published, listed quiz whose pools meet
-- the 3x rule (15 Beginner, 24 Expert, 30 Master = 69 questions). Fixed ids keep tests stable.
insert into public.tenants (id, name, slug) values
  ('00000000-0000-4000-8000-000000000001', 'Acme Tools', 'acme');

insert into public.products (id, tenant_id, name, target_url, domain, domain_verified_at, allowed_origins) values
  ('00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000001', 'Acme Env',
   'https://acme.example.com/docs', 'acme.example.com', now(),
   array['http://localhost:5173','http://localhost:8080','http://localhost:3000']);

insert into public.quizzes (id, tenant_id, product_id, title, description, slug) values
  ('00000000-0000-4000-8000-000000000021', '00000000-0000-4000-8000-000000000001',
   '00000000-0000-4000-8000-000000000011', 'Env Mastery', 'How well do you know environment files?', 'env-mastery');

insert into public.questions (tenant_id, quiz_id, external_id, level, question_text, options, correct_index, explanation, product_hook, topics)
select '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000021',
  lower(l.level) || '-' || n, l.level,
  format('Demo %s question %s: which option is the correct one?', l.level, n),
  jsonb_build_array('Option A', 'Option B', 'Option C', 'Option D'),
  n % 4,
  format('Option %s is correct for demo question %s.', chr(65 + n % 4), n),
  case when n % 2 = 0 then 'Acme Env checks this for you automatically.' end,
  (array['{env}', '{secrets}', '{env,ci}'])[1 + n % 3]::text[]
from (values ('Beginner', 15), ('Expert', 24), ('Master', 30)) as l(level, cnt),
  lateral generate_series(1, l.cnt) as n;

update public.quizzes set status = 'published', published_at = now(), directory_status = 'listed'
  where id = '00000000-0000-4000-8000-000000000021';
