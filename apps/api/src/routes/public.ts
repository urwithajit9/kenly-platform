import { zValidator } from "@hono/zod-validator";
import { BeaconBody, DEFAULT_QUIZ_CONFIG, LIMITS, PrivacyConfirmBody, PrivacyRequestBody, type QuizConfig, type QuizModules } from "@kenly/shared";
import { Hono } from "hono";
import type { Sql } from "postgres";
import type { AppEnv } from "../env";
import { randomToken, sha256 } from "../core/crypto";
import { sendEmail } from "../core/email";
import { privacyConfirmEmail } from "../core/email-templates";
import { edgeCache as cache, gone, notFound, tooMany } from "../core/http";
import { allow } from "../core/ratelimit";
import { validationHook } from "../core/validate";
import { holderHash, loadCert } from "../modules/skills";
import { resolveHost } from "../core/hosts";

export const pub = new Hono<AppEnv>();

const SLUG = /^[a-z0-9][a-z0-9-]{1,62}$/;

// GET /v1/hosts/:host?quiz=tenant/quiz&return=URL
// For Kenly's hosted quiz page: is this a valid host link? Answers the host's name, the domain shown
// on the badge and the checked "Back to …" address; 404 when the host, quiz or return address is not accepted.
pub.get("/hosts/:host", async (c) => {
  const host = c.req.param("host");
  const [t, qz] = (c.req.query("quiz") ?? "").split("/");
  if (!SLUG.test(host) || !t || !qz || !SLUG.test(t) || !SLUG.test(qz)) throw notFound("Host not found");
  const [q] = await c.var.sql<{ id: string }[]>`
    select q.id from quizzes q join tenants tt on tt.id = q.tenant_id
    where tt.slug = ${t} and q.slug = ${qz} and q.status = 'published'`;
  const h = q && (await resolveHost(c.var.sql, { slug: host, quizId: q.id, pageOrigin: null, webOrigin: c.env.WEB_ORIGIN, returnUrl: c.req.query("return") ?? null }));
  if (!h) throw notFound("Host not found");
  c.header("cache-control", cache(300));
  return c.json({ name: h.name, domain: h.domain, return_url: h.return_url });
});

// GET /v1/quizzes/:tenant/:quiz
pub.get("/quizzes/:tenant/:quiz", async (c) => {
  const { tenant, quiz } = c.req.param();
  if (!SLUG.test(tenant) || !SLUG.test(quiz)) throw notFound("Quiz not found");
  const [q] = await c.var.sql<{
    tenant_name: string; title: string; description: string | null; product_name: string; product_url: string;
    brand_color: string; logo_url: string | null; config: QuizConfig; directory_status: string; modules: QuizModules;
  }[]>`
    select t.name as tenant_name, q.title, q.description, p.name as product_name, p.target_url as product_url,
      p.brand_color, p.logo_url, q.config, q.directory_status, quiz_effective_modules(q.id) as modules
    from quizzes q join tenants t on t.id = q.tenant_id join products p on p.id = q.product_id
    where t.slug = ${tenant} and q.slug = ${quiz} and q.status = 'published' and t.status = 'active'`;
  if (!q) throw notFound("Quiz not found");
  const cfg = { ...DEFAULT_QUIZ_CONFIG, ...q.config };
  c.header("cache-control", cache(300));
  return c.json({
    tenant, tenant_name: q.tenant_name, quiz, title: q.title, description: q.description,
    product_name: q.product_name, product_url: q.product_url, brand_color: q.brand_color, logo_url: q.logo_url,
    tracks: [
      { track: "Beginner", questions: cfg.beginner },
      { track: "Expert", questions: cfg.expert },
      { track: "Master", questions: cfg.master },
    ],
    pass_mark: cfg.pass_mark,
    turnstile_site_key: c.env.TURNSTILE_SITE_KEY ?? null,
    listed: q.directory_status === "listed",
    modules: q.modules,
    seconds_per_question: cfg.seconds_per_question,
  });
});

