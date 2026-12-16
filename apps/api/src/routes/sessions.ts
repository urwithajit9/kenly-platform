import { zValidator } from "@hono/zod-validator";
import {
  AnswerBody,
  CertificateClaimBody,
  DEFAULT_QUIZ_CONFIG,
  LeadBody,
  LIMITS,
  StartSessionBody,
  type CompleteResponse,
  type QuizConfig,
  type Track,
} from "@devproof/shared";
import { Hono } from "hono";
import type { Sql } from "postgres";
import type { AppEnv } from "../env";
import { newCode, signSnapshot } from "../lib/cert";
import { randomToken, sha256 } from "../lib/crypto";
import { ApiError, bad, bearer, conflict, forbidden, gone, notFound, tooMany, unauthorized } from "../lib/http";
import { checkDisplayName } from "../lib/names";
import { allow } from "../lib/ratelimit";
import { draw, optionOrder, pickCta, score, toOriginal, toShown, trackSize, type CtaRule } from "../lib/scoring";
import { verifyTurnstile } from "../lib/turnstile";
import { enqueue } from "../lib/webhooks";
import { validationHook } from "../lib/validate";

export const sessions = new Hono<AppEnv>();

interface SessionRow {
  id: string;
  tenant_id: string;
  quiz_id: string;
  track: Track;
  status: "in_progress" | "completed" | "expired" | "flagged";
  question_ids: string[];
  option_orders: number[][];
  client_hash: string | null;
  expires_at: Date;
  score_pct: number | null;
  total_questions: number;
  flags: string[];
  config: QuizConfig;
}

export function hostOf(origin: string | undefined | null): string | null {
  if (!origin) return null;
  try {
    return new URL(origin).host;
  } catch {
    return null;
  }
}

function normaliseOrigin(o: string): string {
  try {
    return new URL(o).origin;
  } catch {
    return o;
  }
}

async function event(sql: Sql, tenantId: string, quizId: string | null, sessionId: string | null, name: string, props: Record<string, unknown> = {}) {
  await sql`insert into events (tenant_id, quiz_id, session_id, name, props)
    values (${tenantId}, ${quizId}, ${sessionId}, ${name}, ${sql.json(props as never)})`;
}

/** Load the session behind a bearer token. Expired sessions are marked and refused. */
async function loadSession(sql: Sql, id: string, token: string | null): Promise<SessionRow> {
  if (!token || !/^[0-9a-f-]{36}$/i.test(id)) throw unauthorized();
  const hash = await sha256(token);
  const [s] = await sql<SessionRow[]>`
    select s.id, s.tenant_id, s.quiz_id, s.track, s.status, s.question_ids, s.option_orders, s.client_hash,
      s.expires_at, s.score_pct, s.total_questions, s.flags, q.config
    from sessions s join quizzes q on q.id = s.quiz_id
    where s.id = ${id} and s.token_hash = ${hash}`;
  if (!s) throw unauthorized();
  if (s.status === "expired") throw gone();
  if (s.status === "in_progress" && s.expires_at.getTime() < Date.now()) {
    await sql`update sessions set status = 'expired' where id = ${id} and status = 'in_progress'`;
    throw gone();
  }
  s.config = { ...DEFAULT_QUIZ_CONFIG, ...s.config };
  return s;
}

