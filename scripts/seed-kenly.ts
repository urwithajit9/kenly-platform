// Bootstrap Kenly's own quizzes from content/kenly-quizzes. Badges and sponsored offers from the
// marketplace are on; Leads is off.
//   KENLY_DATABASE_URL=postgres://... [KENLY_OWNER_EMAIL=you@example.com] [KENLY_SEED_OVERWRITE=1] pnpm seed:kenly
// KENLY_OWNER_EMAIL (an existing Kenly account) makes that person an owner, so the quizzes can be edited in the admin.
//
// ⚠️ The admin is the source of truth for Kenly's quizzes (Kenly's workspace is its own first user).
// By default this script only ADDS: new quizzes, and questions whose id is not there yet. It never
// changes a quiz's title, description or settings, never rewrites a question and never re-activates
// one retired in the admin. KENLY_SEED_OVERWRITE=1 restores the files over the database (a reset).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";
import { DEFAULT_QUIZ_CONFIG, parseUpload, POOL_MULTIPLIER } from "../packages/shared/src/index";

type Manifest = {
  tenant: { name: string; slug: string };
  product: { name: string; target_url: string; domain: string; brand_color: string };
  quizzes: { slug: string; title: string; description: string; file: string; config: Partial<typeof DEFAULT_QUIZ_CONFIG> }[];
};

const dir = join(import.meta.dirname, "../content/kenly-quizzes");

export async function seedKenly(
  sql: postgres.Sql,
  log: (s: string) => void = console.log,
  ownerEmail?: string,
  overwrite = false,
) {
  const m = JSON.parse(readFileSync(join(dir, "quizzes.json"), "utf8")) as Manifest;
  const [t] = await sql<{ id: string }[]>`
    insert into tenants (name, slug, products, max_quizzes) values (${m.tenant.name}, ${m.tenant.slug}, '{skills}', null)
    on conflict (slug) do update set name = excluded.name, max_quizzes = null returning id`;
  const tenantId = t!.id;
  if (ownerEmail) {
    const added = await sql`insert into tenant_members (tenant_id, user_id, role)
      select ${tenantId}, id, 'owner' from auth.users where lower(email) = ${ownerEmail.toLowerCase()}
      on conflict do nothing returning 1`;
    log(added.length ? `${ownerEmail} is an owner of ${m.tenant.slug}` : `${ownerEmail}: no new membership (no such account, or already a member)`);
  }
  let [p] = await sql<{ id: string }[]>`select id from products where tenant_id = ${tenantId} and domain = ${m.product.domain}`;
  if (!p) {
    [p] = await sql<{ id: string }[]>`
      insert into products (tenant_id, name, target_url, domain, brand_color, domain_verified_at, allowed_origins)
      values (${tenantId}, ${m.product.name}, ${m.product.target_url}, ${m.product.domain}, ${m.product.brand_color}, now(), '{}')
      returning id`;
  }
  for (const q of m.quizzes) {
    const config = { ...DEFAULT_QUIZ_CONFIG, ...q.config };
    const { questions, errors } = parseUpload(readFileSync(join(dir, q.file), "utf8"), "markdown");
    if (errors.length) throw new Error(`${q.file}: ${errors.map((e) => `row ${e.row}: ${e.message}`).join("; ")}`);
    for (const [level, n] of [["Beginner", config.beginner], ["Expert", config.expert], ["Master", config.master]] as const) {
      const have = questions.filter((x) => x.level === level).length;
      if (have < n * POOL_MULTIPLIER) throw new Error(`${q.file}: ${level} has ${have}, needs ${n * POOL_MULTIPLIER}`);
    }
    const [quiz] = overwrite
      ? await sql<{ id: string; created: boolean }[]>`
          insert into quizzes (tenant_id, product_id, title, description, slug, config, modules, sponsor_sources)
          values (${tenantId}, ${p!.id}, ${q.title}, ${q.description}, ${q.slug}, ${sql.json(config)},
            '{"leads": false, "badges": true, "sponsors": true}', 'marketplace')
          on conflict (tenant_id, slug) do update set title = excluded.title, description = excluded.description, config = excluded.config
          returning id, (xmax = 0) as created`
      : await sql<{ id: string; created: boolean }[]>`
          with ins as (
            insert into quizzes (tenant_id, product_id, title, description, slug, config, modules, sponsor_sources)
            values (${tenantId}, ${p!.id}, ${q.title}, ${q.description}, ${q.slug}, ${sql.json(config)},
              '{"leads": false, "badges": true, "sponsors": true}', 'marketplace')
            on conflict (tenant_id, slug) do nothing
            returning id, true as created)
          select id, created from ins
          union all
          select id, false from quizzes where tenant_id = ${tenantId} and slug = ${q.slug} and not exists (select 1 from ins)`;
    let added = 0;
    for (const x of questions) {
      const r = overwrite
        ? await sql`
            insert into questions (tenant_id, quiz_id, external_id, level, question_text, options, correct_index, explanation, product_hook, topics)
            values (${tenantId}, ${quiz!.id}, ${x.external_id}, ${x.level}, ${x.question_text}, ${sql.json(x.options)},
              ${x.correct_index}, ${x.explanation}, ${x.product_hook}, ${x.topics})
            on conflict (quiz_id, external_id) do update set level = excluded.level, question_text = excluded.question_text,
              options = excluded.options, correct_index = excluded.correct_index, explanation = excluded.explanation,
              topics = excluded.topics, status = 'active'
            returning 1`
        : await sql`
            insert into questions (tenant_id, quiz_id, external_id, level, question_text, options, correct_index, explanation, product_hook, topics)
            values (${tenantId}, ${quiz!.id}, ${x.external_id}, ${x.level}, ${x.question_text}, ${sql.json(x.options)},
              ${x.correct_index}, ${x.explanation}, ${x.product_hook}, ${x.topics})
            on conflict do nothing
            returning 1`;
      added += r.length;
    }
    // Publish what this script created; a quiz the admin has unpublished stays unpublished.
    if (quiz!.created || overwrite) {
      await sql`update quizzes set status = 'published', published_at = coalesce(published_at, now()), directory_status = 'listed'
        where id = ${quiz!.id}`;
    }
    log(
      overwrite
        ? `${m.tenant.slug}/${q.slug}: ${questions.length} questions restored from the file, published and listed`
        : `${m.tenant.slug}/${q.slug}: ${quiz!.created ? "created, published and listed; " : ""}${added} new question(s) added, existing ones left as they are`,
    );
  }
  return tenantId;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const url = process.env.KENLY_DATABASE_URL;
  if (!url) {
    console.error("Set KENLY_DATABASE_URL to a privileged database URL (never shipped anywhere).");
    process.exit(2);
  }
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  seedKenly(sql, console.log, process.env.KENLY_OWNER_EMAIL, process.env.KENLY_SEED_OVERWRITE === "1").then(() => sql.end(), async (e) => (console.error((e as Error).message), await sql.end(), process.exit(1)));
}
