// Kenly Skills: badges (claim, verify, image, report, manage). Sponsored recommendations and the
// badge wall land here next (plan document 5). Signing itself is core (core/cert.ts).
import { zValidator } from "@hono/zod-validator";
import { CertificateClaimBody, CertificatePatchBody, ReportBody, type VerifyResponse } from "@kenly/shared";
import { Hono } from "hono";
import type { Sql } from "postgres";
import type { AppEnv } from "../../env";
import { newCode, signSnapshot, verifySnapshot } from "../../core/cert";
import { randomToken, sha256 } from "../../core/crypto";
import { bad, bearer, conflict, edgeCache as cache, forbidden, notFound, tooMany, unauthorized } from "../../core/http";
import type { ProductModule } from "../../core/modules";
import { allow } from "../../core/ratelimit";
import { event, loadSession, requireModule } from "../../core/session";
import { validationHook } from "../../core/validate";
import { enqueue } from "../../core/webhooks";
import { checkDisplayName, PLACEHOLDER_NAME } from "./names";
import { badgeSvg } from "./render/badge";

export const skillsModule: ProductModule = {
  name: "skills",
  enabled: (s) => s.modules.badges,
  async result({ sql, session: s, passed, flagged }) {
    const [row] = await sql<{ has_cert: boolean }[]>`select exists (select 1 from certificates where session_id = ${s.id}) as has_cert`;
    return { can_claim_badge: passed && !flagged && !row!.has_cert };
  },
};

/** Mounted under /v1/sessions. */
export const skillSessionRoutes = new Hono<AppEnv>();

// POST /v1/sessions/:id/certificate: claim a badge for a passing, unflagged attempt.
skillSessionRoutes.post("/:id/certificate", zValidator("json", CertificateClaimBody, validationHook), async (c) => {
  const sql = c.var.sql;
  const env = c.env;
  const s = await loadSession(sql, (c.req.param("id") ?? ""), bearer(c));
  requireModule(s, "badges");
  if (s.status === "flagged") throw forbidden("This attempt cannot earn a badge", "flagged");
  if (s.status !== "completed" || (s.score_pct ?? 0) < s.config.pass_mark) throw forbidden("A passing score is needed for a badge", "not_passed");
  const check = checkDisplayName(c.req.valid("json").display_name);
  if (!check.ok) throw bad(check.reason, "invalid_name");

  const [info] = await sql<{ tenant_name: string; product_name: string; quiz_title: string; pool_size: number; correct: number }[]>`
    select t.name as tenant_name, p.name as product_name, q.title as quiz_title,
      (select count(*)::int from questions where quiz_id = q.id and level = ${s.track} and status = 'active') as pool_size,
      (select count(*) filter (where is_correct)::int from session_answers where session_id = ${s.id}) as correct
    from quizzes q join tenants t on t.id = q.tenant_id join products p on p.id = q.product_id where q.id = ${s.quiz_id}`;
  const code = newCode();
  const issuedAt = new Date();
  issuedAt.setMilliseconds(0);
  const snapshot = {
    verification_code: code,
    tenant_name: info!.tenant_name,
    product_name: info!.product_name,
    quiz_title: info!.quiz_title,
    track: s.track,
    display_name: check.name,
    score_pct: s.score_pct!,
    total_questions: s.total_questions,
    issued_at: issuedAt.toISOString(),
  };
  const manageToken = randomToken("knm");
  const inserted = await sql`
    insert into certificates (verification_code, tenant_id, quiz_id, session_id, tenant_name, product_name, quiz_title, track,
      display_name, name_status, score_pct, correct_count, total_questions, pool_size, signature, manage_token_hash, issued_at)
    values (${code}, ${s.tenant_id}, ${s.quiz_id}, ${s.id}, ${snapshot.tenant_name}, ${snapshot.product_name}, ${snapshot.quiz_title},
      ${s.track}, ${check.name}, ${check.needsReview ? "pending_review" : "ok"}, ${snapshot.score_pct}, ${info!.correct},
      ${s.total_questions}, ${info!.pool_size}, ${await signSnapshot(snapshot, env.BADGE_SIGNING_SECRET)},
      ${await sha256(manageToken)}, ${issuedAt})
    on conflict (session_id) do nothing returning 1`;
  if (!inserted.length) throw conflict("A badge was already claimed for this attempt", "already_claimed");
  await event(sql, s.tenant_id, s.quiz_id, s.id, "cert_issued", { track: s.track, score_pct: s.score_pct });
  await enqueue(sql, s.tenant_id, "certificate.issued", { code, track: s.track, score_pct: s.score_pct, verify_url: `${env.WEB_ORIGIN}/verify/${code}` });
  return c.json(
    {
      code,
      verify_url: `${env.WEB_ORIGIN}/verify/${code}`,
      manage_url: `${env.WEB_ORIGIN}/badge/manage#code=${code}&token=${manageToken}`,
      name_status: check.needsReview ? "pending_review" : "ok",
    },
    201,
  );
});

/** Mounted under /v1: verify, badge image, report, manage. */
export const badgeRoutes = new Hono<AppEnv>();

type CertRow = {
  verification_code: string; tenant_id: string | null; tenant_name: string; product_name: string; quiz_title: string; track: string;
  display_name: string; name_status: string; score_pct: number; total_questions: number; issued_at: Date; signature: string;
  visibility: "unlisted" | "public" | "private"; status: "valid" | "revoked" | "deleted"; revoked_reason: string | null; manage_token_hash: string;
};

export async function loadCert(sql: Sql, code: string): Promise<CertRow | null> {
  if (!/^kn_[a-z2-7]{26}$/.test(code)) return null;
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
badgeRoutes.get("/verify/:code", async (c) => {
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
badgeRoutes.get("/verify/:file{kn_[a-z2-7]{26}}/:img{badge\\.(png|svg)}", async (c) => {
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
badgeRoutes.post("/verify/:code/report", zValidator("json", ReportBody, validationHook), async (c) => {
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
badgeRoutes.patch("/certificates/:code", zValidator("json", CertificatePatchBody, validationHook), async (c) => {
  const code = (c.req.param("code") ?? "");
  await requireManage(c, code, bearer(c));
  const { visibility } = c.req.valid("json");
  await c.var.sql`update certificates set visibility = ${visibility} where verification_code = ${code}`;
  return c.json(await verifyView(c, await loadCert(c.var.sql, code), code));
});

// DELETE /v1/certificates/:code  (manage token): blanks the name, keeps an anonymous snapshot.
badgeRoutes.delete("/certificates/:code", async (c) => {
  const code = (c.req.param("code") ?? "");
  await requireManage(c, code, bearer(c));
  await c.var.sql`update certificates set status = 'deleted', display_name = 'Deleted', visibility = 'private' where verification_code = ${code}`;
  return c.body(null, 204);
});
