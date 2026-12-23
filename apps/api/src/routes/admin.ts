// Admin actions that need server-side secrets or outbound requests. Everything else in the
// admin app goes straight to Supabase under RLS.
import { zValidator } from "@hono/zod-validator";
import { ApiKeyCreateBody, CheckUrlBody, GenerateBody, type GenerateJob, GenerateProgress } from "@kenly/shared";
import { Hono } from "hono";
import type { Context } from "hono";
import type { AppEnv } from "../env";
import { verifyAdminJwt } from "../core/auth";
import { randomToken, sha256 } from "../core/crypto";
import { ApiError, bearer, forbidden, notFound, tooMany, unauthorized } from "../core/http";
import { validationHook } from "../core/validate";
import { deliverOne } from "../core/webhooks";

export const admin = new Hono<AppEnv>();

admin.use("*", async (c, next) => {
  c.set("userId", await verifyAdminJwt(c.env, bearer(c)));
  await next();
});

async function requireRole(c: Context<AppEnv>, tenantId: string, roles: string[]) {
  const [m] = await c.var.sql`select 1 from tenant_members where tenant_id = ${tenantId} and user_id = ${c.var.userId!} and role = any(${roles})`;
  if (!m) throw forbidden("You do not have access to this workspace");
}

/** Look for the token in a DNS TXT record (apex or _kenly.<domain>) or a meta tag on the home page. */
export async function checkDomain(f: typeof fetch, domain: string, token: string): Promise<"dns" | "meta" | null> {
  for (const name of [`_kenly.${domain}`, domain]) {
    try {
      const res = await f(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=TXT`, {
        headers: { accept: "application/dns-json" },
      });
      if (res.ok) {
        const data = (await res.json()) as { Answer?: { data: string }[] };
        if (data.Answer?.some((a) => a.data.replace(/"/g, "").trim() === token)) return "dns";
      }
    } catch { /* try the next method */ }
  }
  try {
    const res = await f(`https://${domain}/`, { redirect: "follow", signal: AbortSignal.timeout(8000) });
    const html = (await res.text()).slice(0, 200_000);
    const meta = html.match(/<meta[^>]+name=["']kenly-verification["'][^>]*>/i)?.[0];
    if (meta && meta.includes(token.replace("kenly-verify=", ""))) return "meta";
  } catch { /* unreachable site */ }
  return null;
}

admin.post("/products/:id/verify-domain", async (c) => {
  // ?recheck=1 looks again even when the domain is already proven (after moving DNS hosts, say).
  // A recheck that finds nothing keeps the domain verified: Kenly never un-verifies on its own.
  const recheck = c.req.query("recheck") === "1";
  const [p] = await c.var.sql<{ tenant_id: string; domain: string; domain_token: string; domain_verified_at: Date | null; domain_verify_method: string | null }[]>`
    select tenant_id, domain, domain_token, domain_verified_at, domain_verify_method from products where id = ${(c.req.param("id") ?? "")}`;
  if (!p) throw notFound("Product not found");
  await requireRole(c, p.tenant_id, ["owner", "admin"]);
  const view = (verified_at: Date | null, method: string | null, found_now: boolean | null) => ({
    verified: !!verified_at,
    method,
    token: p.domain_token,
    verified_at: verified_at ? verified_at.toISOString() : null,
    found_now,
  });
  if (p.domain_verified_at && !recheck) return c.json(view(p.domain_verified_at, p.domain_verify_method, null));
  const method = await checkDomain(c.var.deps.fetch, p.domain, p.domain_token);
  if (!method) return c.json(view(p.domain_verified_at, p.domain_verify_method, false));
  const [row] = await c.var.sql<{ domain_verified_at: Date }[]>`
    update products set domain_verified_at = now(), domain_verify_method = ${method}
    where id = ${(c.req.param("id") ?? "")} returning domain_verified_at`;
  await c.var.sql`insert into audit_log (tenant_id, actor, action, target, detail)
    values (${p.tenant_id}, ${c.var.userId!}, ${recheck ? "product.domain_rechecked" : "product.domain_verified"}, ${p.domain}, ${c.var.sql.json({ method })})`;
  return c.json(view(row!.domain_verified_at, method, true));
});

/**
 * Is a product address reachable? A quick check for the Setup form: follows up to 5 redirects,
 * https only, public names only, 8 s timeout. Returns the final address and status, never the page.
 */
admin.post("/check-url", zValidator("json", CheckUrlBody, validationHook), async (c) => {
  const { tenant_id, url } = c.req.valid("json");
  await requireRole(c, tenant_id, ["owner", "admin"]);
  const started = Date.now();
  let current = url;
  for (let hop = 0; hop <= 5; hop++) {
    if (!publicHttps(current)) return c.json({ ok: false, status: null, final_url: current, ms: Date.now() - started, error: "Use a public https:// address" });
    let res: Response;
    try {
      res = await c.var.deps.fetch(current, {
        method: "GET",
        redirect: "manual",
        headers: { "user-agent": "KenlyBot/0.1 (+https://kenly.dev/bot)", accept: "text/html,*/*" },
        signal: AbortSignal.timeout(8000),
      });
    } catch (e) {
      const timeout = e instanceof Error && /timeout|abort/i.test(e.name + e.message);
      return c.json({ ok: false, status: null, final_url: current, ms: Date.now() - started, error: timeout ? "No answer within 8 seconds" : "Could not connect" });
    }
    const loc = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && loc) {
      current = new URL(loc, current).toString();
      continue;
    }
    return c.json({ ok: res.status >= 200 && res.status < 400, status: res.status, final_url: current, ms: Date.now() - started, error: null });
  }
  return c.json({ ok: false, status: null, final_url: current, ms: Date.now() - started, error: "Too many redirects" });
});

/** https, a dotted public-looking host, no IP literals or local names (the fetch itself can't reach private networks from a Worker). */
export function publicHttps(u: string): boolean {
  let x: URL;
  try {
    x = new URL(u);
  } catch {
    return false;
  }
  const h = x.hostname.toLowerCase();
  if (x.protocol !== "https:" || !h.includes(".")) return false;
  if (/^\[|^\d+\.\d+\.\d+\.\d+$/.test(h)) return false;
  return !/(^|\.)(localhost|local|internal|lan|home|test|invalid|example)$/.test(h);
}

admin.post("/api-keys", zValidator("json", ApiKeyCreateBody, validationHook), async (c) => {
  const { tenant_id, name } = c.req.valid("json");
  await requireRole(c, tenant_id, ["owner", "admin"]);
  const key = randomToken("knk");
  const prefix = key.slice(0, 12);
  const [row] = await c.var.sql<{ id: string }[]>`
    insert into api_keys (tenant_id, name, key_prefix, key_hash) values (${tenant_id}, ${name}, ${prefix}, ${await sha256(key)}) returning id`;
  await c.var.sql`insert into audit_log (tenant_id, actor, action, target) values (${tenant_id}, ${c.var.userId!}, 'api_key.create', ${prefix})`;
  return c.json({ id: row!.id, key, prefix }, 201);
});

admin.post("/webhooks/:id/test", async (c) => {
  const [w] = await c.var.sql<{ tenant_id: string; url: string; secret: string }[]>`
    select tenant_id, url, secret from webhook_endpoints where id = ${(c.req.param("id") ?? "")}`;
  if (!w) throw notFound("Webhook not found");
  await requireRole(c, w.tenant_id, ["owner", "admin"]);
  const status = await deliverOne(c.var.deps.fetch, w.url, w.secret, { type: "test", created_at: new Date().toISOString(), data: {} });
  return c.json({ status });
});


// ── Plan 7 phase B: draft questions from a docs site with kenly-qgen ──────────────────────────
export const GENERATE_JOBS_PER_DAY = 5;

/** A workspace may generate only from its own sites; Kenly's own workspace from any public site. */
export function siteAllowed(url: string, slug: string, hosts: string[]): boolean {
  let host: string;
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return false;
    host = u.hostname.toLowerCase();
  } catch {
    return false;
  }
  if (slug === "kenly") return true;
  return hosts.some((h) => host === h || host.endsWith(`.${h}`));
}

/** The quiz's active questions in Kenly Markdown, so kenly-qgen avoids repeating them. */
function existingMarkdown(rows: { level: string; question_text: string; options: string[] }[]): string {
  return rows.map((q, i) => `## [${q.level}] q${i + 1}\n${q.question_text}\n${q.options.map((o) => `- [ ] ${o}`).join("\n")}\n`).join("\n");
}

type JobRow = {
  id: string;
  status: string;
  url: string;
  kind: string;
  created_at: Date;
  finished_at: Date | null;
  markdown: string | null;
  report: unknown;
  error: string | null;
};
const JOB_COLS = "id, status, url, kind, created_at, finished_at, markdown, report, error";

function jobView(j: JobRow, progress: GenerateJob["progress"] = null): GenerateJob {
  return {
    id: j.id,
    status: j.status as GenerateJob["status"],
    url: j.url,
    kind: j.kind as GenerateJob["kind"],
    created_at: j.created_at.toISOString(),
    finished_at: j.finished_at ? j.finished_at.toISOString() : null,
    progress,
    markdown: j.markdown,
    report: (j.report as Record<string, unknown> | null) ?? null,
    error: j.error,
  };
}

admin.post("/quizzes/:id/generate", zValidator("json", GenerateBody, validationHook), async (c) => {
  const { QGEN_API_URL, QGEN_API_TOKEN } = c.env;
  if (!QGEN_API_URL || !QGEN_API_TOKEN) throw new ApiError(503, "not_configured", "Generation is not set up on this server");
  const body = c.req.valid("json");
  const sql = c.var.sql;
  const [q] = await sql<{ id: string; tenant_id: string; slug: string; title: string; tenant_slug: string }[]>`
    select q.id, q.tenant_id, q.slug, q.title, t.slug as tenant_slug
    from quizzes q join tenants t on t.id = q.tenant_id where q.id = ${c.req.param("id") ?? ""}`;
  if (!q) throw notFound("Quiz not found");
  await requireRole(c, q.tenant_id, ["owner", "admin"]);

  const products = await sql<{ domain: string | null; allowed_origins: string[] | null }[]>`
    select domain, allowed_origins from products where tenant_id = ${q.tenant_id}`;
  const hosts = new Set<string>();
  for (const p of products) {
    if (p.domain) hosts.add(p.domain.toLowerCase());
    for (const o of p.allowed_origins ?? []) {
      try { hosts.add(new URL(o).hostname.toLowerCase().replace(/^www\./, "")); } catch { /* skip */ }
    }
  }
  if (!siteAllowed(body.url, q.tenant_slug, [...hosts])) {
    throw forbidden("Generate from your own site: its domain must be one of your workspace's allowed domains");
  }
  const [row] = await sql<{ n: number }[]>`
    select count(*)::int as n from qgen_jobs where tenant_id = ${q.tenant_id} and created_at > now() - interval '24 hours'`;
  if ((row?.n ?? 0) >= GENERATE_JOBS_PER_DAY) throw tooMany(`Up to ${GENERATE_JOBS_PER_DAY} generations a day per workspace`);

  const existing = await sql<{ level: string; question_text: string; options: string[] }[]>`
    select level, question_text, options from questions where quiz_id = ${q.id} and status = 'active' order by created_at limit 500`;
  const res = await c.var.deps.fetch(`${QGEN_API_URL.replace(/\/$/, "")}/jobs`, {
    method: "POST",
    headers: { authorization: `Bearer ${QGEN_API_TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify({
      url: body.url,
      kind: body.kind,
      subject: body.subject || q.title,
      prefix: q.slug.replace(/[^a-z0-9-]/g, "").slice(0, 24) || "gen",
      counts: body.counts,
      products: body.products,
      existing_markdown: existingMarkdown(existing),
      fresh: body.fresh,
    }),
  });
  if (!res.ok) throw new ApiError(502, "upstream", `The generator refused the job (HTTP ${res.status})`);
  const { id } = (await res.json()) as { id: string };
  const [job] = await sql<JobRow[]>`
    insert into qgen_jobs (id, tenant_id, quiz_id, created_by, url, kind)
    values (${id}, ${q.tenant_id}, ${q.id}, ${c.var.userId!}, ${body.url}, ${body.kind})
    returning ${sql.unsafe(JOB_COLS)}`;
  await sql`insert into audit_log (tenant_id, actor, action, target, detail)
    values (${q.tenant_id}, ${c.var.userId!}, 'questions.generate', ${q.id}, ${sql.json({ url: body.url, kind: body.kind, job: id })})`;
  return c.json(jobView(job!), 202);
});

admin.get("/quizzes/:id/generate", async (c) => {
  const sql = c.var.sql;
  const [q] = await sql<{ id: string; tenant_id: string }[]>`select id, tenant_id from quizzes where id = ${c.req.param("id") ?? ""}`;
  if (!q) throw notFound("Quiz not found");
  await requireRole(c, q.tenant_id, ["owner", "admin", "viewer"]);
  const rows = await sql<JobRow[]>`
    select ${sql.unsafe(JOB_COLS.replace("markdown", "null::text as markdown"))} from qgen_jobs
    where quiz_id = ${q.id} order by created_at desc limit 10`;
  // A run stays "running" here until someone asks the generator about it: ask now, for the few that are.
  const jobs = await Promise.all(
    rows.map(async (r, i) => {
      if (r.status !== "running" || i >= REFRESH_IN_LIST) return jobView(r);
      const fresh = await refreshJob(c, r);
      return { ...fresh, markdown: null };
    }),
  );
  return c.json({ jobs });
});

admin.get("/generate/:id", async (c) => {
  const sql = c.var.sql;
  const [job] = await sql<(JobRow & { tenant_id: string })[]>`
    select tenant_id, ${sql.unsafe(JOB_COLS)} from qgen_jobs where id = ${c.req.param("id") ?? ""}`;
  if (!job) throw notFound("No such job");
  await requireRole(c, job.tenant_id, ["owner", "admin", "viewer"]);
  return c.json(await refreshJob(c, job));
});

/** Runs on Modal stop after 3 hours; past this, a run still "running" here will never report back. */
const RUN_LIMIT_MS = (3 * 60 + 15) * 60 * 1000;
const REFRESH_IN_LIST = 3;

/** Asks kenly-qgen about a running job and stores the outcome once it has one. */
async function refreshJob(c: Context<AppEnv>, job: JobRow): Promise<GenerateJob> {
  const { QGEN_API_URL, QGEN_API_TOKEN } = c.env;
  if (job.status !== "running" || !QGEN_API_URL || !QGEN_API_TOKEN) return jobView(job);
  const sql = c.var.sql;
  const finish = async (status: "done" | "failed", r: { markdown?: string; report?: unknown; error?: string }) => {
    // When the run really ended (from its report), not when someone happened to look.
    const reported = (r.report as { finished_at?: unknown } | undefined)?.finished_at;
    const ended = typeof reported === "string" && !Number.isNaN(Date.parse(reported)) ? new Date(reported) : new Date();
    const [row] = await sql<JobRow[]>`
      update qgen_jobs set status = ${status}, markdown = ${r.markdown ?? null},
        report = ${r.report ? sql.json(r.report as never) : null}, error = ${r.error?.slice(0, 500) ?? null}, finished_at = ${ended}
      where id = ${job.id} and status = 'running'
      returning ${sql.unsafe(JOB_COLS)}`;
    return jobView(row ?? job);
  };
  const tooOld = Date.now() - job.created_at.getTime() > RUN_LIMIT_MS;

  let res: Response;
  try {
    res = await c.var.deps.fetch(`${QGEN_API_URL.replace(/\/$/, "")}/jobs/${encodeURIComponent(job.id)}`, {
      headers: { authorization: `Bearer ${QGEN_API_TOKEN}` },
    });
  } catch {
    return jobView(job); // generator unreachable: try again on the next look
  }
  if (res.status === 404) return finish("failed", { error: "The generator no longer has this run's result" });
  if (!res.ok) return tooOld ? finish("failed", { error: "The run didn't report back within 3 hours" }) : jobView(job);
  const r = (await res.json()) as { status: string; markdown?: string; report?: unknown; error?: string; progress?: unknown };
  if (r.status === "running") {
    if (tooOld) return finish("failed", { error: "The run took longer than 3 hours and was stopped" });
    const p = GenerateProgress.safeParse(r.progress);
    return jobView(job, p.success ? p.data : null);
  }
  return finish(r.status === "done" ? "done" : "failed", r);
}
