// Integration tests: the real Hono app against a freshly migrated and seeded Postgres.
// Needs a local Postgres (see scripts/db-test.sh); set TEST_PG_ADMIN_URL to override.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import { SignJWT } from "jose";
import postgres from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import type { Bindings, Deps } from "../src/env";
import { runCron } from "../src/jobs";
import { resetRateLimits } from "../src/core/ratelimit";
import { signPayload } from "../src/core/webhooks";

const require = createRequire(import.meta.url);
const ADMIN = process.env.TEST_PG_ADMIN_URL ?? "postgres://postgres@127.0.0.1:54322/postgres";
const DB = "kenly_api_test";
const url = ADMIN.replace(/\/postgres$/, `/${DB}`);

const env: Bindings = {
  DATABASE_URL: url,
  SUPABASE_URL: "http://localhost:54321",
  SUPABASE_JWT_SECRET: "test-jwt-secret-that-is-at-least-32-characters",
  BADGE_SIGNING_SECRET: "k1:test-badge-secret",
  CLIENT_HASH_SECRET: "test-client-secret",
  WEB_ORIGIN: "http://localhost:8080",
  API_ORIGIN: "http://localhost:8787",
};

let sql: postgres.Sql;
const emails: { to: string; subject: string; text: string }[] = [];
const outbound: { url: string; init?: RequestInit }[] = [];
let fakeFetch: (url: string, init?: RequestInit) => Promise<Response> = async () => new Response("ok");
let deps: Deps;
let app: ReturnType<typeof createApp>;
let ipCounter = 1;

function req(path: string, opts: { method?: string; body?: unknown; token?: string; origin?: string | null; ip?: string; env?: Partial<Bindings> } = {}) {
  const headers: Record<string, string> = { "x-forwarded-for": opts.ip ?? "10.0.0.1", "user-agent": "vitest" };
  if (opts.body !== undefined) headers["content-type"] = "application/json";
  if (opts.token) headers.authorization = `Bearer ${opts.token}`;
  if (opts.origin !== null) headers.origin = opts.origin ?? env.WEB_ORIGIN;
  return app.request(path, { method: opts.method ?? (opts.body !== undefined ? "POST" : "GET"), headers, body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined }, { ...env, ...opts.env });
}

const QUIZ_ID = "00000000-0000-4000-8000-000000000021";
const TENANT_ID = "00000000-0000-4000-8000-000000000001";

interface Started { session_id: string; token: string; total: number; questions: { position: number; id: string; text: string; options: string[] }[] }

async function start(track = "Expert", ip = `10.1.0.${ipCounter++}`): Promise<Started & { ip: string }> {
  const res = await req("/v1/sessions", { body: { quiz: "acme/env-mastery", track }, ip });
  expect(res.status).toBe(201);
  return { ...((await res.json()) as Started), ip };
}

/** The shown index of the correct option, worked out from the database for the test. */
async function correctShown(sessionId: string, position: number): Promise<number> {
  const [r] = await sql<{ correct_index: number; order: number[] }[]>`
    select q.correct_index, s.option_orders -> ${position}::int as order
    from sessions s join questions q on q.id = s.question_ids[${position + 1}] where s.id = ${sessionId}`;
  return r!.order.indexOf(r!.correct_index);
}

/** Claim a badge the way the widget does: ask for a code, read it from the email, send it back. */
async function claimBadge(s: Started, display_name: string, email = `holder${ipCounter++}@example.com`) {
  const sent = await req(`/v1/sessions/${s.session_id}/certificate/code`, { body: { display_name, email }, token: s.token });
  if (sent.status !== 202) return sent;
  const code = emails.filter((m) => m.to === email.toLowerCase()).at(-1)!.subject.slice(0, 6);
  return req(`/v1/sessions/${s.session_id}/certificate`, { body: { code }, token: s.token });
}

async function answerAll(s: Started, wrong: number[] = [], ms = 5000) {
  for (const q of s.questions) {
    const right = await correctShown(s.session_id, q.position);
    const chosen = wrong.includes(q.position) ? (right + 1) % q.options.length : right;
    const res = await req(`/v1/sessions/${s.session_id}/answers`, { body: { position: q.position, chosen, ms }, token: s.token });
    expect(res.status).toBe(200);
  }
}

beforeAll(async () => {
  const root = new URL("../../../", import.meta.url).pathname;
  const admin = postgres(ADMIN, { max: 1, onnotice: () => {} });
  await admin.unsafe(`drop database if exists ${DB} with (force)`);
  await admin.unsafe(`create database ${DB}`);
  await admin.end();
  const psql = (file: string) => execFileSync("psql", ["-q", "-v", "ON_ERROR_STOP=1", "-d", url, "-f", file], { cwd: root, stdio: ["ignore", "ignore", "inherit"] });
  psql("supabase/tests/local/bootstrap.sql");
  for (const f of execFileSync("ls", ["supabase/migrations"], { cwd: root }).toString().trim().split("\n")) psql(`supabase/migrations/${f}`);
  psql("supabase/seed.sql");

  sql = postgres(url, { max: 4, onnotice: () => {} });
  await initWasm(readFileSync(require.resolve("@resvg/resvg-wasm/index_bg.wasm")));
  const fonts = ["DejaVuSans.ttf", "DejaVuSans-Bold.ttf", "DejaVuSansMono.ttf"].map((f) => readFileSync(require.resolve(`dejavu-fonts-ttf/ttf/${f}`)));
  deps = {
    sql,
    fetch: ((u: string, init?: RequestInit) => (outbound.push({ url: String(u), init }), fakeFetch(String(u), init))) as typeof fetch,
    renderPng: async (svg) => new Resvg(svg, { font: { fontBuffers: fonts, loadSystemFonts: false, defaultFontFamily: "DejaVu Sans" } }).render().asPng(),
    sendEmail: async (m) => void emails.push(m),
  };
  app = createApp(() => deps);
}, 60_000);

afterAll(async () => {
  await sql?.end();
});

beforeEach(() => {
  resetRateLimits();
  fakeFetch = async () => new Response("ok");
});

describe("public reads", () => {
  it("serves quiz metadata without any answer data", async () => {
    const res = await req("/v1/quizzes/acme/env-mastery");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ tenant: "acme", quiz: "env-mastery", pass_mark: 80, listed: true });
    expect(res.headers.get("cache-control")).toContain("s-maxage=300");
    expect((await req("/v1/quizzes/acme/nope")).status).toBe(404);
  });
  it("lists the directory and filters by text", async () => {
    const all = (await (await req("/v1/directory")).json()) as { items: { quiz: string; question_counts: Record<string, number> }[] };
    expect(all.items.map((i) => i.quiz)).toContain("env-mastery");
    expect(all.items[0]!.question_counts).toEqual({ Beginner: 15, Expert: 24, Master: 30 });
    const none = (await (await req("/v1/directory?q=zzz")).json()) as { items: unknown[] };
    expect(none.items).toHaveLength(0);
  });
  it("accepts sendBeacon-style text/plain beacons", async () => {
    const res = await app.request("/v1/beacons", { method: "POST", headers: { "content-type": "text/plain", origin: "https://docs.example.com" },
      body: JSON.stringify({ name: "quiz_view", quiz: "acme/env-mastery" }) }, env);
    expect(res.status).toBe(204);
    const [e] = await sql`select props from events where name = 'quiz_view' order by created_at desc limit 1`;
    expect(e!.props).toMatchObject({ origin_host: "docs.example.com" });
  });
  it("answers CORS preflight for embeds", async () => {
    const res = await app.request("/v1/sessions", { method: "OPTIONS", headers: { origin: "https://docs.example.com", "access-control-request-method": "POST" } }, env);
    expect(res.headers.get("access-control-allow-origin")).toBe("https://docs.example.com");
  });
});

