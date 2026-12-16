// Admin actions that need server-side secrets or outbound requests. Everything else in the
// admin app goes straight to Supabase under RLS.
import { zValidator } from "@hono/zod-validator";
import { ApiKeyCreateBody } from "@devproof/shared";
import { Hono } from "hono";
import type { Context } from "hono";
import type { AppEnv } from "../env";
import { verifyAdminJwt } from "../lib/auth";
import { randomToken, sha256 } from "../lib/crypto";
import { bearer, forbidden, notFound, unauthorized } from "../lib/http";
import { validationHook } from "../lib/validate";
import { deliverOne } from "../lib/webhooks";

export const admin = new Hono<AppEnv>();

admin.use("*", async (c, next) => {
  c.set("userId", await verifyAdminJwt(c.env, bearer(c)));
  await next();
});

async function requireRole(c: Context<AppEnv>, tenantId: string, roles: string[]) {
  const [m] = await c.var.sql`select 1 from tenant_members where tenant_id = ${tenantId} and user_id = ${c.var.userId!} and role = any(${roles})`;
  if (!m) throw forbidden("You do not have access to this workspace");
}

/** Look for the token in a DNS TXT record (apex or _devproof.<domain>) or a meta tag on the home page. */
export async function checkDomain(f: typeof fetch, domain: string, token: string): Promise<"dns" | "meta" | null> {
  for (const name of [`_devproof.${domain}`, domain]) {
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
    const meta = html.match(/<meta[^>]+name=["']devproof-verification["'][^>]*>/i)?.[0];
    if (meta && meta.includes(token.replace("devproof-verify=", ""))) return "meta";
  } catch { /* unreachable site */ }
  return null;
}

admin.post("/products/:id/verify-domain", async (c) => {
  const [p] = await c.var.sql<{ tenant_id: string; domain: string; domain_token: string; domain_verified_at: Date | null }[]>`
    select tenant_id, domain, domain_token, domain_verified_at from products where id = ${(c.req.param("id") ?? "")}`;
  if (!p) throw notFound("Product not found");
  await requireRole(c, p.tenant_id, ["owner", "admin"]);
  if (p.domain_verified_at) return c.json({ verified: true, method: null, token: p.domain_token });
  const method = await checkDomain(c.var.deps.fetch, p.domain, p.domain_token);
  if (method) {
    await c.var.sql`update products set domain_verified_at = now() where id = ${(c.req.param("id") ?? "")}`;
    await c.var.sql`insert into audit_log (tenant_id, actor, action, target, detail)
      values (${p.tenant_id}, ${c.var.userId!}, 'product.domain_verified', ${p.domain}, ${c.var.sql.json({ method })})`;
  }
  return c.json({ verified: !!method, method, token: p.domain_token });
});

admin.post("/api-keys", zValidator("json", ApiKeyCreateBody, validationHook), async (c) => {
  const { tenant_id, name } = c.req.valid("json");
  await requireRole(c, tenant_id, ["owner", "admin"]);
  const key = randomToken("dpk");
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

// GET /v1/leads with a tenant API key (scope leads:read).
export const apiKeyLeads = new Hono<AppEnv>();
apiKeyLeads.get("/", async (c) => {
  const key = bearer(c);
  if (!key?.startsWith("dpk_")) throw unauthorized("API key required");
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
