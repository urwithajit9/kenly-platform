// Kenly Skills: badges (claim with an emailed code, verify, image, report, manage) and the badge
// wall. Sponsored offers live in modules/sponsors. Signing itself is core (core/cert.ts).
import { zValidator } from "@hono/zod-validator";
import { BadgeCodeBody, CertificateClaimBody, CertificatePatchBody, LIMITS, ReportBody, type VerifyResponse, type WallBadge } from "@kenly/shared";
import { Hono } from "hono";
import type { Sql } from "postgres";
import type { AppEnv } from "../../env";
import { newCode, signSnapshot, verifySnapshot } from "../../core/cert";
import { requireApiKey } from "../../core/auth";
import { hmac, randomInt, randomToken, safeEqual, sha256 } from "../../core/crypto";
import { sendEmail } from "../../core/email";
import { badgeCodeEmail, badgeReadyEmail } from "../../core/email-templates";
import { bad, bearer, conflict, edgeCache as cache, forbidden, notFound, tooMany, unauthorized } from "../../core/http";
import type { ProductModule } from "../../core/modules";
import { allow } from "../../core/ratelimit";
import { event, loadSession, requireModule, type SessionRow } from "../../core/session";
import { countImpressions, matchOffers, sessionTopics, toRecommendation } from "../sponsors";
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

/** HMAC of a normalised email: recognises a holder without storing a readable address on the badge. */
export async function holderHash(env: AppEnv["Bindings"], email: string) {
  return (await hmac(`holder:${env.BADGE_SIGNING_SECRET}`, email.trim().toLowerCase())).slice(0, 40);
}

function sixDigits(): string {
  return String(randomInt(1_000_000)).padStart(6, "0");
}

function maskEmail(email: string): string {
  const [user = "", domain = ""] = email.split("@");
  return `${user.slice(0, 1)}${"*".repeat(Math.max(1, Math.min(user.length - 1, 6)))}@${domain}`;
}

async function eligible(sql: Sql, s: SessionRow) {
  requireModule(s, "badges");
  if (s.status === "flagged") throw forbidden("This attempt cannot earn a badge", "flagged");
  if (s.status !== "completed" || (s.score_pct ?? 0) < s.config.pass_mark) throw forbidden("A passing score is needed for a badge", "not_passed");
  const [row] = await sql`select 1 from certificates where session_id = ${s.id}`;
  if (row) throw conflict("A badge was already claimed for this attempt", "already_claimed");
}

async function alreadyHeld(sql: Sql, s: SessionRow, hash: string) {
  const [held] = await sql`select 1 from certificates where quiz_id = ${s.quiz_id} and track = ${s.track}
    and holder_hash = ${hash} and status = 'valid'`;
  if (held) throw conflict("This email already holds this badge; use the manage link from the first email", "already_held");
}

// POST /v1/sessions/:id/certificate/code: step 1, email a one-time code.
skillSessionRoutes.post("/:id/certificate/code", zValidator("json", BadgeCodeBody, validationHook), async (c) => {
  const sql = c.var.sql;
  const s = await loadSession(sql, (c.req.param("id") ?? ""), bearer(c));
  await eligible(sql, s);
  const body = c.req.valid("json");
  const check = checkDisplayName(body.display_name);
  if (!check.ok) throw bad(check.reason, "invalid_name");
  const email = body.email.trim().toLowerCase();
  const hash = await holderHash(c.env, email);
  await alreadyHeld(sql, s, hash);
  const code = sixDigits();
  const expires = new Date(Date.now() + LIMITS.badgeCodeMinutes * 60_000);
  const [row] = await sql<{ sends: number }[]>`
    insert into badge_claims (session_id, tenant_id, display_name, email, holder_hash, code_hash, expires_at)
    values (${s.id}, ${s.tenant_id}, ${body.display_name}, ${email}, ${hash}, ${await sha256(`${s.id}:${code}`)}, ${expires})
    on conflict (session_id) do update set display_name = excluded.display_name, email = excluded.email,
      holder_hash = excluded.holder_hash, code_hash = excluded.code_hash, expires_at = excluded.expires_at,
      attempts = 0, sends = badge_claims.sends + 1
    returning sends`;
  if (row!.sends > LIMITS.badgeCodeSends) throw tooMany("Too many codes for this attempt", "too_many_codes");
  const [q] = await sql<{ title: string }[]>`select title from quizzes where id = ${s.quiz_id}`;
  await sendEmail(c.env, c.var.deps, {
    to: email,
    ...badgeCodeEmail({ webOrigin: c.env.WEB_ORIGIN, code, track: s.track, quizTitle: q!.title, minutes: LIMITS.badgeCodeMinutes }),
  });
  await event(sql, s.tenant_id, s.quiz_id, s.id, "badge_code_sent", { track: s.track });
  return c.json({ expires_at: expires.toISOString(), email_hint: maskEmail(email) }, 202);
});