// GET /v1/directory?q=
pub.get("/directory", async (c) => {
  const q = (c.req.query("q") ?? "").trim().slice(0, 80);
  const like = `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
  const rows = await c.var.sql`
    select t.slug as tenant, t.name as tenant_name, qz.slug as quiz, qz.title, qz.description, p.name as product_name, p.brand_color,
      jsonb_build_object(
        'Beginner', (select count(*) from questions where quiz_id = qz.id and level = 'Beginner' and status = 'active'),
        'Expert', (select count(*) from questions where quiz_id = qz.id and level = 'Expert' and status = 'active'),
        'Master', (select count(*) from questions where quiz_id = qz.id and level = 'Master' and status = 'active')
      ) as question_counts,
      coalesce((select sum(completes)::int from daily_stats where quiz_id = qz.id and day > current_date - 30), 0) as completions_30d,
      qz.published_at
    from quizzes qz join tenants t on t.id = qz.tenant_id join products p on p.id = qz.product_id
    where qz.status = 'published' and qz.directory_status = 'listed' and t.status = 'active' and p.domain_verified_at is not null
      and (${q} = '' or qz.title ilike ${like} or p.name ilike ${like} or t.name ilike ${like})
    order by completions_30d desc, qz.published_at desc limit 100`;
  c.header("cache-control", cache(900));
  return c.json({ items: rows.map((r) => ({ ...r, published_at: r.published_at ? new Date(r.published_at).toISOString() : null })) });
});

// GET /v1/sitemap: only what may be indexed — listed quizzes and public, valid, reviewed badges.
pub.get("/sitemap", async (c) => {
  const sql = c.var.sql;
  const quizzes = await sql<{ tenant: string; quiz: string; updated_at: Date }[]>`
    select t.slug as tenant, q.slug as quiz, coalesce(q.published_at, q.created_at) as updated_at
    from quizzes q join tenants t on t.id = q.tenant_id join products p on p.id = q.product_id
    where q.status = 'published' and q.directory_status = 'listed' and t.status = 'active' and p.domain_verified_at is not null
    order by updated_at desc limit 5000`;
  const badges = await sql<{ code: string; issued_at: Date }[]>`
    select verification_code as code, issued_at from certificates
    where visibility = 'public' and status = 'valid' and name_status = 'ok'
    order by issued_at desc limit 40000`;
  const walls = await sql<{ tenant: string; updated_at: Date }[]>`
    select t.slug as tenant, max(c.issued_at) as updated_at from certificates c join tenants t on t.id = c.tenant_id
    where c.visibility = 'public' and c.status = 'valid' and c.name_status = 'ok' and t.status = 'active'
    group by t.slug order by updated_at desc limit 5000`;
  c.header("cache-control", cache(3600));
  return c.json({
    quizzes: quizzes.map((q) => ({ ...q, updated_at: q.updated_at.toISOString() })),
    badges: badges.map((b) => ({ ...b, issued_at: b.issued_at.toISOString() })),
    walls: walls.map((w) => ({ ...w, updated_at: w.updated_at.toISOString() })),
  });
});

// POST /v1/privacy/requests: always 202 so it cannot be used to test whether an email is known.
pub.post("/privacy/requests", zValidator("json", PrivacyRequestBody, validationHook), async (c) => {
  if (!(await allow(c.env, `privacy:${c.var.clientHash}`, LIMITS.privacyRequestsPerClientPerHour, 3_600_000))) throw tooMany();
  const { email, kind } = c.req.valid("json");
  const addr = email.toLowerCase();
  const sql = c.var.sql;
  const hh = await holderHash(c.env, addr);
  const [known] = await sql`select 1 from leads where email = ${addr} and deleted_at is null
    union all select 1 from certificates where holder_hash = ${hh} and status <> 'deleted'
    union all select 1 from sponsor_leads where email = ${addr} and deleted_at is null limit 1`;
  if (known) {
    const token = randomToken("knr");
    await sql`insert into privacy_requests (email, kind, token_hash) values (${addr}, ${kind}, ${await sha256(token)})`;
    const link = `${c.env.WEB_ORIGIN}/privacy/confirm#token=${token}`;
    await sendEmail(c.env, c.var.deps, { to: addr, ...privacyConfirmEmail({ webOrigin: c.env.WEB_ORIGIN, kind, email: addr, link }) });
  }
  return c.body(null, 202);
});

