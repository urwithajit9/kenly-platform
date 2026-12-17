// Admin actions that need server-side secrets or outbound requests. Everything else in the
// admin app goes straight to Supabase under RLS.
import { zValidator } from "@hono/zod-validator";
import { ApiKeyCreateBody } from "@kenly/shared";
import { Hono } from "hono";
import type { Context } from "hono";
import type { AppEnv } from "../env";
import { verifyAdminJwt } from "../core/auth";
import { randomToken, sha256 } from "../core/crypto";
import { bearer, forbidden, notFound, unauthorized } from "../core/http";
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
