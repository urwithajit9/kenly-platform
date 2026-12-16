import type { Sql } from "postgres";
import type { Bindings, Deps } from "../env";
import { hmac } from "./crypto";
import { sendEmail } from "./email";

const BACKOFF_MINUTES = [1, 5, 30, 120, 720];
export const MAX_ATTEMPTS = BACKOFF_MINUTES.length;

export async function signPayload(secret: string, body: string, ts = Math.floor(Date.now() / 1000)) {
  return `t=${ts},v1=${await hmac(secret, `${ts}.${body}`)}`;
}

/** Queue an event for every active endpoint of the tenant that subscribes to it. */
export async function enqueue(sql: Sql, tenantId: string, eventName: string, data: Record<string, unknown>) {
  const payload = { type: eventName, created_at: new Date().toISOString(), data };
  await sql`
    insert into webhook_deliveries (endpoint_id, tenant_id, event_name, payload)
    select id, tenant_id, ${eventName}, ${sql.json(payload as never)}
    from webhook_endpoints where tenant_id = ${tenantId} and active and ${eventName} = any(event_names)`;
}

export async function deliverOne(f: typeof fetch, url: string, secret: string, payload: unknown): Promise<number> {
  const body = JSON.stringify(payload);
  try {
    const res = await f(url, {
      method: "POST",
      headers: { "content-type": "application/json", "DevProof-Signature": await signPayload(secret, body), "user-agent": "DevProof-Webhooks/1" },
      body,
      signal: AbortSignal.timeout(10_000),
    });
    return res.status;
  } catch {
    return 0;
  }
}

/** Send due deliveries; called every minute by the cron handler. */
export async function processDue(env: Bindings, deps: Deps, limit = 25): Promise<{ sent: number; failed: number }> {
  const { sql } = deps;
  const due = await sql<{ id: string; url: string; secret: string; payload: unknown; attempt: number; tenant_id: string }[]>`
    select d.id, e.url, e.secret, d.payload, d.attempt, d.tenant_id
    from webhook_deliveries d join webhook_endpoints e on e.id = d.endpoint_id
    where d.delivered_at is null and d.failed_at is null and d.next_attempt_at <= now()
    order by d.next_attempt_at limit ${limit}`;
  let sent = 0;
  let failed = 0;
  for (const d of due) {
    const status = await deliverOne(deps.fetch, d.url, d.secret, d.payload);
    const attempt = d.attempt + 1;
    if (status >= 200 && status < 300) {
      sent++;
      await sql`update webhook_deliveries set delivered_at = now(), attempt = ${attempt}, last_status = ${status} where id = ${d.id}`;
    } else if (attempt >= MAX_ATTEMPTS) {
      failed++;
      await sql`update webhook_deliveries set failed_at = now(), attempt = ${attempt}, last_status = ${status} where id = ${d.id}`;
      const [owner] = await sql<{ email: string }[]>`
        select u.email from tenant_members m join auth.users u on u.id = m.user_id
        where m.tenant_id = ${d.tenant_id} and m.role = 'owner' limit 1`;
      if (owner?.email) {
        await sendEmail(env, deps, {
          to: owner.email,
          subject: "A DevProof webhook delivery failed",
          text: `We could not deliver a webhook to ${d.url} after ${MAX_ATTEMPTS} attempts (last status ${status || "no response"}). Check the endpoint in Settings.`,
        }).catch(() => {});
      }
    } else {
      await sql`update webhook_deliveries set attempt = ${attempt}, last_status = ${status},
        next_attempt_at = now() + make_interval(mins => ${BACKOFF_MINUTES[attempt - 1]!}) where id = ${d.id}`;
    }
  }
  return { sent, failed };
}
