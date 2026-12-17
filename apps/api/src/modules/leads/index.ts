// Kenly Leads: score-band calls to action, product hooks on missed questions, consented lead
// capture, lead export with API keys and lead.created webhooks.
import { zValidator } from "@hono/zod-validator";
import { LeadBody } from "@kenly/shared";
import { Hono } from "hono";
import type { AppEnv } from "../../env";
import { sha256 } from "../../core/crypto";
import { bearer, conflict, unauthorized } from "../../core/http";
import type { ProductModule } from "../../core/modules";
import { pickCta, type CtaRule } from "../../core/scoring";
import { event, loadSession, requireModule } from "../../core/session";
import { validationHook } from "../../core/validate";
import { enqueue } from "../../core/webhooks";

export const leadsModule: ProductModule = {
  name: "leads",
  enabled: (s) => s.modules.leads,
  async result({ sql, session: s, scorePct }) {
    const rules = await sql<(CtaRule & { body: string | null })[]>`
      select min_score, headline, body, cta_type as type, cta_label as label, cta_value as value
      from cta_rules where quiz_id = ${s.quiz_id}`;
    const cta = pickCta(rules, scorePct);
    // Up to three misses: those with a product hook first, then the rest with their explanations.
    const missed = await sql<{ position: number; text: string; explanation: string | null; product_hook: string | null }[]>`
      select a.position, q.question_text as text, q.explanation, q.product_hook
      from session_answers a join questions q on q.id = a.question_id
      where a.session_id = ${s.id} and not a.is_correct
      order by (q.product_hook is null), a.position limit 3`;
    const [meta] = await sql<{ consent_text: string; tenant_name: string; product_name: string }[]>`
      select t.consent_text, t.name as tenant_name, p.name as product_name
      from tenants t join quizzes q on q.tenant_id = t.id join products p on p.id = q.product_id
      where q.id = ${s.quiz_id}`;
    return {
      cta: cta ? { headline: cta.headline, body: cta.body, type: cta.type, label: cta.label, value: cta.value } : null,
      missed,
      consent_text: meta!.consent_text.replaceAll("{tenant}", meta!.tenant_name).replaceAll("{product}", meta!.product_name),
    };
  },
};

/** Mounted under /v1/sessions. */
export const leadSessionRoutes = new Hono<AppEnv>();
// POST /v1/sessions/:id/lead: opt in with email and explicit consent.
leadSessionRoutes.post("/:id/lead", zValidator("json", LeadBody, validationHook), async (c) => {
  const sql = c.var.sql;
  const s = await loadSession(sql, (c.req.param("id") ?? ""), bearer(c));
  requireModule(s, "leads");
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


/** Mounted at /v1/leads. */
export const leadExportRoutes = new Hono<AppEnv>();
leadExportRoutes.get("/", async (c) => {
  const key = bearer(c);
  if (!key?.startsWith("knk_")) throw unauthorized("API key required");
  const [k] = await c.var.sql<{ id: string; tenant_id: string; scopes: string[] }[]>`
    select id, tenant_id, scopes from api_keys where key_hash = ${await sha256(key)} and revoked_at is null`;
  if (!k || !k.scopes.includes("leads:read")) throw unauthorized("API key is not valid");
  await c.var.sql`update api_keys set last_used_at = now() where id = ${k.id}`;
  const since = c.req.query("since");
  const sinceDate = since && !Number.isNaN(Date.parse(since)) ? new Date(since) : new Date(0);
  const rows = await c.var.sql<{ email: string; name: string | null; consent_text_version: string; consent_at: Date; created_at: Date }[]>`
    select email, name, consent_text_version, consent_at, created_at from leads
    where tenant_id = ${k.tenant_id} and deleted_at is null and created_at >= ${sinceDate} order by created_at limit 5000`;
  return c.json({ items: rows.map((r) => ({ ...r, consent_at: r.consent_at.toISOString(), created_at: r.created_at.toISOString() })) });
});