// POST /v1/privacy/confirm
pub.post("/privacy/confirm", zValidator("json", PrivacyConfirmBody, validationHook), async (c) => {
  const sql = c.var.sql;
  const hash = await sha256(c.req.valid("json").token);
  const [req] = await sql<{ id: string; email: string; kind: "delete" | "export" }[]>`
    update privacy_requests set status = 'done', confirmed_at = now()
    where token_hash = ${hash} and status = 'pending' and expires_at > now()
    returning id, email, kind`;
  if (!req) throw gone("This link has expired or was already used");
  if (req.kind === "delete") {
    await sql`update leads set deleted_at = now() where email = ${req.email} and deleted_at is null`;
    // Badges held with this email: blank the name and hide them, as the manage link's delete does.
    await sql`update certificates set status = 'deleted', display_name = 'Deleted', visibility = 'private'
      where holder_hash = ${await holderHash(c.env, req.email)} and status <> 'deleted'`;
    await sql`delete from badge_claims where email = ${req.email}`;
    await sql`update sponsor_leads set deleted_at = now() where email = ${req.email} and deleted_at is null`;
    await sql`insert into audit_log (action, target) values ('privacy.delete', ${req.id})`;
    return c.json({ kind: "delete", done: true });
  }
  const data = await sql`
    select t.name as tenant, l.email, l.name, l.consent_text_version, l.consent_at, l.created_at
    from leads l join tenants t on t.id = l.tenant_id where l.email = ${req.email} and l.deleted_at is null`;
  const badges = await sql`
    select verification_code as code, quiz_title, track, display_name, score_pct, visibility, status, issued_at
    from certificates where holder_hash = ${await holderHash(c.env, req.email)} and status <> 'deleted'`;
  const sponsorOptIns = await sql`
    select sp.name as sponsor, o.title as offer, l.consent_text, l.created_at from sponsor_leads l
    join sponsor_offers o on o.id = l.offer_id join sponsors sp on sp.id = o.sponsor_id
    where l.email = ${req.email} and l.deleted_at is null`;
  await sql`insert into audit_log (action, target) values ('privacy.export', ${req.id})`;
  return c.json({ kind: "export", done: true, data: { email: req.email, leads: data, badges, sponsor_opt_ins: sponsorOptIns } });
});

// POST /v1/beacons: client-side events the API cannot see (views, clicks, shares).
// Accepts text/plain bodies because navigator.sendBeacon cannot send JSON without a preflight.
pub.post("/beacons", async (c) => {
  if (!(await allow(c.env, `beacon:${c.var.clientHash}`, LIMITS.beaconsPerClientPerMinute))) return c.body(null, 204);
  let raw: unknown;
  try {
    raw = JSON.parse((await c.req.text()).slice(0, 4096));
  } catch {
    return c.body(null, 204);
  }
  const parsed = BeaconBody.safeParse(raw);
  if (!parsed.success) return c.body(null, 204);
  const b = parsed.data;
  const sql = c.var.sql;
  let tenantId: string | null = null;
  let quizId: string | null = null;
  if (b.name === "host_click") {
    // The host's own analytics: recorded under the host workspace, from the session it ran.
    if (!b.session_id) return c.body(null, 204);
    const [s] = await sql<{ host_tenant_id: string | null; quiz_id: string }[]>`
      select host_tenant_id, quiz_id from sessions where id = ${b.session_id}`;
    if (s?.host_tenant_id) (tenantId = s.host_tenant_id), (quizId = s.quiz_id);
  } else if (b.quiz) {
    const [t, qz] = b.quiz.split("/");
    const [row] = await sql<{ tenant_id: string; id: string }[]>`
      select q.tenant_id, q.id from quizzes q join tenants t on t.id = q.tenant_id
      where t.slug = ${t!} and q.slug = ${qz!} and q.status = 'published'`;
    if (row) (tenantId = row.tenant_id), (quizId = row.id);
  } else if (b.code) {
    const cert = await loadCert(sql, b.code);
    tenantId = cert?.tenant_id ?? null;
  }
  if (tenantId) {
    const origin = c.req.header("origin");
    let host: string | null = null;
    try { host = origin ? new URL(origin).host : null; } catch { /* ignore */ }
    await sql`insert into events (tenant_id, quiz_id, session_id, name, props)
      values (${tenantId}, ${quizId}, ${b.session_id ?? null}, ${b.name}, ${sql.json({ ...(b.props ?? {}), origin_host: host })})`;
  }
  return c.body(null, 204);
});