// POST /v1/sessions: start an attempt.
sessions.post("/", zValidator("json", StartSessionBody, validationHook), async (c) => {
  const env = c.env;
  const sql = c.var.sql;
  const body = c.req.valid("json");
  if (env.SESSIONS_ENABLED === "false") throw new ApiError(503, "paused", "New attempts are paused, try again later");
  if (!(await allow(env, `start:${c.var.clientHash}`, LIMITS.sessionStartsPerClientPerMinute))) throw tooMany();

  const ip = c.req.header("cf-connecting-ip") ?? "";
  if (!(await verifyTurnstile(env, c.var.deps.fetch, body.turnstile, ip))) throw forbidden("Bot check failed, reload and try again", "turnstile_failed");

  const [tenantSlug, quizSlug] = body.quiz.split("/") as [string, string];
  const [quiz] = await sql<{ id: string; tenant_id: string; config: QuizConfig; allowed_origins: string[]; session_ceiling: number | null }[]>`
    select q.id, q.tenant_id, q.config, p.allowed_origins, t.session_ceiling
    from quizzes q join tenants t on t.id = q.tenant_id join products p on p.id = q.product_id
    where t.slug = ${tenantSlug} and q.slug = ${quizSlug} and q.status = 'published' and t.status = 'active'`;
  if (!quiz) throw notFound("Quiz not found");
  const config = { ...DEFAULT_QUIZ_CONFIG, ...quiz.config };

  // Embeds must start from an allowed origin; devproof.dev's own hosted pages are exempt.
  const origin = c.req.header("origin");
  if (origin && normaliseOrigin(origin) !== normaliseOrigin(env.WEB_ORIGIN)) {
    const allowed = quiz.allowed_origins.map(normaliseOrigin);
    if (!allowed.includes(normaliseOrigin(origin))) throw forbidden("This site is not allowed to embed this quiz", "origin_not_allowed");
  }

  const ceiling = quiz.session_ceiling ?? LIMITS.defaultMonthlySessionCeiling;
  const [used] = await sql<{ n: number }[]>`select tenant_month_sessions(${quiz.tenant_id}) as n`;
  const n = used?.n ?? 0;
  if (n >= ceiling) throw tooMany("This quiz has reached its monthly limit, try again next month", "ceiling_reached");

  const size = trackSize(config, body.track);
  const pool = await sql<{ id: string; question_text: string; options: string[] }[]>`
    select id, question_text, options from questions
    where quiz_id = ${quiz.id} and level = ${body.track} and status = 'active'`;
  if (pool.length < size) throw conflict("This track does not have enough questions yet", "pool_too_small");

  // Another attempt on the same track inside the cooldown still runs, but cannot earn a badge.
  const priorFlags: string[] = [];
  const [recent] = await sql<{ n: number }[]>`
    select count(*)::int as n from sessions
    where quiz_id = ${quiz.id} and track = ${body.track} and client_hash = ${c.var.clientHash}
      and started_at > now() - make_interval(mins => ${config.cooldown_minutes})`;
  if ((recent?.n ?? 0) > 0) priorFlags.push("cooldown");

  const served = draw(pool, size);
  const orders = served.map((q) => optionOrder(q.options.length));
  const token = randomToken("dps");
  const [row] = await sql<{ id: string; expires_at: Date }[]>`
    insert into sessions (tenant_id, quiz_id, track, token_hash, question_ids, option_orders, client_hash, origin_host, utm, total_questions, flags)
    values (${quiz.tenant_id}, ${quiz.id}, ${body.track}, ${await sha256(token)}, ${served.map((q) => q.id)}::uuid[],
      ${sql.json(orders)}, ${c.var.clientHash}, ${hostOf(origin)}, ${body.utm ? sql.json(body.utm) : null}, ${size}, ${priorFlags})
    returning id, expires_at`;
  await event(sql, quiz.tenant_id, quiz.id, row!.id, "session_start", { track: body.track, total: size, origin_host: hostOf(origin) });

  return c.json(
    {
      session_id: row!.id,
      token,
      expires_at: row!.expires_at.toISOString(),
      total: size,
      questions: served.map((q, position) => ({
        position,
        id: q.id,
        text: q.question_text,
        options: orders[position]!.map((i) => q.options[i]!),
      })),
    },
    201,
  );
});