describe("a full attempt", () => {
  it("starts with shuffled options and no answer key", async () => {
    const s = await start();
    expect(s.total).toBe(8);
    expect(new Set(s.questions.map((q) => q.id)).size).toBe(8);
    expect(JSON.stringify(s)).not.toMatch(/correct_index|correct_option|"correct"/);
    expect(s.token).toMatch(/^kns_/);
  });

  it("scores, issues a badge, verifies it and lets the holder manage it", async () => {
    const s = await start();
    await answerAll(s, [3]);

    // Answers are final.
    const right = await correctShown(s.session_id, 0);
    const again = await req(`/v1/sessions/${s.session_id}/answers`, { body: { position: 0, chosen: right, ms: 5000 }, token: s.token });
    expect(again.status).toBe(200);
    const changed = await req(`/v1/sessions/${s.session_id}/answers`, { body: { position: 0, chosen: (right + 1) % 4 }, token: s.token });
    expect(changed.status).toBe(409);

    const done = await req(`/v1/sessions/${s.session_id}/complete`, { body: {}, token: s.token });
    const result = (await done.json()) as Record<string, unknown> & { missed: { product_hook: string }[] };
    expect(result).toMatchObject({ score_pct: 88, correct: 7, total: 8, passed: true, flagged: false, band: "80+", can_claim_badge: true });
    expect((result.cta as { headline: string }).headline).toMatch(/ready/);
    expect(result.missed.length).toBeLessThanOrEqual(1);
    expect(result.consent_text).toContain("Acme Tools");
    const repeat = (await (await req(`/v1/sessions/${s.session_id}/complete`, { body: {}, token: s.token })).json()) as Record<string, unknown>;
    expect(repeat.score_pct).toBe(88);

    const lead = await req(`/v1/sessions/${s.session_id}/lead`, { body: { email: "Dev@Example.com", consent: true }, token: s.token });
    expect(lead.status).toBe(204);
    const [l] = await sql`select email, consent_text_version from leads where email = 'dev@example.com'`;
    expect(l).toBeTruthy();

    const claim = await claimBadge(s, "Ada  Lovelace", "ada@example.com");
    expect(claim.status).toBe(201);
    const cert = (await claim.json()) as { code: string; manage_url: string };
    expect(cert.code).toMatch(/^kn_[a-z2-7]{26}$/);
    expect(emails.at(-1)!.text).toContain(cert.manage_url);
    expect((await req(`/v1/sessions/${s.session_id}/certificate/code`, { body: { display_name: "Ada", email: "ada@example.com" }, token: s.token })).status).toBe(409);

    const v = (await (await req(`/v1/verify/${cert.code}`)).json()) as Record<string, unknown>;
    expect(v).toMatchObject({ state: "valid", display_name: "Ada Lovelace", track: "Expert", score_pct: 88, total_questions: 8, tenant_name: "Acme Tools", email_verified: true, sponsored: null });

    const svg = await req(`/v1/verify/${cert.code}/badge.svg`);
    expect(svg.headers.get("content-type")).toContain("image/svg+xml");
    expect(await svg.text()).toContain("Ada Lovelace");
    const png = await req(`/v1/verify/${cert.code}/badge.png`);
    expect(png.headers.get("content-type")).toBe("image/png");
    const bytes = new Uint8Array(await png.arrayBuffer());
    expect([...bytes.slice(1, 4)].map((b) => String.fromCharCode(b)).join("")).toBe("PNG");

    // With a PNG store (R2 in production), each image is rendered once; a failing renderer falls back to SVG.
    const stored = new Map<string, Uint8Array>();
    const realRender = deps.renderPng!;
    let renders = 0;
    deps.renderPng = async (s) => (renders++, realRender(s));
    deps.pngCache = { get: async (k) => stored.get(k) ?? null, put: async (k, p) => void stored.set(k, p) };
    try {
      for (let i = 0; i < 2; i++) expect((await req(`/v1/verify/${cert.code}/badge.png`)).headers.get("content-type")).toBe("image/png");
      expect(renders).toBe(1);
      expect([...stored.keys()]).toEqual([expect.stringMatching(new RegExp(`^badge/${cert.code}/[0-9a-f]{32}\\.png$`))]);
      stored.clear();
      deps.renderPng = async () => {
        throw new Error("renderer down");
      };
      const fallback = await req(`/v1/verify/${cert.code}/badge.png`);
      expect(fallback.headers.get("content-type")).toContain("image/svg+xml");
      expect(fallback.headers.get("cache-control")).toContain("s-maxage=300");
      expect(stored.size).toBe(0);
    } finally {
      deps.renderPng = realRender;
      delete deps.pngCache;
    }

    const manageToken = new URLSearchParams(cert.manage_url.split("#")[1]).get("token")!;
    expect((await req(`/v1/certificates/${cert.code}`, { method: "PATCH", body: { visibility: "private" }, token: "knm_wrong" })).status).toBe(401);
    const patched = await req(`/v1/certificates/${cert.code}`, { method: "PATCH", body: { visibility: "private" }, token: manageToken });
    expect(patched.status).toBe(200);
    expect(((await (await req(`/v1/verify/${cert.code}`)).json()) as { state: string }).state).toBe("private");

    // Only public badges appear in the sitemap.
    const listed = async () => ((await (await req("/v1/sitemap")).json()) as { badges: { code: string }[] }).badges.map((b) => b.code);
    expect(await listed()).not.toContain(cert.code);
    await req(`/v1/certificates/${cert.code}`, { method: "PATCH", body: { visibility: "public" }, token: manageToken });
    expect(await listed()).toContain(cert.code);
    const sm = (await (await req("/v1/sitemap")).json()) as { quizzes: { tenant: string; quiz: string }[] };
    expect(sm.quizzes).toContainEqual(expect.objectContaining({ tenant: "acme", quiz: "env-mastery" }));

    // A record edited in the database no longer verifies.
    await sql`update certificates set visibility = 'public', score_pct = 100 where verification_code = ${cert.code}`;
    expect(((await (await req(`/v1/verify/${cert.code}`)).json()) as { state: string }).state).toBe("altered");
    await sql`update certificates set score_pct = 88 where verification_code = ${cert.code}`;

    expect((await req(`/v1/verify/${cert.code}/report`, { body: { reason: "Not my badge" } })).status).toBe(204);
    expect((await req(`/v1/certificates/${cert.code}`, { method: "DELETE", token: manageToken })).status).toBe(204);
    expect(((await (await req(`/v1/verify/${cert.code}`)).json()) as { state: string }).state).toBe("unknown");
  });

  it("refuses to complete with unanswered questions", async () => {
    const s = await start("Beginner");
    const res = await req(`/v1/sessions/${s.session_id}/complete`, { body: {}, token: s.token });
    expect(res.status).toBe(409);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("unanswered");
  });

  it("rejects bad tokens, unknown positions and expired sessions", async () => {
    const s = await start("Beginner");
    expect((await req(`/v1/sessions/${s.session_id}/answers`, { body: { position: 0, chosen: 0 }, token: "kns_nope" })).status).toBe(401);
    expect((await req(`/v1/sessions/${s.session_id}/answers`, { body: { position: 9, chosen: 0 }, token: s.token })).status).toBe(400);
    expect((await req(`/v1/sessions/${s.session_id}/answers`, { body: { position: 0, chosen: 9 }, token: s.token })).status).toBe(400);
    await sql`update sessions set expires_at = now() - interval '1 minute' where id = ${s.session_id}`;
    expect((await req(`/v1/sessions/${s.session_id}/answers`, { body: { position: 0, chosen: 0 }, token: s.token })).status).toBe(410);
  });

  it("flags fast answering and refuses a badge", async () => {
    const s = await start("Beginner");
    await answerAll(s, [], 300);
    const r = (await (await req(`/v1/sessions/${s.session_id}/complete`, { body: {}, token: s.token })).json()) as Record<string, unknown>;
    expect(r).toMatchObject({ passed: true, flagged: true, can_claim_badge: false });
    expect((await req(`/v1/sessions/${s.session_id}/certificate/code`, { body: { display_name: "Speedy", email: "x@example.com" }, token: s.token })).status).toBe(403);
  });

  it("flags a second attempt on the same track inside the cooldown", async () => {
    const first = await start("Master");
    const second = await start("Master", first.ip);
    await answerAll(second);
    const r = (await (await req(`/v1/sessions/${second.session_id}/complete`, { body: {}, token: second.token })).json()) as Record<string, unknown>;
    expect(r).toMatchObject({ score_pct: 100, flagged: true, can_claim_badge: false });
    const info = r.flag_info as { reasons: { code: string; message: string }[]; retry_at: string };
    expect(info.reasons.map((x) => x.code)).toEqual(["cooldown"]);
    expect(info.reasons[0]!.message).toMatch(/within 10 minutes/);
    // The wait counts from the latest start on this track (the second attempt).
    const [row] = await sql<{ started_at: Date }[]>`select started_at from sessions where id = ${second.session_id}`;
    expect(Math.abs(new Date(info.retry_at).getTime() - (row!.started_at.getTime() + 600_000))).toBeLessThan(1000);
  });

  it("names too-fast answering and gives no flag info on a clean attempt", async () => {
    const s = await start("Expert");
    await answerAll(s, [], 300);
    const r = (await (await req(`/v1/sessions/${s.session_id}/complete`, { body: {}, token: s.token })).json()) as { flag_info: { reasons: { code: string }[] } };
    expect(r.flag_info.reasons.map((x) => x.code)).toEqual(["too_fast"]);
    const ok = await start("Beginner", "10.9.9.9");
    await answerAll(ok);
    const c = (await (await req(`/v1/sessions/${ok.session_id}/complete`, { body: {}, token: ok.token })).json()) as { flagged: boolean; flag_info: unknown };
    expect(c).toMatchObject({ flagged: false, flag_info: null });
  });

  it("refuses failing scores a badge but still gives the diagnostic", async () => {
    const s = await start("Beginner");
    await answerAll(s, [0, 1, 2]);
    const r = (await (await req(`/v1/sessions/${s.session_id}/complete`, { body: {}, token: s.token })).json()) as { passed: boolean; band: string; missed: unknown[]; cta: { headline: string } };
    expect(r.passed).toBe(false);
    expect(r.band).toBe("<60");
    expect(r.cta.headline).toMatch(/fundamentals/);
    expect(r.missed.length).toBe(3);
    // Misses with a product hook come first; the rest follow with their explanations.
    const hooks = (r.missed as { product_hook: string | null; explanation: string | null }[]).map((m) => m.product_hook !== null);
    expect(hooks).toEqual([...hooks].sort((x, y) => Number(y) - Number(x)));
    expect((r.missed as { explanation: string | null }[]).every((m) => m.explanation)).toBe(true);
    expect((await req(`/v1/sessions/${s.session_id}/certificate/code`, { body: { display_name: "Ada", email: "x@example.com" }, token: s.token })).status).toBe(403);
  });
});

