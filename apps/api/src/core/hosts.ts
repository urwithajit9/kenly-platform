// Hosts (plan document 6): a workspace that runs a quiz on its own site and adds its own
// recommendation and next badges. Nothing here trusts the browser: a host is accepted only when
// the page's origin, or the hosted page's return address, is one of the host's allowed domains.
import type { HostInfo, HostResult } from "@kenly/shared";
import type { Sql } from "postgres";
import { normaliseOrigin } from "./session";

export interface Host extends HostInfo {
  tenant_id: string;
  placement_id: string;
}

const originOf = (url: string): string | null => {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.hostname === "localhost" || u.hostname === "127.0.0.1" ? u.origin : null;
  } catch {
    return null;
  }
};

/**
 * Resolves `host` for an attempt on `quizId`.
 * - Embedded (dialog, nudge, inline): `pageOrigin` must be one of the host's allowed domains.
 * - Kenly's hosted page (`pageOrigin` is kenly.dev or absent): `returnUrl` must be on one of them.
 * Returns null when the host is unknown, has no active placement for the quiz, or the check fails.
 */
export async function resolveHost(
  sql: Sql,
  o: { slug: string; quizId: string; pageOrigin: string | null; webOrigin: string; returnUrl?: string | null },
): Promise<Host | null> {
  const [h] = await sql<{ tenant_id: string; name: string; placement_id: string; origins: string[] }[]>`
    select t.id as tenant_id, t.name, hp.id as placement_id,
      coalesce((select array_agg(distinct o) from products p, unnest(p.allowed_origins) o where p.tenant_id = t.id), '{}') as origins
    from tenants t join host_placements hp on hp.tenant_id = t.id and hp.quiz_id = ${o.quizId} and hp.status = 'active'
    where t.slug = ${o.slug} and t.status = 'active'`;
  if (!h) return null;
  const allowed = new Set(h.origins.map(normaliseOrigin));
  const onKenly = !o.pageOrigin || normaliseOrigin(o.pageOrigin) === normaliseOrigin(o.webOrigin);
  const ret = o.returnUrl ? originOf(o.returnUrl) : null;
  const returnUrl = ret && allowed.has(ret) ? o.returnUrl! : null;
  let domain: string | null = null;
  if (!onKenly) domain = allowed.has(normaliseOrigin(o.pageOrigin!)) ? new URL(o.pageOrigin!).host : null;
  else if (returnUrl) domain = new URL(returnUrl).host;
  if (!domain) return null;
  // www.evnx.dev and evnx.dev are the same site: the badge says "taken on evnx.dev".
  domain = domain.replace(/^www\./, "");
  return { tenant_id: h.tenant_id, placement_id: h.placement_id, name: h.name, domain, return_url: returnUrl };
}

/** Does `origin` belong to an active host of this quiz? Lets a host embed another workspace's quiz. */
export async function isHostOrigin(sql: Sql, slug: string | undefined, quizId: string, origin: string): Promise<boolean> {
  if (!slug) return false;
  const [r] = await sql<{ ok: boolean }[]>`
    select exists (
      select 1 from tenants t join host_placements hp on hp.tenant_id = t.id and hp.quiz_id = ${quizId} and hp.status = 'active'
        join products p on p.tenant_id = t.id
      where t.slug = ${slug} and t.status = 'active' and ${normaliseOrigin(origin)} = any(p.allowed_origins)
    ) as ok`;
  return !!r?.ok;
}

/** The host's part of a result: its card and up to three next badges (published quizzes only). */
export async function hostResult(sql: Sql, sessionId: string): Promise<HostResult | null> {
  const [h] = await sql<{
    name: string; domain: string; headline: string; body: string | null; cta_type: "link" | "command" | "signup";
    cta_label: string; cta_value: string; next_quiz_ids: string[]; status: string; return_url: string | null;
  }[]>`
    select t.name, s.host_domain as domain, s.host_return_url as return_url, hp.headline, hp.body, hp.cta_type, hp.cta_label, hp.cta_value, hp.next_quiz_ids, hp.status
    from sessions s join tenants t on t.id = s.host_tenant_id
      join host_placements hp on hp.tenant_id = s.host_tenant_id and hp.quiz_id = s.quiz_id
    where s.id = ${sessionId} and s.host_domain is not null`;
  if (!h) return null;
  const next = h.next_quiz_ids.length
    ? await sql<{ quiz: string; title: string }[]>`
        select t.slug || '/' || q.slug as quiz, q.title
        from unnest(${h.next_quiz_ids}::uuid[]) with ordinality as n(id, ord)
          join quizzes q on q.id = n.id and q.status = 'published' join tenants t on t.id = q.tenant_id and t.status = 'active'
        order by n.ord`
    : [];
  return {
    name: h.name,
    domain: h.domain,
    return_url: h.return_url,
    recommendation: h.status === "active" ? { headline: h.headline, body: h.body, type: h.cta_type, label: h.cta_label, value: h.cta_value } : null,
    next: next.map((r) => ({ quiz: r.quiz, title: r.title })),
  };
}