// POST /v1/sessions/:id/answers: submit one answer; answers are final.
sessions.post("/:id/answers", zValidator("json", AnswerBody, validationHook), async (c) => {
  const sql = c.var.sql;
  const s = await loadSession(sql, (c.req.param("id") ?? ""), bearer(c));
  if (!(await allow(c.env, `answer:${s.id}`, LIMITS.answersPerSessionPerMinute))) throw tooMany();
  if (s.status !== "in_progress") throw conflict("This attempt is already finished", "finished");
  const { position, chosen, ms } = c.req.valid("json");
  const questionId = s.question_ids[position];
  const order = s.option_orders[position];
  if (!questionId || !order) throw bad("No question at that position");
  const original = toOriginal(order, chosen);
  if (original === null) throw bad("No option at that index");

  const [q] = await sql<{ correct_index: number; explanation: string | null }[]>`
    select correct_index, explanation from questions where id = ${questionId}`;
  if (!q) throw conflict("This question was removed, finish the attempt", "question_removed");
  const isCorrect = original === q.correct_index;

  const inserted = await sql`
    insert into session_answers (tenant_id, session_id, question_id, position, chosen_index, is_correct, ms_taken)
    values (${s.tenant_id}, ${s.id}, ${questionId}, ${position}, ${original}, ${isCorrect}, ${ms ?? null})
    on conflict (session_id, position) do nothing returning 1`;
  if (inserted.length === 0) {
    const [prev] = await sql<{ chosen_index: number }[]>`
      select chosen_index from session_answers where session_id = ${s.id} and position = ${position}`;
    if (prev?.chosen_index !== original) throw conflict("This question was already answered", "already_answered");
  } else {
    await event(sql, s.tenant_id, s.quiz_id, s.id, "question_answered", { position, question_id: questionId, correct: isCorrect, ms: ms ?? null });
  }
  return c.json({ correct: isCorrect, correct_option: toShown(order, q.correct_index), explanation: q.explanation });
});

async function buildResult(sql: Sql, s: SessionRow, flags: string[], scorePct: number, correct: number): Promise<CompleteResponse> {
  const rules = await sql<(CtaRule & { body: string | null })[]>`
    select min_score, headline, body, cta_type as type, cta_label as label, cta_value as value
    from cta_rules where quiz_id = ${s.quiz_id}`;
  const cta = pickCta(rules, scorePct);
  const missed = await sql<{ position: number; text: string; explanation: string | null; product_hook: string }[]>`
    select a.position, q.question_text as text, q.explanation, q.product_hook
    from session_answers a join questions q on q.id = a.question_id
    where a.session_id = ${s.id} and not a.is_correct and q.product_hook is not null
    order by a.position limit 3`;
  const [meta] = await sql<{ consent_text: string; tenant_name: string; product_name: string; has_cert: boolean }[]>`
    select t.consent_text, t.name as tenant_name, p.name as product_name,
      exists (select 1 from certificates where session_id = ${s.id}) as has_cert
    from tenants t join quizzes q on q.tenant_id = t.id join products p on p.id = q.product_id
    where q.id = ${s.quiz_id}`;
  const passed = scorePct >= s.config.pass_mark;
  const flagged = flags.length > 0;
  return {
    score_pct: scorePct,
    correct,
    total: s.total_questions,
    passed,
    flagged,
    band: scorePct >= 80 ? "80+" : scorePct >= 60 ? "60-79" : "<60",
    cta: cta ? { headline: cta.headline, body: cta.body, type: cta.type, label: cta.label, value: cta.value } : null,
    missed,
    can_claim_badge: passed && !flagged && !meta!.has_cert,
    consent_text: meta!.consent_text.replaceAll("{tenant}", meta!.tenant_name).replaceAll("{product}", meta!.product_name),
  };
}