describe("product modules", () => {
  const setModules = (m: Record<string, boolean>) =>
    sql`update quizzes set modules = ${sql.json(m)} where id = ${QUIZ_ID}`;
  afterAll(async () => {
    await setModules({ leads: true, badges: true, sponsors: false });
    await sql`update tenants set products = '{leads,skills}' where id = ${TENANT_ID}`;
  });

  it("exposes the effective modules in quiz metadata", async () => {
    const meta = (await (await req("/v1/quizzes/acme/env-mastery")).json()) as { modules: unknown };
    expect(meta.modules).toEqual({ leads: true, badges: true, sponsors: false });
  });

  it("skills-only quiz: no CTA, hooks or opt-in; lead endpoint refused; badge still claimable", async () => {
    await setModules({ leads: false, badges: true, sponsors: false });
    const s = await start("Beginner");
    await answerAll(s, [0]);
    const r = (await (await req(`/v1/sessions/${s.session_id}/complete`, { body: {}, token: s.token })).json()) as Record<string, unknown> & { missed: { product_hook: unknown; explanation: unknown }[] };
    expect(r).toMatchObject({ score_pct: 80, passed: true, cta: null, consent_text: null, can_claim_badge: true, modules: { leads: false, badges: true } });
    expect(r.missed).toHaveLength(1);
    expect(r.missed[0]).toMatchObject({ product_hook: null });
    expect(r.missed[0]!.explanation).toBeTruthy();
    const lead = await req(`/v1/sessions/${s.session_id}/lead`, { body: { email: "skills@example.com", consent: true }, token: s.token });
    expect(lead.status).toBe(403);
    expect(((await lead.json()) as { error: { code: string } }).error.code).toBe("module_disabled");
    expect((await claimBadge(s, "Skill Tester")).status).toBe(201);
  });

  it("leads-only quiz: no badge, certificate endpoint refused", async () => {
    await setModules({ leads: true, badges: false, sponsors: false });
    const s = await start("Beginner");
    await answerAll(s);
    const r = (await (await req(`/v1/sessions/${s.session_id}/complete`, { body: {}, token: s.token })).json()) as Record<string, unknown>;
    expect(r).toMatchObject({ passed: true, can_claim_badge: false, modules: { leads: true, badges: false } });
    expect(r.cta).not.toBeNull();
    expect(r.consent_text).toContain("Acme Tools");
    expect((await req(`/v1/sessions/${s.session_id}/certificate/code`, { body: { display_name: "Ada", email: "x@example.com" }, token: s.token })).status).toBe(403);
  });

  it("a workspace without the skills product gets no badges even if the quiz asks for them", async () => {
    await setModules({ leads: true, badges: true, sponsors: false });
    await sql`update tenants set products = '{leads}' where id = ${TENANT_ID}`;
    const meta = (await (await req("/v1/quizzes/acme/env-mastery")).json()) as { modules: Record<string, boolean> };
    expect(meta.modules.badges).toBe(false);
    await sql`update tenants set products = '{leads,skills}' where id = ${TENANT_ID}`;
  });
});

describe("guards", () => {
  it("enforces the embed origin allowlist", async () => {
    const res = await req("/v1/sessions", { body: { quiz: "acme/env-mastery", track: "Beginner" }, origin: "https://evil.example.net", ip: "10.9.0.1" });
    expect(res.status).toBe(403);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("origin_not_allowed");
    const ok = await req("/v1/sessions", { body: { quiz: "acme/env-mastery", track: "Beginner" }, origin: "http://localhost:3000", ip: "10.9.0.2" });
    expect(ok.status).toBe(201);
  });
  it("rate-limits session starts per client", async () => {
    const codes: number[] = [];
    for (let i = 0; i < 8; i++) codes.push((await req("/v1/sessions", { body: { quiz: "acme/env-mastery", track: "Beginner" }, ip: "10.9.9.9" })).status);
    expect(codes.filter((c) => c === 429).length).toBe(2);
  });
  it("stops at the monthly abuse ceiling", async () => {
    const [{ n }] = (await sql`select tenant_month_sessions(${TENANT_ID}) as n`) as unknown as [{ n: number }];
    await sql`update tenants set session_ceiling = ${n} where id = ${TENANT_ID}`;
    const res = await req("/v1/sessions", { body: { quiz: "acme/env-mastery", track: "Beginner" }, ip: "10.9.0.3" });
    expect(res.status).toBe(429);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("ceiling_reached");
    await sql`update tenants set session_ceiling = null where id = ${TENANT_ID}`;
  });
  it("requires Turnstile when configured, and honours the kill switch", async () => {
    const t = await req("/v1/sessions", { body: { quiz: "acme/env-mastery", track: "Beginner" }, ip: "10.9.0.4", env: { TURNSTILE_SECRET: "x" } });
    expect(t.status).toBe(403);
    fakeFetch = async () => Response.json({ success: true });
    const t2 = await req("/v1/sessions", { body: { quiz: "acme/env-mastery", track: "Beginner", turnstile: "tok" }, ip: "10.9.0.5", env: { TURNSTILE_SECRET: "x" } });
    expect(t2.status).toBe(201);
    const k = await req("/v1/sessions", { body: { quiz: "acme/env-mastery", track: "Beginner" }, ip: "10.9.0.6", env: { SESSIONS_ENABLED: "false" } });
    expect(k.status).toBe(503);
  });
  it("validates request bodies with the shared error shape", async () => {
    const res = await req("/v1/sessions", { body: { quiz: "not a ref", track: "Guru" } });
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("invalid_request");
  });
});

describe("privacy requests", () => {
  it("exports and deletes a person's data through an emailed link", async () => {
    emails.length = 0;
    expect((await req("/v1/privacy/requests", { body: { email: "unknown@example.com", kind: "export" } })).status).toBe(202);
    expect(emails.length).toBe(0);
    await req("/v1/privacy/requests", { body: { email: "dev@example.com", kind: "export" } });
    const token = emails.at(-1)!.text.match(/token=(knr_[\w-]+)/)![1]!;
    const exp = (await (await req("/v1/privacy/confirm", { body: { token } })).json()) as { data: { leads: unknown[] } };
    expect(exp.data.leads).toHaveLength(1);
    expect((await req("/v1/privacy/confirm", { body: { token } })).status).toBe(410);

    await req("/v1/privacy/requests", { body: { email: "dev@example.com", kind: "delete" } });
    const del = emails.at(-1)!.text.match(/token=(knr_[\w-]+)/)![1]!;
    expect((await req("/v1/privacy/confirm", { body: { token: del } })).status).toBe(200);
    const [l] = await sql`select deleted_at from leads where email = 'dev@example.com'`;
    expect(l!.deleted_at).not.toBeNull();
  });

  it("exports and deletes badges held with an email", async () => {
    const s = await start("Expert");
    await answerAll(s);
    await req(`/v1/sessions/${s.session_id}/complete`, { body: {}, token: s.token });
    const cert = (await (await claimBadge(s, "Private Person", "privacy-holder@example.com")).json()) as { code: string };
    await req("/v1/privacy/requests", { body: { email: "privacy-holder@example.com", kind: "export" } });
    const exp = (await (await req("/v1/privacy/confirm", { body: { token: emails.at(-1)!.text.match(/token=(knr_[\w-]+)/)![1]! } })).json()) as { data: { badges: { code: string }[] } };
    expect(exp.data.badges.map((b) => b.code)).toEqual([cert.code]);
    await req("/v1/privacy/requests", { body: { email: "privacy-holder@example.com", kind: "delete" }, ip: "10.7.7.7" });
    await req("/v1/privacy/confirm", { body: { token: emails.at(-1)!.text.match(/token=(knr_[\w-]+)/)![1]! } });
    expect(((await (await req(`/v1/verify/${cert.code}`)).json()) as { state: string }).state).toBe("unknown");
  });
});