// POST /v1/sessions/:id/certificate: step 2, the emailed code issues the badge.
skillSessionRoutes.post("/:id/certificate", zValidator("json", CertificateClaimBody, validationHook), async (c) => {
  const sql = c.var.sql;
  const env = c.env;
  const s = await loadSession(sql, (c.req.param("id") ?? ""), bearer(c));
  await eligible(sql, s);
  const [claim] = await sql<{ display_name: string; email: string; holder_hash: string; code_hash: string; attempts: number; expires_at: Date }[]>`
    update badge_claims set attempts = attempts + 1 where session_id = ${s.id}
    returning display_name, email, holder_hash, code_hash, attempts, expires_at`;
  if (!claim) throw bad("Ask for a code first", "no_code");
  if (claim.attempts > LIMITS.badgeCodeAttempts) throw tooMany("Too many wrong codes; ask for a new one", "too_many_attempts");
  if (claim.expires_at.getTime() < Date.now()) throw bad("This code has expired; ask for a new one", "code_expired");
  if (!safeEqual(await sha256(`${s.id}:${c.req.valid("json").code}`), claim.code_hash)) throw bad("That code is not right", "wrong_code");
  await alreadyHeld(sql, s, claim.holder_hash);
  const check = checkDisplayName(claim.display_name);
  if (!check.ok) throw bad(check.reason, "invalid_name");

  const [info] = await sql<{ tenant_name: string; product_name: string; quiz_title: string; pool_size: number; correct: number; host_domain: string | null }[]>`
    select t.name as tenant_name, p.name as product_name, q.title as quiz_title,
      (select host_domain from sessions where id = ${s.id}) as host_domain,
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
    host_domain: info!.host_domain,
  };
  // A sponsored offer for the badge image is chosen once, so the image stays stable.
  const topics = await sessionTopics(sql, s.id);
  const [imageOffer] = await matchOffers(sql, {
    tenantId: s.tenant_id, quizId: s.quiz_id, placement: "badge_image", track: s.track, topics: topics.all, missedTopics: topics.missed,
  });
  const manageToken = randomToken("knm");
  let inserted;
  try {
    inserted = await sql`
      insert into certificates (verification_code, tenant_id, quiz_id, session_id, tenant_name, product_name, quiz_title, track,
        display_name, name_status, score_pct, correct_count, total_questions, pool_size, signature, manage_token_hash, issued_at,
        holder_hash, email_verified_at, sponsor_offer_id, host_domain)
      values (${code}, ${s.tenant_id}, ${s.quiz_id}, ${s.id}, ${snapshot.tenant_name}, ${snapshot.product_name}, ${snapshot.quiz_title},
        ${s.track}, ${check.name}, ${check.needsReview ? "pending_review" : "ok"}, ${snapshot.score_pct}, ${info!.correct},
        ${s.total_questions}, ${info!.pool_size}, ${await signSnapshot(snapshot, env.BADGE_SIGNING_SECRET)},
        ${await sha256(manageToken)}, ${issuedAt}, ${claim.holder_hash}, now(), ${imageOffer?.id ?? null}, ${snapshot.host_domain})
      on conflict (session_id) do nothing returning 1`;
  } catch (e) {
    if ((e as { code?: string }).code === "23505") throw conflict("This email already holds this badge", "already_held");
    throw e;
  }
  if (!inserted.length) throw conflict("A badge was already claimed for this attempt", "already_claimed");
  await sql`delete from badge_claims where session_id = ${s.id}`;
  const verifyUrl = `${env.WEB_ORIGIN}/verify/${code}`;
  const manageUrl = `${env.WEB_ORIGIN}/badge/manage#code=${code}&token=${manageToken}`;
  await sendEmail(env, c.var.deps, {
    to: claim.email,
    ...badgeReadyEmail({
      webOrigin: env.WEB_ORIGIN, track: s.track, quizTitle: info!.quiz_title, verifyUrl, manageUrl,
      imageUrl: `${env.API_ORIGIN}/v1/verify/${code}/badge.png`,
    }),
  });
  await event(sql, s.tenant_id, s.quiz_id, s.id, "cert_issued", { track: s.track, score_pct: s.score_pct });
  await enqueue(sql, s.tenant_id, "certificate.issued", { code, track: s.track, score_pct: s.score_pct, verify_url: verifyUrl });
  // Render the PNG now, after the response, so the email image and share previews load at once.
  const { renderPng, pngCache } = c.var.deps;
  if (renderPng && pngCache) {
    const svg = await badgeSvgFor(c, code).catch(() => null);
    if (svg) {
      const key = await pngKey(code, svg);
      await later(c, renderPng(svg).then((png) => pngCache.put(key, png)).catch((e) => console.error("badge png prerender", code, (e as Error).message)));
    }
  }
  return c.json({ code, verify_url: verifyUrl, manage_url: manageUrl, name_status: check.needsReview ? "pending_review" : "ok" }, 201);
});

