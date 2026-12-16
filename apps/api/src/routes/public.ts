import { zValidator } from "@hono/zod-validator";
import { BeaconBody, CertificatePatchBody, DEFAULT_QUIZ_CONFIG, LIMITS, PrivacyConfirmBody, PrivacyRequestBody, ReportBody, type QuizConfig, type VerifyResponse } from "@devproof/shared";
import { Hono } from "hono";
import type { Sql } from "postgres";
import type { AppEnv } from "../env";
import { verifySnapshot } from "../lib/cert";
import { randomToken, sha256 } from "../lib/crypto";
import { sendEmail } from "../lib/email";
import { bearer, gone, notFound, tooMany, unauthorized } from "../lib/http";
import { PLACEHOLDER_NAME } from "../lib/names";
import { allow } from "../lib/ratelimit";
import { badgeSvg } from "../lib/render/badge";
import { validationHook } from "../lib/validate";

export const pub = new Hono<AppEnv>();

const SLUG = /^[a-z0-9][a-z0-9-]{1,62}$/;
const cache = (seconds: number) => `public, max-age=60, s-maxage=${seconds}`;

// GET /v1/quizzes/:tenant/:quiz
pub.get("/quizzes/:tenant/:quiz", async (c) => {
  const { tenant, quiz } = c.req.param();
  if (!SLUG.test(tenant) || !SLUG.test(quiz)) throw notFound("Quiz not found");
  const [q] = await c.var.sql<{
    tenant_name: string; title: string; description: string | null; product_name: string; product_url: string;
    brand_color: string; logo_url: string | null; config: QuizConfig; directory_status: string;
  }[]>`
    select t.name as tenant_name, q.title, q.description, p.name as product_name, p.target_url as product_url,
      p.brand_color, p.logo_url, q.config, q.directory_status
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
  c.header("cache-control", cache(3600));
  return c.json({
    quizzes: quizzes.map((q) => ({ ...q, updated_at: q.updated_at.toISOString() })),
    badges: badges.map((b) => ({ ...b, issued_at: b.issued_at.toISOString() })),
  });
});

type CertRow = {
  verification_code: string; tenant_id: string | null; tenant_name: string; product_name: string; quiz_title: string; track: string;
  display_name: string; name_status: string; score_pct: number; total_questions: number; issued_at: Date; signature: string;
  visibility: "unlisted" | "public" | "private"; status: "valid" | "revoked" | "deleted"; revoked_reason: string | null; manage_token_hash: string;
};

async function loadCert(sql: Sql, code: string): Promise<CertRow | null> {
  if (!/^dp_[a-z2-7]{26}$/.test(code)) return null;
  const [row] = await sql<CertRow[]>`select * from certificates where verification_code = ${code}`;
  return row ?? null;
}

export async function verifyView(c: { env: AppEnv["Bindings"] }, cert: CertRow | null, code: string): Promise<VerifyResponse> {
  const empty: VerifyResponse = {
    state: "unknown", code, display_name: null, tenant_name: null, product_name: null, quiz_title: null, track: null,
    score_pct: null, total_questions: null, issued_at: null, visibility: null, revoked_reason: null, image_url: null,
  };
  if (!cert || cert.status === "deleted") return empty;
  if (cert.visibility === "private" && cert.status === "valid") return { ...empty, state: "private", visibility: "private" };
  const ok = await verifySnapshot(
    { ...cert, issued_at: cert.issued_at.toISOString() },
    cert.signature, c.env.BADGE_SIGNING_SECRET, c.env.BADGE_SIGNING_SECRETS_OLD,
  );
  return {
    state: !ok ? "altered" : cert.status === "revoked" ? "revoked" : "valid",
    code,
    display_name: cert.name_status === "ok" ? cert.display_name : PLACEHOLDER_NAME,
    tenant_name: cert.tenant_name,
    product_name: cert.product_name,
    quiz_title: cert.quiz_title,
    track: cert.track as VerifyResponse["track"],
    score_pct: cert.score_pct,
    total_questions: cert.total_questions,
    issued_at: cert.issued_at.toISOString(),
    visibility: cert.visibility,
    revoked_reason: cert.status === "revoked" ? cert.revoked_reason : null,
    image_url: `${c.env.API_ORIGIN}/v1/verify/${code}/badge.png`,
  };
}

// GET /v1/verify/:code
pub.get("/verify/:code", async (c) => {
  const code = (c.req.param("code") ?? "");
  const cert = await loadCert(c.var.sql, code);
  const view = await verifyView(c, cert, code);
  if (view.state === "altered") console.error(`ALERT signature mismatch for ${code}`);
  if (cert?.tenant_id && view.state !== "unknown") {
    const ref = c.req.header("referer");
    let host: string | null = null;
    try { host = ref ? new URL(ref).host : null; } catch { /* ignore */ }
    await c.var.sql`insert into events (tenant_id, name, props) values (${cert.tenant_id}, 'verify_view', ${c.var.sql.json({ referrer_host: host })})`;
  }
  c.header("cache-control", cache(3600));
  if (view.state !== "valid" || cert?.visibility !== "public") c.header("x-robots-tag", "noindex");
  return c.json(view);
});

// GET /v1/verify/:code/badge.png (or .svg)
pub.get("/verify/:file{dp_[a-z2-7]{26}}/:img{badge\\.(png|svg)}", async (c) => {
  const code = c.req.param("file");
  const cert = await loadCert(c.var.sql, code);
  const view = await verifyView(c, cert, code);
  if (view.state !== "valid" && view.state !== "revoked") throw notFound("No image for this badge");
  const svg = badgeSvg({
    display_name: view.display_name!, quiz_title: view.quiz_title!, product_name: view.product_name!, tenant_name: view.tenant_name!,
    track: view.track!, score_pct: view.score_pct!, total_questions: view.total_questions!, issued_at: view.issued_at!, code, state: view.state,
  });
  c.header("cache-control", cache(86400));
  if (c.req.param("img") === "badge.svg" || !c.var.deps.renderPng) {
    return c.body(svg, 200, { "content-type": "image/svg+xml; charset=utf-8" });
  }
  const png = await c.var.deps.renderPng(svg);
  return c.body(png as Uint8Array<ArrayBuffer>, 200, { "content-type": "image/png" });
});

// POST /v1/verify/:code/report
pub.post("/verify/:code/report", zValidator("json", ReportBody, validationHook), async (c) => {
  if (!(await allow(c.env, `report:${c.var.clientHash}`, 5))) throw tooMany();
  const cert = await loadCert(c.var.sql, (c.req.param("code") ?? ""));
  if (cert) {
    await c.var.sql`insert into audit_log (tenant_id, action, target, detail)
      values (${cert.tenant_id}, 'certificate.report', ${cert.verification_code}, ${c.var.sql.json({ reason: c.req.valid("json").reason })})`;
  }
  return c.body(null, 204);
});

async function requireManage(c: { var: AppEnv["Variables"] }, code: string, token: string | null): Promise<CertRow> {
  const cert = await loadCert(c.var.sql, code);
  if (!cert || cert.status === "deleted" || !token || (await sha256(token)) !== cert.manage_token_hash) throw unauthorized("This manage link is not valid");
  return cert;
}

// PATCH /v1/certificates/:code  (manage token)
pub.patch("/certificates/:code", zValidator("json", CertificatePatchBody, validationHook), async (c) => {
  const code = (c.req.param("code") ?? "");
  await requireManage(c, code, bearer(c));
  const { visibility } = c.req.valid("json");
  await c.var.sql`update certificates set visibility = ${visibility} where verification_code = ${code}`;
  return c.json(await verifyView(c, await loadCert(c.var.sql, code), code));
});

// DELETE /v1/certificates/:code  (manage token): blanks the name, keeps an anonymous snapshot.
pub.delete("/certificates/:code", async (c) => {
  const code = (c.req.param("code") ?? "");
  await requireManage(c, code, bearer(c));
  await c.var.sql`update certificates set status = 'deleted', display_name = 'Deleted', visibility = 'private' where verification_code = ${code}`;
  return c.body(null, 204);
});

// POST /v1/privacy/requests: always 202 so it cannot be used to test whether an email is known.
pub.post("/privacy/requests", zValidator("json", PrivacyRequestBody, validationHook), async (c) => {
  if (!(await allow(c.env, `privacy:${c.var.clientHash}`, LIMITS.privacyRequestsPerClientPerHour, 3_600_000))) throw tooMany();
  const { email, kind } = c.req.valid("json");
  const addr = email.toLowerCase();
  const sql = c.var.sql;
  const [known] = await sql`select 1 from leads where email = ${addr} and deleted_at is null limit 1`;
  if (known) {
    const token = randomToken("dpr");
    await sql`insert into privacy_requests (email, kind, token_hash) values (${addr}, ${kind}, ${await sha256(token)})`;
    const link = `${c.env.WEB_ORIGIN}/privacy/confirm#token=${token}`;
    await sendEmail(c.env, c.var.deps, {
      to: addr,
      subject: kind === "delete" ? "Confirm deleting your DevProof data" : "Confirm exporting your DevProof data",
      text: `Someone asked to ${kind} the data DevProof holds for ${addr}. If that was you, open this link within 24 hours:\n\n${link}\n\nIf it was not you, ignore this email.`,
    });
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
    await sql`insert into audit_log (action, target) values ('privacy.delete', ${req.id})`;
    return c.json({ kind: "delete", done: true });
  }
  const data = await sql`
    select t.name as tenant, l.email, l.name, l.consent_text_version, l.consent_at, l.created_at
    from leads l join tenants t on t.id = l.tenant_id where l.email = ${req.email} and l.deleted_at is null`;
  await sql`insert into audit_log (action, target) values ('privacy.export', ${req.id})`;
  return c.json({ kind: "export", done: true, data: { email: req.email, leads: data } });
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
  if (b.quiz) {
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