describe("admin, API keys, webhooks and jobs", () => {
  const userId = "dddddddd-0000-4000-8000-000000000001";
  let jwt: string;
  beforeAll(async () => {
    await sql`insert into auth.users (id, email) values (${userId}, 'owner@acme.example.com') on conflict do nothing`;
    await sql`insert into tenant_members (tenant_id, user_id, role) values (${TENANT_ID}, ${userId}, 'owner') on conflict do nothing`;
    jwt = await new SignJWT({ role: "authenticated" }).setProtectedHeader({ alg: "HS256" }).setSubject(userId)
      .setAudience("authenticated").setExpirationTime("1h").sign(new TextEncoder().encode(env.SUPABASE_JWT_SECRET!));
  });

  it("refuses admin calls without a valid member token", async () => {
    expect((await req("/v1/admin/api-keys", { body: { tenant_id: TENANT_ID, name: "x" } })).status).toBe(401);
    const stranger = await new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setSubject("eeeeeeee-0000-4000-8000-000000000001")
      .setAudience("authenticated").setExpirationTime("1h").sign(new TextEncoder().encode(env.SUPABASE_JWT_SECRET!));
    expect((await req("/v1/admin/api-keys", { body: { tenant_id: TENANT_ID, name: "x" }, token: stranger })).status).toBe(403);
  });

  it("creates an API key that exports leads", async () => {
    const s = await start("Beginner");
    await answerAll(s);
    await req(`/v1/sessions/${s.session_id}/complete`, { body: {}, token: s.token });
    await req(`/v1/sessions/${s.session_id}/lead`, { body: { email: "second@example.com", name: "Grace", consent: true }, token: s.token });
    const created = (await (await req("/v1/admin/api-keys", { body: { tenant_id: TENANT_ID, name: "CRM" }, token: jwt })).json()) as { key: string };
    expect(created.key).toMatch(/^knk_/);
    const leads = (await (await req("/v1/leads", { token: created.key })).json()) as { items: { email: string }[] };
    expect(leads.items.map((i) => i.email)).toEqual(["second@example.com"]);
    expect((await req("/v1/leads", { token: "knk_wrong" })).status).toBe(401);
  });

  it("verifies a domain from a DNS TXT record", async () => {
    const [p] = await sql<{ id: string; domain_token: string }[]>`
      insert into products (tenant_id, name, target_url, domain) values (${TENANT_ID}, 'New', 'https://new.example.com', 'new.example.com')
      returning id, domain_token`;
    fakeFetch = async (u) => (u.includes("dns-query") ? Response.json({ Answer: [{ data: `"${p!.domain_token}"` }] }) : new Response(""));
    const r = (await (await req(`/v1/admin/products/${p!.id}/verify-domain`, { body: {}, token: jwt })).json()) as { verified: boolean; method: string };
    expect(r).toMatchObject({ verified: true, method: "dns" });
    // Later reads show how and when; a recheck that finds nothing keeps it verified.
    fakeFetch = async () => new Response("");
    const again = (await (await req(`/v1/admin/products/${p!.id}/verify-domain`, { body: {}, token: jwt })).json()) as Record<string, unknown>;
    expect(again).toMatchObject({ verified: true, method: "dns", found_now: null });
    expect(String(again.verified_at)).toMatch(/^\d{4}-/);
    const re = (await (await req(`/v1/admin/products/${p!.id}/verify-domain?recheck=1`, { body: {}, token: jwt })).json()) as Record<string, unknown>;
    expect(re).toMatchObject({ verified: true, method: "dns", found_now: false });
  });

  it("checks that a product address answers, following redirects, public https only", async () => {
    fakeFetch = async (u) =>
      u === "https://acme.example.com/"
        ? new Response(null, { status: 301, headers: { location: "https://www.acme.example.com/" } })
        : u === "https://www.acme.example.com/"
          ? new Response("ok", { status: 200 })
          : new Response("gone", { status: 404 });
    const check = async (url: string) =>
      (await (await req("/v1/admin/check-url", { body: { tenant_id: TENANT_ID, url }, token: jwt })).json()) as Record<string, unknown>;
    expect(await check("https://acme.example.com/")).toMatchObject({ ok: true, status: 200, final_url: "https://www.acme.example.com/", error: null });
    expect(await check("https://acme.example.com/missing")).toMatchObject({ ok: false, status: 404 });
    expect(await check("http://acme.example.com/")).toMatchObject({ ok: false, error: "Use a public https:// address" });
    expect(await check("https://127.0.0.1/")).toMatchObject({ ok: false, status: null });
  });

  it("drafts questions from the workspace's own docs through kenly-qgen", async () => {
    const qgen = { QGEN_API_URL: "https://qgen.test", QGEN_API_TOKEN: "qgen-token" };
    const body = { url: "https://acme.example.com/docs", subject: "Acme", counts: [3, 3, 3] };
    // Not configured: a clear 503.
    expect((await req(`/v1/admin/quizzes/${QUIZ_ID}/generate`, { body, token: jwt })).status).toBe(503);
    // Someone else's site: refused before anything is sent.
    const other = await req(`/v1/admin/quizzes/${QUIZ_ID}/generate`, { body: { ...body, url: "https://docs.evnx.dev" }, token: jwt, env: qgen });
    expect(other.status).toBe(403);
    expect(outbound.some((o) => o.url.startsWith("https://qgen.test"))).toBe(false);

    let sent: Record<string, unknown> = {};
    let status = "running";
    fakeFetch = async (u, init) => {
      if (u === "https://qgen.test/jobs") {
        expect((init?.headers as Record<string, string>).authorization).toBe("Bearer qgen-token");
        sent = JSON.parse(String(init?.body));
        return Response.json({ id: "fc-123" });
      }
      if (u === "https://qgen.test/jobs/fc-123")
        return Response.json(
          status === "running"
            ? { status, progress: { elapsed_s: 42, steps: [{ key: "collect", label: "Read the docs", state: "active", done: 12, total: 96 }] } }
            : { status: "done", markdown: "## [Beginner] acme-b01\nQ?\n- [x] a\n- [ ] b", report: { passed: 1 } },
        );
      return new Response("");
    };
    const started = await req(`/v1/admin/quizzes/${QUIZ_ID}/generate`, { body: { ...body, fresh: true }, token: jwt, env: qgen });
    expect(started.status).toBe(202);
    expect(await started.json()).toMatchObject({ id: "fc-123", status: "running", markdown: null });
    // The generator gets the quiz's existing questions, to avoid repeats, and the requested counts.
    expect(sent).toMatchObject({ url: "https://acme.example.com/docs", kind: "tool", counts: [3, 3, 3], fresh: true });
    expect(String(sent.existing_markdown)).toMatch(/^## \[(Beginner|Expert|Master)\] q1/);

    // While it runs: the generator's steps, passed through.
    expect(await (await req("/v1/admin/generate/fc-123", { token: jwt, env: qgen })).json()).toMatchObject({
      status: "running",
      progress: { elapsed_s: 42, steps: [{ key: "collect", state: "active", done: 12, total: 96 }] },
    });
    // The quiz's recent runs, without their Markdown: a reload finds the job again.
    const list = (await (await req(`/v1/admin/quizzes/${QUIZ_ID}/generate`, { token: jwt, env: qgen })).json()) as { jobs: { id: string; markdown: unknown; kind: string }[] };
    expect(list.jobs[0]).toMatchObject({ id: "fc-123", kind: "tool", markdown: null });
    status = "done";
    const done = (await (await req("/v1/admin/generate/fc-123", { token: jwt, env: qgen })).json()) as { status: string; markdown: string };
    expect(done.status).toBe("done");
    expect(done.markdown).toContain("acme-b01");
    // Stored: later reads don't call the generator again.
    fakeFetch = async () => { throw new Error("should not be called"); };
    expect(await (await req("/v1/admin/generate/fc-123", { token: jwt, env: qgen })).json()).toMatchObject({ status: "done" });
    expect((await req("/v1/admin/generate/fc-nope", { token: jwt, env: qgen })).status).toBe(404);
  });

  it("keeps a run's status true: refreshed in the list, real finish time, and no run left 'running' forever", async () => {
    const qgen = { QGEN_API_URL: "https://qgen.test", QGEN_API_TOKEN: "t" };
    await sql`delete from qgen_jobs`;
    const add = (id: string, ago: string) => sql`
      insert into qgen_jobs (id, tenant_id, quiz_id, created_by, url, kind, created_at)
      values (${id}, ${TENANT_ID}, ${QUIZ_ID}, ${userId}, 'https://acme.example.com/docs', 'tool', now() - ${ago}::interval)`;
    await add("fc-done", "20 minutes");
    await add("fc-old", "4 hours");
    await add("fc-gone", "1 hour");
    await add("fc-busy", "5 minutes");
    fakeFetch = async (u) => {
      if (u.endsWith("/fc-done"))
        return Response.json({ status: "done", markdown: "## [Beginner] x\nQ?\n- [x] a\n- [ ] b", report: { passed: 1, finished_at: "2026-12-21T21:40:00+00:00" } });
      if (u.endsWith("/fc-old")) return Response.json({ status: "running", progress: null });
      if (u.endsWith("/fc-gone")) return new Response("no such job", { status: 404 });
      if (u.endsWith("/fc-busy")) return Response.json({ status: "running", progress: null });
      return new Response("", { status: 500 });
    };
    // Opening Recent runs asks the generator about the running ones (up to three).
    const list = (await (await req(`/v1/admin/quizzes/${QUIZ_ID}/generate`, { token: jwt, env: qgen })).json()) as {
      jobs: { id: string; status: string; finished_at: string | null; markdown: unknown; error: string | null }[];
    };
    const by = Object.fromEntries(list.jobs.map((j) => [j.id, j]));
    expect(by["fc-busy"]).toMatchObject({ status: "running", finished_at: null });
    expect(by["fc-done"]).toMatchObject({ status: "done", finished_at: "2026-12-21T21:40:00.000Z", markdown: null });
    expect(by["fc-gone"]).toMatchObject({ status: "failed", error: "The generator no longer has this run's result" });
    // fc-old is the 4th running row, so the list leaves it; opening it applies the 3-hour limit.
    expect(by["fc-old"]!.status).toBe("running");
    const old = (await (await req("/v1/admin/generate/fc-old", { token: jwt, env: qgen })).json()) as { status: string; error: string };
    expect(old).toMatchObject({ status: "failed", error: "The run took longer than 3 hours and was stopped" });
    // The stored result keeps its Markdown for when the run is opened.
    const [row] = await sql<{ markdown: string }[]>`select markdown from qgen_jobs where id = 'fc-done'`;
    expect(row!.markdown).toContain("[Beginner]");
  });

  it("limits generation to a few jobs a day per workspace", async () => {
    const qgen = { QGEN_API_URL: "https://qgen.test", QGEN_API_TOKEN: "t" };
    let n = 0;
    fakeFetch = async () => Response.json({ id: `fc-limit-${++n}` });
    await sql`delete from qgen_jobs`;
    const body = { url: "https://acme.example.com/docs" };
    for (let i = 0; i < 5; i++) expect((await req(`/v1/admin/quizzes/${QUIZ_ID}/generate`, { body, token: jwt, env: qgen })).status).toBe(202);
    expect((await req(`/v1/admin/quizzes/${QUIZ_ID}/generate`, { body, token: jwt, env: qgen })).status).toBe(429);
  });

  it("delivers signed webhooks and retries failures", async () => {
    await sql`insert into webhook_endpoints (tenant_id, url, secret) values (${TENANT_ID}, 'https://hooks.example.com/dp', 'whsec')`;
    const s = await start("Beginner");
    await answerAll(s);
    await req(`/v1/sessions/${s.session_id}/complete`, { body: {}, token: s.token });
    await req(`/v1/sessions/${s.session_id}/lead`, { body: { email: "third@example.com", consent: true }, token: s.token });

    fakeFetch = async () => new Response("down", { status: 500 });
    expect(await runCron("* * * * *", env, deps)).toEqual({ sent: 0, failed: 0 });
    const [d] = await sql<{ attempt: number; last_status: number }[]>`select attempt, last_status from webhook_deliveries`;
    expect(d).toMatchObject({ attempt: 1, last_status: 500 });

    await sql`update webhook_deliveries set next_attempt_at = now()`;
    outbound.length = 0;
    fakeFetch = async () => new Response("ok");
    expect(await runCron("* * * * *", env, deps)).toEqual({ sent: 1, failed: 0 });
    const call = outbound.find((o) => o.url.includes("hooks.example.com"))!;
    const sig = (call.init!.headers as Record<string, string>)["Kenly-Signature"]!;
    const ts = Number(sig.match(/t=(\d+)/)![1]);
    expect(sig).toBe(await signPayload("whsec", call.init!.body as string, ts));
    expect(JSON.parse(call.init!.body as string)).toMatchObject({ type: "lead.created", data: { email: "third@example.com" } });
  });

  it("rolls up stats, expires sessions and warns near the ceiling", async () => {
    await sql`update sessions set expires_at = now() - interval '1 minute' where status = 'in_progress'`;
    const hourly = (await runCron("0 * * * *", env, deps)) as { expired: number };
    expect(hourly.expired).toBeGreaterThan(0);
    const [stats] = await sql<{ starts: number; completes: number; passes: number; leads: number }[]>`
      select sum(starts)::int as starts, sum(completes)::int as completes, sum(passes)::int as passes, sum(leads)::int as leads
      from daily_stats where quiz_id = ${QUIZ_ID}`;
    expect(stats!.starts).toBeGreaterThan(5);
    expect(stats!.completes).toBeGreaterThan(3);
    const [qs] = await sql<{ n: number }[]>`select count(*)::int as n from question_stats`;
    expect(qs!.n).toBeGreaterThan(0);

    const [{ n }] = (await sql`select tenant_month_sessions(${TENANT_ID}) as n`) as unknown as [{ n: number }];
    await sql`update tenants set session_ceiling = ${Math.ceil(n / 0.85)} where id = ${TENANT_ID}`;
    emails.length = 0;
    const daily = (await runCron("15 3 * * *", env, deps)) as { warned: number };
    expect(daily.warned).toBe(1);
    expect(emails[0]!.subject).toMatch(/close to its monthly/);
    expect(((await runCron("15 3 * * *", env, deps)) as { warned: number }).warned).toBe(0);
    await sql`update tenants set session_ceiling = null where id = ${TENANT_ID}`;
  });
});

describe("kenly skills", () => {
  const OWN_SPONSOR = "00000000-0000-4000-8000-0000000000a1";
  const OWN_OFFER = "00000000-0000-4000-8000-0000000000a2";
  const MARKET_SPONSOR = "00000000-0000-4000-8000-0000000000b1";
  const MARKET_OFFER = "00000000-0000-4000-8000-0000000000b2";
  const setQuiz = (modules: Record<string, boolean>, sources = "own") =>
    sql`update quizzes set modules = ${sql.json(modules)}, sponsor_sources = ${sources} where id = ${QUIZ_ID}`;

  beforeAll(async () => {
    await sql`insert into sponsors (id, tenant_id, name, website_url) values
      (${OWN_SPONSOR}, ${TENANT_ID}, 'Acme Academy', 'https://academy.example.com'),
      (${MARKET_SPONSOR}, null, 'Market Co', 'https://market.example.com')`;
    // The own offer is tagged "env" (seed questions carry env, secrets, ci), so matching by topic is exercised.
    await sql`insert into sponsor_offers (id, sponsor_id, title, body, url, placements, topics) values
      (${OWN_OFFER}, ${OWN_SPONSOR}, 'Env course', 'Go deeper on env files', 'https://academy.example.com/env', '{result,verify,badge_image}', '{env}'),
      (${MARKET_OFFER}, ${MARKET_SPONSOR}, 'Market course', null, 'https://market.example.com/c', '{result}', '{}')`;
  });
  afterAll(async () => {
    await setQuiz({ leads: true, badges: true, sponsors: false });
  });

  it("issues a badge only with the emailed code, and one per person, quiz and track", async () => {
    const s = await start("Beginner");
    await answerAll(s);
    await req(`/v1/sessions/${s.session_id}/complete`, { body: {}, token: s.token });
    expect((await req(`/v1/sessions/${s.session_id}/certificate`, { body: { code: "123456" }, token: s.token })).status).toBe(400);
    const sent = await req(`/v1/sessions/${s.session_id}/certificate/code`, { body: { display_name: "Grace", email: "Grace@Example.com" }, token: s.token });
    expect(sent.status).toBe(202);
    expect(((await sent.json()) as { email_hint: string }).email_hint).toBe("g****@example.com");
    const code = emails.at(-1)!.subject.slice(0, 6);
    expect(code).toMatch(/^\d{6}$/);
    const wrong = await req(`/v1/sessions/${s.session_id}/certificate`, { body: { code: code === "000000" ? "111111" : "000000" }, token: s.token });
    expect(((await wrong.json()) as { error: { code: string } }).error.code).toBe("wrong_code");
    // With a PNG store, the badge image is rendered right after the claim, before anyone opens it.
    const prerendered = new Map<string, Uint8Array>();
    deps.pngCache = { get: async (k) => prerendered.get(k) ?? null, put: async (k, p) => void prerendered.set(k, p) };
    try {
      const issued = await req(`/v1/sessions/${s.session_id}/certificate`, { body: { code }, token: s.token });
      expect(issued.status).toBe(201);
      const badgeCode = ((await issued.json()) as { code: string }).code;
      expect([...prerendered.keys()]).toEqual([expect.stringMatching(new RegExp(`^badge/${badgeCode}/[0-9a-f]{32}\\.png$`))]);
    } finally {
      delete deps.pngCache;
    }
    const [row] = await sql`select holder_hash, email_verified_at from certificates where session_id = ${s.session_id}`;
    expect(row!.holder_hash).toMatch(/^[0-9a-f]{40}$/);
    expect(row!.email_verified_at).toBeTruthy();
    expect(JSON.stringify(row)).not.toContain("grace");
    expect((await sql`select 1 from badge_claims where session_id = ${s.session_id}`).length).toBe(0);

    // The same person passing the same track again is told they already hold the badge.
    const again = await start("Beginner");
    await answerAll(again);
    await req(`/v1/sessions/${again.session_id}/complete`, { body: {}, token: again.token });
    const held = await req(`/v1/sessions/${again.session_id}/certificate/code`, { body: { display_name: "Grace", email: "grace@example.com" }, token: again.token });
    expect(held.status).toBe(409);
    expect(((await held.json()) as { error: { code: string } }).error.code).toBe("already_held");
  });

  it("limits wrong guesses and expires codes", async () => {
    const s = await start("Beginner");
    await answerAll(s);
    await req(`/v1/sessions/${s.session_id}/complete`, { body: {}, token: s.token });
    await req(`/v1/sessions/${s.session_id}/certificate/code`, { body: { display_name: "Guesser", email: "guess@example.com" }, token: s.token });
    const real = emails.at(-1)!.subject.slice(0, 6);
    const bad = real === "999999" ? "999998" : "999999";
    for (let i = 0; i < 5; i++) await req(`/v1/sessions/${s.session_id}/certificate`, { body: { code: bad }, token: s.token });
    expect((await req(`/v1/sessions/${s.session_id}/certificate`, { body: { code: real }, token: s.token })).status).toBe(429);
    await req(`/v1/sessions/${s.session_id}/certificate/code`, { body: { display_name: "Guesser", email: "guess@example.com" }, token: s.token });
    await sql`update badge_claims set expires_at = now() - interval '1 minute' where session_id = ${s.session_id}`;
    const late = await req(`/v1/sessions/${s.session_id}/certificate`, { body: { code: emails.at(-1)!.subject.slice(0, 6) }, token: s.token });
    expect(((await late.json()) as { error: { code: string } }).error.code).toBe("code_expired");
  });

  it("flags over-time attempts: the score stands, the badge does not", async () => {
    const meta = (await (await req("/v1/quizzes/acme/env-mastery")).json()) as { seconds_per_question: number };
    expect(meta.seconds_per_question).toBe(90);
    const s = await start("Beginner");
    expect((s as unknown as { seconds_per_question: number }).seconds_per_question).toBe(90);
    await answerAll(s);
    await sql`update sessions set started_at = now() - interval '10 minutes' where id = ${s.session_id}`;
    const r = (await (await req(`/v1/sessions/${s.session_id}/complete`, { body: {}, token: s.token })).json()) as Record<string, unknown>;
    expect(r).toMatchObject({ score_pct: 100, passed: true, flagged: true, can_claim_badge: false });
    const [row] = await sql`select flags from sessions where id = ${s.session_id}`;
    expect(row!.flags).toContain("over_time");
  });

  it("no limit when the quiz sets 0 seconds", async () => {
    await sql`update quizzes set config = config || '{"seconds_per_question": 0}' where id = ${QUIZ_ID}`;
    const s = await start("Beginner");
    await answerAll(s);
    await sql`update sessions set started_at = now() - interval '10 minutes' where id = ${s.session_id}`;
    const r = (await (await req(`/v1/sessions/${s.session_id}/complete`, { body: {}, token: s.token })).json()) as Record<string, unknown>;
    expect(r).toMatchObject({ flagged: false, can_claim_badge: true });
    await sql`update quizzes set config = config - 'seconds_per_question' where id = ${QUIZ_ID}`;
  });

  it("shows no sponsored offers unless the quiz turns sponsors on", async () => {
    await setQuiz({ leads: true, badges: true, sponsors: false });
    const s = await start("Beginner");
    await answerAll(s);
    const r = (await (await req(`/v1/sessions/${s.session_id}/complete`, { body: {}, token: s.token })).json()) as { recommendations: unknown[] };
    expect(r.recommendations).toEqual([]);
  });

  it("recommends an own offer, counts impressions and clicks, and sends no personal data", async () => {
    await setQuiz({ leads: true, badges: true, sponsors: true }, "own");
    const s = await start("Beginner");
    await answerAll(s);
    const r = (await (await req(`/v1/sessions/${s.session_id}/complete`, { body: {}, token: s.token })).json()) as {
      recommendations: { offer_id: string; sponsor_name: string; title: string; click_url: string }[]; score_pct: number; can_claim_badge: boolean;
    };
    expect(r).toMatchObject({ score_pct: 100, can_claim_badge: true });
    expect(r.recommendations).toHaveLength(1);
    expect(r.recommendations[0]).toMatchObject({ offer_id: OWN_OFFER, sponsor_name: "Acme Academy", title: "Env course" });
    const click = r.recommendations[0]!.click_url.replace(env.API_ORIGIN, "");
    expect(click).not.toContain(s.session_id);
    const go = await req(click, { origin: null });
    expect(go.status).toBe(302);
    expect(go.headers.get("location")).toBe("https://academy.example.com/env");
    expect(go.headers.get("referrer-policy")).toBe("no-referrer");
    await req(click, { origin: null }); // same client within the hour: not counted again
    await req(click.replace(/t=[^&]+/, `t=${TENANT_ID}.forged`), { origin: null, ip: "10.9.9.9" }); // forged: redirects, not counted
    const [st] = await sql<{ impressions: number; clicks: number }[]>`
      select sum(impressions)::int as impressions, sum(clicks)::int as clicks from sponsor_offer_stats where offer_id = ${OWN_OFFER} and placement = 'result'`;
    expect(st).toEqual({ impressions: 1, clicks: 1 });
  });

  it("uses marketplace offers only when the quiz allows them", async () => {
    await sql`update sponsor_offers set status = 'paused' where id = ${OWN_OFFER}`;
    await setQuiz({ leads: true, badges: true, sponsors: true }, "own");
    const a = await start("Beginner");
    await answerAll(a);
    expect(((await (await req(`/v1/sessions/${a.session_id}/complete`, { body: {}, token: a.token })).json()) as { recommendations: unknown[] }).recommendations).toEqual([]);
    await setQuiz({ leads: true, badges: true, sponsors: true }, "both");
    const b = await start("Beginner");
    await answerAll(b);
    const r = (await (await req(`/v1/sessions/${b.session_id}/complete`, { body: {}, token: b.token })).json()) as { recommendations: { offer_id: string }[] };
    expect(r.recommendations.map((x) => x.offer_id)).toEqual([MARKET_OFFER]);
    await sql`update sponsor_offers set status = 'active' where id = ${OWN_OFFER}`;
  });

  it("puts the offer below the record on the verify page and outside the card on the image", async () => {
    await setQuiz({ leads: true, badges: true, sponsors: true }, "own");
    const s = await start("Beginner");
    await answerAll(s);
    await req(`/v1/sessions/${s.session_id}/complete`, { body: {}, token: s.token });
    const cert = (await (await claimBadge(s, "Sponsor Viewer")).json()) as { code: string };
    const v = (await (await req(`/v1/verify/${cert.code}`)).json()) as { state: string; sponsored: { title: string } | null };
    expect(v.state).toBe("valid");
    expect(v.sponsored?.title).toBe("Env course");
    expect(await (await req(`/v1/verify/${cert.code}/badge.svg`)).text()).toContain("Sponsored · Env course");
    await setQuiz({ leads: true, badges: true, sponsors: false });
    expect(((await (await req(`/v1/verify/${cert.code}`)).json()) as { sponsored: unknown }).sponsored).toBeNull();
    expect(await (await req(`/v1/verify/${cert.code}/badge.svg`)).text()).not.toContain("Sponsored");
  });

  it("lists only public, valid badges on the workspace wall", async () => {
    await setQuiz({ leads: true, badges: true, sponsors: false });
    const s = await start("Beginner");
    await answerAll(s);
    await req(`/v1/sessions/${s.session_id}/complete`, { body: {}, token: s.token });
    const cert = (await (await claimBadge(s, "Wall Person")).json()) as { code: string; manage_url: string };
    const wall = async () => ((await (await req("/v1/wall/acme")).json()) as { badges: { code: string }[] }).badges.map((b) => b.code);
    expect(await wall()).not.toContain(cert.code);
    const token = new URLSearchParams(cert.manage_url.split("#")[1]).get("token")!;
    await req(`/v1/certificates/${cert.code}`, { method: "PATCH", body: { visibility: "public" }, token });
    expect(await wall()).toContain(cert.code);
    const byQuiz = (await (await req("/v1/wall/acme?quiz=env-mastery")).json()) as { tenant_name: string; badges: { quiz: string }[] };
    expect(byQuiz.tenant_name).toBe("Acme Tools");
    expect(byQuiz.badges.every((b) => b.quiz === "env-mastery")).toBe(true);
    expect((await req("/v1/wall/nobody-here")).status).toBe(404);
  });

  it("gives double time on request and records it only on the session", async () => {
    const res = await req("/v1/sessions", { body: { quiz: "acme/env-mastery", track: "Beginner", extra_time: true }, ip: `10.4.0.${ipCounter++}` });
    const s = (await res.json()) as Started & { seconds_per_question: number };
    expect(s.seconds_per_question).toBe(180);
    await answerAll(s);
    // 150 s per answer would be over the normal limit but within double time.
    await sql`update sessions set started_at = now() - interval '150 seconds' where id = ${s.session_id}`;
    await sql`update session_answers set answered_at = now() - interval '149 seconds' where session_id = ${s.session_id} and position = 0`;
    const r = (await (await req(`/v1/sessions/${s.session_id}/complete`, { body: {}, token: s.token })).json()) as Record<string, unknown>;
    expect(r).toMatchObject({ flagged: false, can_claim_badge: true });
    const cert = (await (await claimBadge(s, "Slow Reader")).json()) as { code: string };
    const v = (await (await req(`/v1/verify/${cert.code}`)).json()) as Record<string, unknown>;
    expect(JSON.stringify(v)).not.toMatch(/extra|time_factor/i);
    const [row] = await sql`select time_factor from sessions where id = ${s.session_id}`;
    expect(row!.time_factor).toBe(2);
  });

  it("takes a sponsor opt-in only through its own box, for an offer this attempt showed", async () => {
    await setQuiz({ leads: true, badges: true, sponsors: true }, "own");
    await sql`update sponsor_offers set collect_leads = true where id = ${OWN_OFFER}`;
    const s = await start("Beginner");
    await answerAll(s);
    const r = (await (await req(`/v1/sessions/${s.session_id}/complete`, { body: {}, token: s.token })).json()) as { recommendations: { offer_id: string; consent_text: string | null }[] };
    expect(r.recommendations[0]!.consent_text).toMatch(/^Share my email with Acme Academy/);
    // Not shown to this attempt: refused.
    const other = await req(`/v1/sessions/${s.session_id}/sponsor-lead`, { body: { offer_id: MARKET_OFFER, email: "fan@example.com", consent: true }, token: s.token });
    expect(other.status).toBe(403);
    expect((await req(`/v1/sessions/${s.session_id}/sponsor-lead`, { body: { offer_id: OWN_OFFER, email: "fan@example.com" }, token: s.token })).status).toBe(400);
    const ok = await req(`/v1/sessions/${s.session_id}/sponsor-lead`, { body: { offer_id: OWN_OFFER, email: "Fan@Example.com", consent: true }, token: s.token });
    expect(ok.status).toBe(204);
    const [l] = await sql`select email, tenant_id, consent_text from sponsor_leads where offer_id = ${OWN_OFFER}`;
    expect(l).toMatchObject({ email: "fan@example.com", tenant_id: TENANT_ID });
    expect(l!.consent_text).toContain("Acme Academy");
    // The quiz owner's own leads are untouched.
    expect((await sql`select 1 from leads where email = 'fan@example.com'`).length).toBe(0);
    await sql`update sponsor_offers set collect_leads = false where id = ${OWN_OFFER}`;
  });

  it("exports badges with an API key and lists badge walls in the sitemap", async () => {
    const [key] = await sql<{ id: string }[]>`insert into api_keys (tenant_id, name, key_prefix, key_hash)
      values (${TENANT_ID}, 'badges', 'knk_badges', encode(sha256(convert_to('knk_badges_test_key', 'UTF8')), 'hex')) returning id`;
    const res = await req("/v1/badges", { token: "knk_badges_test_key", origin: null });
    expect(res.status).toBe(200);
    const items = ((await res.json()) as { items: { code: string; verify_url: string; email_verified: boolean }[] }).items;
    expect(items.length).toBeGreaterThan(0);
    expect(items[0]!.verify_url).toContain("/verify/kn_");
    await sql`update api_keys set scopes = '{leads:read}' where id = ${key!.id}`;
    expect((await req("/v1/badges", { token: "knk_badges_test_key", origin: null })).status).toBe(401);
    const sm = (await (await req("/v1/sitemap")).json()) as { walls: { tenant: string }[] };
    expect(sm.walls.map((w) => w.tenant)).toContain("acme");
    const pub = (await (await req("/v1/wall/acme")).json()) as { badges: { code: string }[] };
    const v = (await (await req(`/v1/verify/${pub.badges[0]!.code}`)).json()) as { tenant_slug: string };
    expect(v.tenant_slug).toBe("acme");
  });

  it("seeds Kenly's own quizzes: Skills only, marketplace sponsors, playable", async () => {
    const { seedKenly } = await import("../../../scripts/seed-kenly");
    await seedKenly(sql, () => {});
    await seedKenly(sql, () => {}); // running again changes nothing
    // The admin is the source of truth: a re-run never undoes an edit, a retirement or a setting.
    const [edited] = await sql<{ id: string; quiz_id: string }[]>`
      select q.id, q.quiz_id from questions q join quizzes z on z.id = q.quiz_id
      join tenants t on t.id = z.tenant_id where t.slug = 'kenly' and z.slug = 'docker' order by q.external_id limit 2`;
    await sql`update questions set question_text = 'Edited in the admin?' where id = ${edited!.id}`;
    await sql`update questions set status = 'retired' where quiz_id = ${edited!.quiz_id} and id <> ${edited!.id}
      and id = (select id from questions where quiz_id = ${edited!.quiz_id} and id <> ${edited!.id} order by external_id limit 1)`;
    await sql`update quizzes set title = 'Docker (admin title)' where id = ${edited!.quiz_id}`;
    const logs: string[] = [];
    await seedKenly(sql, (l) => logs.push(l));
    const [after] = await sql<{ question_text: string }[]>`select question_text from questions where id = ${edited!.id}`;
    expect(after!.question_text).toBe("Edited in the admin?");
    const [retired] = await sql<{ n: number }[]>`select count(*)::int as n from questions where quiz_id = ${edited!.quiz_id} and status = 'retired'`;
    expect(retired!.n).toBe(1);
    const [title] = await sql<{ title: string }[]>`select title from quizzes where id = ${edited!.quiz_id}`;
    expect(title!.title).toBe("Docker (admin title)");
    expect(logs.find((l) => l.includes("kenly/docker"))).toMatch(/0 new question\(s\) added/);
    // An explicit reset restores the files.
    await seedKenly(sql, () => {}, undefined, true);
    const [reset] = await sql<{ question_text: string }[]>`select question_text from questions where id = ${edited!.id}`;
    expect(reset!.question_text).not.toBe("Edited in the admin?");
    const meta = (await (await req("/v1/quizzes/kenly/git-essentials")).json()) as { modules: Record<string, boolean>; tracks: { questions: number }[]; listed: boolean };
    expect(meta.modules).toEqual({ leads: false, badges: true, sponsors: true });
    expect(meta.tracks.map((t) => t.questions)).toEqual([4, 5, 6]);
    const env2 = (await (await req("/v1/quizzes/kenly/env-and-secrets")).json()) as { tracks: { questions: number }[] };
    expect(env2.tracks.map((t) => t.questions)).toEqual([5, 8, 10]);
    expect(meta.listed).toBe(true);
    // Every pool holds 3 times what an attempt serves (POOL_MULTIPLIER).
    const quizzes = (JSON.parse(readFileSync(new URL("../../../content/kenly-quizzes/quizzes.json", import.meta.url), "utf8")) as {
      quizzes: { config: { beginner: number; expert: number; master: number } }[];
    }).quizzes;
    const [n] = await sql<{ n: number }[]>`select count(*)::int as n from questions q join tenants t on t.id = q.tenant_id where t.slug = 'kenly'`;
    expect(n!.n).toBe(quizzes.reduce((sum, q) => sum + 3 * (q.config.beginner + q.config.expert + q.config.master), 0));
    const res = await req("/v1/sessions", { body: { quiz: "kenly/env-and-secrets", track: "Master" }, origin: null, ip: "10.6.6.6" });
    expect(res.status).toBe(201);
  });
});

describe("hosts (plan 6)", () => {
  const HOST_ID = "00000000-0000-4000-8000-0000000000e1";
  const HOST = "https://evnx.dev";

  beforeAll(async () => {
    await sql`insert into tenants (id, name, slug) values (${HOST_ID}, 'evnx', 'evnx') on conflict do nothing`;
    await sql`insert into products (tenant_id, name, target_url, domain, allowed_origins)
      values (${HOST_ID}, 'evnx', 'https://evnx.dev', 'evnx.dev', array['https://evnx.dev','https://www.evnx.dev','https://docs.evnx.dev'])`;
    // A host may place only listed quizzes (or its own); the next badge is a second listed quiz.
    await sql`update quizzes set directory_status = 'listed' where id = ${QUIZ_ID}`;
    const [next] = await sql<{ id: string }[]>`
      insert into quizzes (tenant_id, product_id, title, slug, status, directory_status)
      select tenant_id, product_id, 'Env Next', 'env-next', 'published', 'listed' from quizzes where id = ${QUIZ_ID}
      returning id`;
    await sql`insert into host_placements (tenant_id, quiz_id, headline, body, cta_type, cta_label, cta_value, next_quiz_ids)
      values (${HOST_ID}, ${QUIZ_ID}, 'Try evnx', 'Validate and scan .env files.', 'command', 'Install',
        'curl -fsSL https://evnx.dev/install.sh | bash', array[${next!.id}]::uuid[])`;
  });

  it("lets a host embed another workspace's quiz from its own domains only", async () => {
    const quiz = "acme/env-mastery";
    expect((await req("/v1/sessions", { body: { quiz, track: "Beginner" }, origin: HOST, ip: "10.9.0.1" })).status).toBe(403);
    expect((await req("/v1/sessions", { body: { quiz, track: "Beginner", host: "evnx" }, origin: "https://evil.example", ip: "10.9.0.2" })).status).toBe(403);
    const res = await req("/v1/sessions", { body: { quiz, track: "Beginner", host: "evnx" }, origin: HOST, ip: "10.9.0.3" });
    expect(res.status).toBe(201);
    expect(((await res.json()) as { host: unknown }).host).toEqual({ name: "evnx", domain: "evnx.dev", return_url: null });
  });

  it("adds the host's card and next badges to the result, and 'taken on' to the signed badge", async () => {
    const res = await req("/v1/sessions", { body: { quiz: "acme/env-mastery", track: "Expert", host: "evnx" }, origin: HOST, ip: "10.9.1.1" });
    const s = (await res.json()) as Started;
    await answerAll(s);
    const done = (await (await req(`/v1/sessions/${s.session_id}/complete`, { body: {}, token: s.token, origin: HOST })).json()) as {
      host: { domain: string; recommendation: { type: string; value: string }; next: { quiz: string }[] };
    };
    expect(done.host.domain).toBe("evnx.dev");
    expect(done.host.recommendation).toMatchObject({ type: "command", value: "curl -fsSL https://evnx.dev/install.sh | bash" });
    expect(done.host.next).toEqual([{ quiz: "acme/env-next", title: "Env Next" }]);

    const issued = await claimBadge(s, "Host Tester", "host-tester@example.com");
    expect(issued.status).toBe(201);
    const { code } = (await issued.json()) as { code: string };
    const view = (await (await req(`/v1/verify/${code}`)).json()) as { state: string; host_domain: string };
    expect(view).toMatchObject({ state: "valid", host_domain: "evnx.dev" });
    expect(await (await req(`/v1/verify/${code}/badge.svg`)).text()).toContain("Kenly · taken on evnx.dev");
    // The domain is signed: changing it makes the badge read as altered.
    await sql`update certificates set host_domain = 'other.dev' where verification_code = ${code}`;
    expect(((await (await req(`/v1/verify/${code}`)).json()) as { state: string }).state).toBe("altered");
    await sql`update certificates set host_domain = 'evnx.dev' where verification_code = ${code}`;

    // Clicks on the host's card are the host's events.
    expect((await req("/v1/beacons", { body: { name: "host_click", session_id: s.session_id, props: { kind: "recommendation" } } })).status).toBe(204);
    const [ev] = await sql`select tenant_id from events where name = 'host_click' and session_id = ${s.session_id}`;
    expect(ev!.tenant_id).toBe(HOST_ID);
    const stats = await sql`select * from host_stats(${HOST_ID}::uuid, 30)`.catch((e) => e as Error);
    expect(stats).toBeInstanceOf(Error); // members only: the service role has no auth.uid()
  });

  it("accepts a hosted-page link only with a return address on the host's domains", async () => {
    const quiz = "acme/env-mastery";
    const ok = await req(`/v1/hosts/evnx?quiz=${quiz}&return=${encodeURIComponent("https://docs.evnx.dev/getting-started")}`);
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ name: "evnx", domain: "docs.evnx.dev", return_url: "https://docs.evnx.dev/getting-started" });
    expect((await req(`/v1/hosts/evnx?quiz=${quiz}&return=${encodeURIComponent("https://evil.example/")}`)).status).toBe(404);
    // A www. site shows the bare domain on the badge.
    const www = await req(`/v1/hosts/evnx?quiz=${quiz}&return=${encodeURIComponent("https://www.evnx.dev/")}`);
    expect(await www.json()).toEqual({ name: "evnx", domain: "evnx.dev", return_url: "https://www.evnx.dev/" });
    expect((await req(`/v1/hosts/nobody?quiz=${quiz}&return=${encodeURIComponent("https://evnx.dev/")}`)).status).toBe(404);

    // Started from kenly.dev's hosted page: the return address decides the domain on the badge.
    const res = await req("/v1/sessions", { body: { quiz, track: "Beginner", host: "evnx", return_url: "https://evnx.dev/docs" }, ip: "10.9.2.1" });
    expect(((await res.json()) as { host: unknown }).host).toEqual({ name: "evnx", domain: "evnx.dev", return_url: "https://evnx.dev/docs" });
    const bad = await req("/v1/sessions", { body: { quiz, track: "Beginner", host: "evnx", return_url: "https://evil.example/" }, ip: "10.9.2.2" });
    expect(((await bad.json()) as { host: unknown }).host).toBeNull();
  });

  it("ignores a paused placement", async () => {
    await sql`update host_placements set status = 'paused' where tenant_id = ${HOST_ID}`;
    try {
      expect((await req("/v1/sessions", { body: { quiz: "acme/env-mastery", track: "Beginner", host: "evnx" }, origin: HOST, ip: "10.9.3.1" })).status).toBe(403);
    } finally {
      await sql`update host_placements set status = 'active' where tenant_id = ${HOST_ID}`;
    }
  });
});