/** Mounted under /v1: verify, badge image, report, manage. */
export const badgeRoutes = new Hono<AppEnv>();

type CertRow = {
  verification_code: string; tenant_id: string | null; tenant_name: string; product_name: string; quiz_title: string; track: string;
  display_name: string; name_status: string; score_pct: number; total_questions: number; issued_at: Date; signature: string;
  visibility: "unlisted" | "public" | "private"; status: "valid" | "revoked" | "deleted"; revoked_reason: string | null; manage_token_hash: string;
  quiz_id: string | null; email_verified_at: Date | null; sponsor_offer_id: string | null; host_domain: string | null;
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
    email_verified: false, tenant_slug: null, sponsored: null, host_domain: null,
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
    email_verified: cert.email_verified_at !== null,
    tenant_slug: null,
    sponsored: null,
    host_domain: cert.host_domain,
  };
}

// GET /v1/verify/:code
badgeRoutes.get("/verify/:code", async (c) => {
  const code = (c.req.param("code") ?? "");
  const cert = await loadCert(c.var.sql, code);
  const view = await verifyView(c, cert, code);
  if (view.state === "altered") console.error(`ALERT signature mismatch for ${code}`);
  if (cert?.tenant_id && view.state !== "unknown" && view.state !== "private") {
    const [t] = await c.var.sql<{ slug: string }[]>`select slug from tenants where id = ${cert.tenant_id} and status = 'active'`;
    view.tenant_slug = t?.slug ?? null;
  }
  // A sponsored offer, below the record, only on valid badges and only if the quiz allows it there.
  if (view.state === "valid" && cert?.tenant_id && cert.quiz_id) {
    // Match on the topics of the track the badge is for (the attempt's answers may have been pruned).
    const [t] = await c.var.sql<{ topics: string[] }[]>`
      select coalesce(array_agg(distinct x), '{}') as topics from questions, unnest(topics) x
      where quiz_id = ${cert.quiz_id} and level = ${cert.track} and status = 'active'`;
    const [offer] = await matchOffers(c.var.sql, {
      tenantId: cert.tenant_id, quizId: cert.quiz_id, placement: "verify", track: cert.track as never, topics: t?.topics ?? [],
    });
    if (offer) {
      view.sponsored = await toRecommendation(c.env, offer, cert.tenant_id, "verify");
      await countImpressions(c.var.sql, cert.tenant_id, cert.quiz_id, null, "verify", [offer]);
    }
  }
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

/** The badge drawing for a valid or revoked badge, or null. Shared by the image route and claim pre-rendering. */
async function badgeSvgFor(c: { env: AppEnv["Bindings"]; var: { sql: Sql } }, code: string): Promise<string | null> {
  const cert = await loadCert(c.var.sql, code);
  const view = await verifyView(c, cert, code);
  if (view.state !== "valid" && view.state !== "revoked") return null;
  // The offer chosen at issue is drawn outside the card, and only while it and the quiz allow it.
  let sponsor: { title: string; sponsor_name: string } | null = null;
  if (view.state === "valid" && cert?.sponsor_offer_id && cert.quiz_id) {
    const [o] = await c.var.sql<{ title: string; sponsor_name: string }[]>`
      select o.title, s.name as sponsor_name from sponsor_offers o join sponsors s on s.id = o.sponsor_id join quizzes q on q.id = ${cert.quiz_id}
      where o.id = ${cert.sponsor_offer_id} and o.status = 'active' and s.status = 'active' and 'badge_image' = any(o.placements)
        and (quiz_effective_modules(q.id) ->> 'sponsors')::boolean`;
    sponsor = o ?? null;
  }
  return badgeSvg({
    sponsor, email_verified: view.email_verified,
    display_name: view.display_name!, quiz_title: view.quiz_title!, product_name: view.product_name!, tenant_name: view.tenant_name!,
    track: view.track!, score_pct: view.score_pct!, total_questions: view.total_questions!, issued_at: view.issued_at!, code, state: view.state,
    host_domain: view.host_domain,
  });
}

/** R2 key of a rendered badge: it changes whenever the drawing does (revoked, sponsor ended). */
const pngKey = async (code: string, svg: string) => `badge/${code}/${(await sha256(svg)).slice(0, 32)}.png`;

/** Runs work after the response when the runtime allows it (Workers); otherwise waits for it (Node, tests). */
async function later(c: { executionCtx: { waitUntil(p: Promise<unknown>): void } }, job: Promise<unknown>) {
  try {
    c.executionCtx.waitUntil(job);
  } catch {
    await job;
  }
}

// GET /v1/verify/:code/badge.png (or .svg)
badgeRoutes.get("/verify/:file{kn_[a-z2-7]{26}}/:img{badge\\.(png|svg)}", async (c) => {
  const code = c.req.param("file");
  const svg = await badgeSvgFor(c, code);
  if (!svg) throw notFound("No image for this badge");
  c.header("cache-control", cache(86400));
  const { renderPng, pngCache } = c.var.deps;
  const asSvg = () => c.body(svg, 200, { "content-type": "image/svg+xml; charset=utf-8" });
  if (c.req.param("img") === "badge.svg" || !renderPng) return asSvg();
  // Rendered once per distinct image, then served from the store.
  const key = await pngKey(code, svg);
  let png = pngCache ? await pngCache.get(key).catch(() => null) : null;
  if (!png) {
    try {
      png = await renderPng(svg);
    } catch (e) {
      console.error("badge png", code, (e as Error).message);
      c.header("cache-control", cache(300));
      return asSvg(); // the badge still shows; PNG is retried in five minutes
    }
    if (pngCache) await later(c, pngCache.put(key, png).catch((e) => console.error("badge png store", code, (e as Error).message)));
  }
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

// GET /v1/wall/:tenant?quiz=&cursor=  public badges of a workspace, newest first.
badgeRoutes.get("/wall/:tenant", async (c) => {
  const sql = c.var.sql;
  const tenant = c.req.param("tenant") ?? "";
  if (!/^[a-z0-9][a-z0-9-]{1,62}$/.test(tenant)) throw notFound("Unknown workspace");
  const [t] = await sql<{ id: string; name: string }[]>`select id, name from tenants where slug = ${tenant} and status = 'active'`;
  if (!t) throw notFound("Unknown workspace");
  const quiz = c.req.query("quiz") ?? null;
  const cursor = c.req.query("cursor");
  const before = cursor && !Number.isNaN(Date.parse(cursor)) ? new Date(cursor) : null;
  const rows = await sql<(Omit<WallBadge, "issued_at"> & { issued_at: Date })[]>`
    select c.verification_code as code, c.display_name, q.slug as quiz, c.quiz_title, c.track, c.score_pct, c.issued_at
    from certificates c join quizzes q on q.id = c.quiz_id
    where c.tenant_id = ${t.id} and c.status = 'valid' and c.visibility = 'public' and c.name_status = 'ok'
      and (${quiz}::text is null or q.slug = ${quiz}) and (${before}::timestamptz is null or c.issued_at < ${before})
    order by c.issued_at desc limit ${LIMITS.wallPageSize + 1}`;
  const page = rows.slice(0, LIMITS.wallPageSize);
  c.header("cache-control", cache(300));
  return c.json({
    tenant,
    tenant_name: t.name,
    badges: page.map((r) => ({ ...r, issued_at: r.issued_at.toISOString() })),
    next_cursor: rows.length > LIMITS.wallPageSize ? page[page.length - 1]!.issued_at.toISOString() : null,
  });
});

// GET /v1/badges?since=  export a workspace's badges with an API key (scope badges:read).
badgeRoutes.get("/badges", async (c) => {
  const tenantId = await requireApiKey(c.var.sql, bearer(c), "badges:read");
  const since = c.req.query("since");
  const sinceDate = since && !Number.isNaN(Date.parse(since)) ? new Date(since) : new Date(0);
  const rows = await c.var.sql<{ code: string; display_name: string; quiz: string | null; track: string; score_pct: number;
    visibility: string; status: string; email_verified: boolean; issued_at: Date }[]>`
    select c.verification_code as code, c.display_name, q.slug as quiz, c.track, c.score_pct, c.visibility, c.status,
      c.email_verified_at is not null as email_verified, c.issued_at
    from certificates c left join quizzes q on q.id = c.quiz_id
    where c.tenant_id = ${tenantId} and c.status <> 'deleted' and c.issued_at >= ${sinceDate}
    order by c.issued_at limit 5000`;
  return c.json({
    items: rows.map((r) => ({ ...r, issued_at: r.issued_at.toISOString(), verify_url: `${c.env.WEB_ORIGIN}/verify/${r.code}` })),
  });
});
