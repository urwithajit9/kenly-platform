import { LIMITS } from "@kenly/shared";
import type { Bindings, Deps } from "../env";
import { sendEmail } from "../core/email";
import { processDue } from "../core/webhooks";

export const CRONS = { everyMinute: "* * * * *", hourly: "0 * * * *", daily: "15 3 * * *" } as const;

/** Email owners once per month when a tenant passes 80% of its abuse ceiling. */
export async function ceilingWarnings(env: Bindings, deps: Deps) {
  const { sql } = deps;
  const month = new Date().toISOString().slice(0, 7);
  const rows = await sql<{ id: string; name: string; ceiling: number; used: number; email: string | null }[]>`
    select t.id, t.name, coalesce(t.session_ceiling, ${LIMITS.defaultMonthlySessionCeiling}) as ceiling,
      tenant_month_sessions(t.id) as used,
      (select u.email from tenant_members m join auth.users u on u.id = m.user_id where m.tenant_id = t.id and m.role = 'owner' limit 1) as email
    from tenants t where t.status = 'active'`;
  let sent = 0;
  for (const r of rows) {
    if (r.used < r.ceiling * LIMITS.ceilingWarnAt || !r.email) continue;
    const level = r.used >= r.ceiling ? "reached" : "near";
    const target = `${month}:${level}`;
    const [already] = await sql`select 1 from audit_log where tenant_id = ${r.id} and action = 'ceiling.warn' and target = ${target}`;
    if (already) continue;
    await sendEmail(env, deps, {
      to: r.email,
      subject: level === "reached" ? `${r.name} reached its monthly Kenly limit` : `${r.name} is close to its monthly Kenly limit`,
      text: `${r.name} has started ${r.used} of ${r.ceiling} quiz sessions this month. Kenly is free; the limit only protects the service from abuse. Reply to this email if your traffic is genuine and we will raise it.`,
    });
    await sql`insert into audit_log (tenant_id, action, target) values (${r.id}, 'ceiling.warn', ${target})`;
    sent++;
  }
  return sent;
}

export async function runCron(cron: string, env: Bindings, deps: Deps) {
  const { sql } = deps;
  if (cron === CRONS.everyMinute) return processDue(env, deps);
  if (cron === CRONS.hourly) {
    const [row] = await sql<{ n: number }[]>`select job_expire_sessions() as n`;
    const n = row?.n ?? 0;
    await sql`select job_rollups()`;
    return { expired: n };
  }
  if (cron === CRONS.daily) {
    const [row] = await sql<{ r: unknown }[]>`select job_retention() as r`;
    const r = row?.r;
    // Unused badge codes hold an email address: drop them a day after they expire.
    await sql`delete from badge_claims where expires_at < now() - interval '1 day'`;
    await sql`delete from sponsor_leads where deleted_at < now() - interval '7 days'`;
    const warned = await ceilingWarnings(env, deps);
    return { retention: r, warned };
  }
  return null;
}
