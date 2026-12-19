import { zValidator } from "@hono/zod-validator";
import {
  AnswerBody,
  DEFAULT_QUIZ_CONFIG,
  LIMITS,
  StartSessionBody,
  type CompleteResponse,
  type QuizConfig,
} from "@kenly/shared";
import { Hono } from "hono";
import type { Sql } from "postgres";
import type { AppEnv } from "../env";
import { randomToken, sha256 } from "../core/crypto";
import { ApiError, bad, bearer, conflict, forbidden, notFound, tooMany } from "../core/http";
import { coreMissed } from "../core/modules";
import { allow } from "../core/ratelimit";
import { draw, optionOrder, score, toOriginal, toShown, trackSize } from "../core/scoring";
import { event, hostOf, loadSession, normaliseOrigin, type SessionRow } from "../core/session";
import { flagInfo } from "../core/flags";
import { hostResult, isHostOrigin, resolveHost } from "../core/hosts";
import { verifyTurnstile } from "../core/turnstile";
import { validationHook } from "../core/validate";
import { leadsModule } from "../modules/leads";
import { skillsModule } from "../modules/skills";
import { countImpressions, sponsorsModule } from "../modules/sponsors";
import type { Bindings } from "../env";

/** Product modules, in the order their result parts are applied. */
const PRODUCT_MODULES = [leadsModule, skillsModule, sponsorsModule];

export const sessions = new Hono<AppEnv>();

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

  // Embeds must start from an allowed origin; kenly.dev's own hosted pages are exempt.
  const origin = c.req.header("origin");
  if (origin && normaliseOrigin(origin) !== normaliseOrigin(env.WEB_ORIGIN)) {
    const allowed = quiz.allowed_origins.map(normaliseOrigin);
    // A host may embed another workspace's quiz from its own domains (plan 6).
    if (!allowed.includes(normaliseOrigin(origin)) && !(await isHostOrigin(sql, body.host, quiz.id, origin))) {
      throw forbidden("This site is not allowed to embed this quiz", "origin_not_allowed");
    }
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

  // Double time on request (WCAG 2.2.1). Recorded on the session for the owner, never on the badge.
  const timeFactor = body.extra_time && config.seconds_per_question > 0 ? 2 : 1;
  const host = body.host
    ? await resolveHost(sql, { slug: body.host, quizId: quiz.id, pageOrigin: origin ?? null, webOrigin: env.WEB_ORIGIN, returnUrl: body.return_url })
    : null;
  const served = draw(pool, size);
  const orders = served.map((q) => optionOrder(q.options.length));
  const token = randomToken("kns");
  const [row] = await sql<{ id: string; expires_at: Date }[]>`
    insert into sessions (tenant_id, quiz_id, track, token_hash, question_ids, option_orders, client_hash, origin_host, utm, total_questions, flags, time_factor,
      host_tenant_id, host_domain, host_return_url)
    values (${quiz.tenant_id}, ${quiz.id}, ${body.track}, ${await sha256(token)}, ${served.map((q) => q.id)}::uuid[],
      ${sql.json(orders)}, ${c.var.clientHash}, ${hostOf(origin)}, ${body.utm ? sql.json(body.utm) : null}, ${size}, ${priorFlags}, ${timeFactor},
      ${host?.tenant_id ?? null}, ${host?.domain ?? null}, ${host?.return_url ?? null})
    returning id, expires_at`;
  await event(sql, quiz.tenant_id, quiz.id, row!.id, "session_start", { track: body.track, total: size, origin_host: hostOf(origin), extra_time: timeFactor > 1, host: host?.domain ?? null });

  return c.json(
    {
      session_id: row!.id,
      token,
      expires_at: row!.expires_at.toISOString(),
      total: size,
      seconds_per_question: config.seconds_per_question * timeFactor,
      questions: served.map((q, position) => ({
        position,
        id: q.id,
        text: q.question_text,
        options: orders[position]!.map((i) => q.options[i]!),
      })),
      host: host ? { name: host.name, domain: host.domain, return_url: host.return_url } : null,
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

/** Core result plus the parts each enabled product module adds. */
async function buildResult(sql: Sql, env: Bindings, s: SessionRow, flags: string[], scorePct: number, correct: number): Promise<CompleteResponse> {
  const passed = scorePct >= s.config.pass_mark;
  const flagged = flags.length > 0;
  const ctx = { sql, env, session: s, scorePct, passed, flagged };
  const result: CompleteResponse = {
    score_pct: scorePct,
    correct,
    total: s.total_questions,
    passed,
    flagged,
    flag_info: flagged ? await flagInfo(sql, s, flags) : null,
    band: scorePct >= 80 ? "80+" : scorePct >= 60 ? "60-79" : "<60",
    cta: null,
    missed: await coreMissed(ctx),
    can_claim_badge: false,
    consent_text: null,
    modules: s.modules,
    recommendations: [],
    host: await hostResult(sql, s.id),
  };
  for (const m of PRODUCT_MODULES) if (m.enabled(s)) Object.assign(result, await m.result(ctx));
  return result;
}

// POST /v1/sessions/:id/complete: score once; repeat calls return the same result.
sessions.post("/:id/complete", async (c) => {
  const sql = c.var.sql;
  const s = await loadSession(sql, (c.req.param("id") ?? ""), bearer(c));
  if (s.status === "completed" || s.status === "flagged") {
    const [agg] = await sql<{ correct: number }[]>`
      select count(*) filter (where is_correct)::int as correct from session_answers where session_id = ${s.id}`;
    const correct = agg?.correct ?? 0;
    return c.json(await buildResult(sql, c.env, s, s.flags, s.score_pct ?? 0, correct));
  }
  const answers = await sql<{ is_correct: boolean; ms_taken: number | null; answered_at: Date }[]>`
    select is_correct, ms_taken, answered_at from session_answers where session_id = ${s.id} order by position`;
  if (answers.length < s.total_questions) throw conflict(`Answer all ${s.total_questions} questions first`, "unanswered");

  const flags = [...s.flags];
  // Time limit: each answer must arrive within the limit (plus a network allowance) of the previous
  // one, or of the start. Over-time answers still count; the attempt just cannot earn a badge.
  if (s.config.seconds_per_question > 0) {
    const [st] = await sql<{ started_at: Date; time_factor: number }[]>`select started_at, time_factor from sessions where id = ${s.id}`;
    const allowMs = (s.config.seconds_per_question * st!.time_factor + LIMITS.timeLimitGraceSeconds) * 1000;
    let prev = st!.started_at.getTime();
    const times = answers.map((a) => a.answered_at.getTime()).sort((a, b) => a - b);
    if (times.some((t) => { const over = t - prev > allowMs; prev = t; return over; })) flags.push("over_time");
  }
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
  const result = await buildResult(sql, c.env, s, r.flags, r.score_pct, r.correct);
  if (updated.length) {
    await countImpressions(sql, s.tenant_id, s.quiz_id, s.id, "result", result.recommendations.map((x) => ({ id: x.offer_id })));
    await event(sql, s.tenant_id, s.quiz_id, s.id, "session_complete", { score_pct: r.score_pct, band: r.band, passed: r.passed, flagged: r.flags.length > 0 });
    if (result.cta) await event(sql, s.tenant_id, s.quiz_id, s.id, "cta_view", { cta_type: result.cta.type, band: r.band });
  }
  return c.json(result);
});