// POST /v1/sessions/:id/complete: score once; repeat calls return the same result.
sessions.post("/:id/complete", async (c) => {
  const sql = c.var.sql;
  const s = await loadSession(sql, (c.req.param("id") ?? ""), bearer(c));
  if (s.status === "completed" || s.status === "flagged") {
    const [agg] = await sql<{ correct: number }[]>`
      select count(*) filter (where is_correct)::int as correct from session_answers where session_id = ${s.id}`;
    const correct = agg?.correct ?? 0;
    return c.json(await buildResult(sql, s, s.flags, s.score_pct ?? 0, correct));
  }
  const answers = await sql<{ is_correct: boolean; ms_taken: number | null }[]>`
    select is_correct, ms_taken from session_answers where session_id = ${s.id} order by position`;
  if (answers.length < s.total_questions) throw conflict(`Answer all ${s.total_questions} questions first`, "unanswered");

  const flags = [...s.flags];
  if (s.client_hash) {
    const [rep] = await sql<{ n: number }[]>`
      select count(*)::int as n from sessions where quiz_id = ${s.quiz_id} and client_hash = ${s.client_hash}
        and status in ('completed','flagged') and completed_at > now() - interval '24 hours'`;
    if ((rep?.n ?? 0) >= LIMITS.repeatClientThreshold) flags.push("repeat_client");
  }
  const r = score({ answers: answers.map((a) => ({ correct: a.is_correct, ms: a.ms_taken })), total: s.total_questions, config: s.config, priorFlags: flags });
  const updated = await sql`
    update sessions set status = ${r.flags.length ? "flagged" : "completed"}, completed_at = now(),
      score_pct = ${r.score_pct}, correct_count = ${r.correct}, flags = ${r.flags}
    where id = ${s.id} and status = 'in_progress' returning 1`;
  const result = await buildResult(sql, s, r.flags, r.score_pct, r.correct);
  if (updated.length) {
    await event(sql, s.tenant_id, s.quiz_id, s.id, "session_complete", { score_pct: r.score_pct, band: r.band, passed: r.passed, flagged: r.flags.length > 0 });
    if (result.cta) await event(sql, s.tenant_id, s.quiz_id, s.id, "cta_view", { cta_type: result.cta.type, band: r.band });
  }
  return c.json(result);
});

// POST /v1/sessions/:id/lead: opt in with email and explicit consent.
sessions.post("/:id/lead", zValidator("json", LeadBody, validationHook), async (c) => {
  const sql = c.var.sql;
  const s = await loadSession(sql, (c.req.param("id") ?? ""), bearer(c));
  if (s.status !== "completed" && s.status !== "flagged") throw conflict("Finish the quiz first", "not_completed");
  const { email, name } = c.req.valid("json");
  const [t] = await sql<{ consent_text_version: string }[]>`select consent_text_version from tenants where id = ${s.tenant_id}`;
  const [lead] = await sql<{ id: string; inserted: boolean }[]>`
    insert into leads (tenant_id, session_id, email, name, consent_share_with_tenant, consent_text_version, source)
    values (${s.tenant_id}, ${s.id}, ${email.toLowerCase()}, ${name ?? null}, true, ${t!.consent_text_version},
      ${sql.json({ track: s.track, score_pct: s.score_pct })})
    on conflict (tenant_id, email) do update set session_id = excluded.session_id, name = coalesce(excluded.name, leads.name),
      consent_text_version = excluded.consent_text_version, consent_at = now(), deleted_at = null, source = excluded.source
    returning id, (xmax = 0) as inserted`;
  await event(sql, s.tenant_id, s.quiz_id, s.id, "lead_submit", { consent_share_with_tenant: true });
  await enqueue(sql, s.tenant_id, "lead.created", { email: email.toLowerCase(), name: name ?? null, track: s.track, score_pct: s.score_pct, new: lead!.inserted });
  return c.body(null, 204);
});

// POST /v1/sessions/:id/certificate: claim a badge for a passing, unflagged attempt.
sessions.post("/:id/certificate", zValidator("json", CertificateClaimBody, validationHook), async (c) => {
  const sql = c.var.sql;
  const env = c.env;
  const s = await loadSession(sql, (c.req.param("id") ?? ""), bearer(c));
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
  const manageToken = randomToken("dpm");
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
