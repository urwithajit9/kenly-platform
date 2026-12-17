// Sponsored recommendations (Kenly Skills, plan document 5). An offer can come from the quiz's own
// workspace or from Kenly's marketplace, as the quiz's sponsor_sources allows. Rules that hold
// everywhere: every placement is labelled "Sponsored", offers never change score, flags or badge
// eligibility, and sponsors get only aggregate counts. Clicks go through /v1/r/:offer.
import { LIMITS, SponsorLeadBody, type Band, type Placement, type Recommendation, type Track } from "@kenly/shared";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import type { Sql } from "postgres";
import type { AppEnv, Bindings } from "../../env";
import { hmac, safeEqual } from "../../core/crypto";
import { bearer, conflict, forbidden, notFound, tooMany } from "../../core/http";
import { validationHook } from "../../core/validate";
import { enqueue } from "../../core/webhooks";
import type { ProductModule } from "../../core/modules";
import { allow } from "../../core/ratelimit";
import { event, loadSession } from "../../core/session";

export interface MatchInput {
  tenantId: string;
  quizId: string;
  placement: Placement;
  track?: Track;
  band?: Band;
  /** Topics of the questions the person missed: these weigh most. */
  missedTopics?: string[];
  /** Topics of every question served, or of the whole quiz. */
  topics?: string[];
  limit?: number;
}

interface OfferRow {
  id: string;
  tenant_id: string | null;
  sponsor_name: string;
  title: string;
  body: string | null;
  cta_label: string;
  url: string;
  topics: string[];
  collect_leads: boolean;
}

/** Score offers: missed topics count twice, other topics once, untagged offers a little. Own offers win ties. */
export function rank(offers: OfferRow[], missed: string[], topics: string[]): OfferRow[] {
  const m = new Set(missed);
  const t = new Set(topics);
  const score = (o: OfferRow) =>
    o.topics.length === 0 ? 0.5 : o.topics.reduce((n, x) => n + (m.has(x) ? 2 : 0) + (t.has(x) ? 1 : 0), 0);
  return offers
    .map((o) => ({ o, s: score(o) + (o.tenant_id ? 0.25 : 0) + Math.random() * 0.01 }))
    .filter(({ o, s }) => o.topics.length === 0 || s >= 1)
    .sort((a, b) => b.s - a.s)
    .map(({ o }) => o);
}

/** Eligible offers for a quiz and placement, best first. Returns [] when the quiz has sponsors off. */
export async function matchOffers(sql: Sql, input: MatchInput): Promise<OfferRow[]> {
  const [quiz] = await sql<{ sources: string; on: boolean }[]>`
    select sponsor_sources as sources, (quiz_effective_modules(id) ->> 'sponsors')::boolean as on
    from quizzes where id = ${input.quizId}`;
  if (!quiz?.on) return [];
  const own = quiz.sources !== "marketplace";
  const market = quiz.sources !== "own";
  const offers = await sql<OfferRow[]>`
    select o.id, o.tenant_id, s.name as sponsor_name, o.title, o.body, o.cta_label, o.url, o.topics, o.collect_leads
    from sponsor_offers o join sponsors s on s.id = o.sponsor_id
    where o.status = 'active' and s.status = 'active'
      and ${input.placement} = any(o.placements)
      and (o.starts_at is null or o.starts_at <= now()) and (o.ends_at is null or o.ends_at > now())
      and ((${own} and o.tenant_id = ${input.tenantId}) or (${market} and o.tenant_id is null))
      and (cardinality(o.tracks) = 0 or ${input.track ?? null}::text is null or ${input.track ?? null}::text = any(o.tracks))
      and (cardinality(o.bands) = 0 or ${input.band ?? null}::text is null or ${input.band ?? null}::text = any(o.bands))
    limit 200`;
  return rank(offers, input.missedTopics ?? [], input.topics ?? []).slice(0, input.limit ?? 1);
}

async function clickToken(env: Bindings, offer: string, tenant: string, placement: string) {
  return `${tenant}.${(await hmac(env.BADGE_SIGNING_SECRET, `click:${offer}:${tenant}:${placement}`)).slice(0, 24)}`;
}

/** Public shape of an offer, with a signed click link that attributes the click to the workspace. */
export async function toRecommendation(env: Bindings, o: OfferRow, tenantId: string, placement: Placement): Promise<Recommendation> {
  const t = await clickToken(env, o.id, tenantId, placement);
  return {
    offer_id: o.id,
    sponsor_name: o.sponsor_name,
    title: o.title,
    body: o.body,
    cta_label: o.cta_label,
    click_url: `${env.API_ORIGIN}/v1/r/${o.id}?p=${placement}&t=${encodeURIComponent(t)}`,
    // Opt-ins are offered only on the result screen, where the person has just finished the quiz.
    consent_text: o.collect_leads && placement === "result" ? sponsorConsent(o.sponsor_name, o.title) : null,
  };
}

/** The exact wording of the sponsor opt-in box; stored with each opt-in. */
export function sponsorConsent(sponsor: string, title: string) {
  return `Share my email with ${sponsor} so they can contact me about "${title}". This is separate from the quiz owner and from Kenly.`;
}

/** Count impressions for what was shown. */
export async function countImpressions(sql: Sql, tenantId: string, quizId: string | null, sessionId: string | null, placement: Placement, offers: { id: string }[]) {
  for (const o of offers) {
    await sql`select sponsor_count(${o.id}, ${tenantId}, ${placement}, false)`;
    await event(sql, tenantId, quizId, sessionId, "sponsor_impression", { offer_id: o.id, placement });
  }
}

/** Topics of the questions served in a session, split into missed and all. */
export async function sessionTopics(sql: Sql, sessionId: string): Promise<{ missed: string[]; all: string[] }> {
  const rows = await sql<{ topics: string[]; is_correct: boolean }[]>`
    select q.topics, a.is_correct from session_answers a join questions q on q.id = a.question_id where a.session_id = ${sessionId}`;
  return {
    missed: [...new Set(rows.filter((r) => !r.is_correct).flatMap((r) => r.topics))],
    all: [...new Set(rows.flatMap((r) => r.topics))],
  };
}

export const sponsorsModule: ProductModule = {
    name: "sponsors",
    enabled: (s) => s.modules.sponsors,
    async result({ sql, env, session: s, scorePct }) {
      const topics = await sessionTopics(sql, s.id);
      const band: Band = scorePct >= 80 ? "80+" : scorePct >= 60 ? "60-79" : "<60";
      const offers = await matchOffers(sql, {
        tenantId: s.tenant_id, quizId: s.quiz_id, placement: "result", track: s.track, band,
        missedTopics: topics.missed, topics: topics.all, limit: 1,
      });
      return { recommendations: await Promise.all(offers.map((o) => toRecommendation(env, o, s.tenant_id, "result"))) };
    },
};

/** Mounted under /v1. GET /v1/r/:offer?p=placement&t=token */
export const sponsorRoutes = new Hono<AppEnv>();

sponsorRoutes.get("/r/:offer", async (c) => {
  const sql = c.var.sql;
  const offer = c.req.param("offer") ?? "";
  const placement = c.req.query("p") ?? "";
  const token = c.req.query("t") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(offer) || !["result", "verify", "badge_image"].includes(placement)) throw notFound("Unknown offer");
  const [o] = await sql<{ url: string }[]>`
    select o.url from sponsor_offers o join sponsors s on s.id = o.sponsor_id
    where o.id = ${offer} and o.status = 'active' and s.status = 'active'`;
  if (!o) throw notFound("This offer has ended");
  const tenant = token.split(".")[0] ?? "";
  const valid = /^[0-9a-f-]{36}$/i.test(tenant) && safeEqual(token, await clickToken(c.env, offer, tenant, placement));
  // Count at most one click per client, offer and hour; never pass anything about the person on.
  if (valid && (await allow(c.env, `click:${offer}:${c.var.clientHash}`, LIMITS.sponsorClicksPerClientPerHour, 3_600_000))) {
    await sql`select sponsor_count(${offer}, ${tenant}, ${placement}, true)`;
    await event(sql, tenant, null, null, "sponsor_click", { offer_id: offer, placement });
    await enqueue(sql, tenant, "sponsor.click", { offer_id: offer, placement });
  }
  c.header("referrer-policy", "no-referrer");
  c.header("cache-control", "no-store");
  return c.redirect(o.url, 302);
});

/** Mounted under /v1/sessions. POST /v1/sessions/:id/sponsor-lead */
export const sponsorSessionRoutes = new Hono<AppEnv>();

sponsorSessionRoutes.post("/:id/sponsor-lead", zValidator("json", SponsorLeadBody, validationHook), async (c) => {
  const sql = c.var.sql;
  const s = await loadSession(sql, c.req.param("id") ?? "", bearer(c));
  if (s.status !== "completed" && s.status !== "flagged") throw conflict("Finish the quiz first", "not_completed");
  if (!(await allow(c.env, `sponsor-lead:${s.id}`, 3))) throw tooMany();
  const { offer_id, email } = c.req.valid("json");
  // Only an offer this attempt actually showed, that still collects opt-ins.
  const [o] = await sql<{ tenant_id: string | null; sponsor_name: string; title: string }[]>`
    select o.tenant_id, sp.name as sponsor_name, o.title from sponsor_offers o join sponsors sp on sp.id = o.sponsor_id
    where o.id = ${offer_id} and o.collect_leads and o.status = 'active' and sp.status = 'active'
      and exists (select 1 from events e where e.session_id = ${s.id} and e.name = 'sponsor_impression' and e.props ->> 'offer_id' = ${offer_id})`;
  if (!o) throw forbidden("This offer is not taking sign-ups here", "offer_not_collecting");
  const addr = email.trim().toLowerCase();
  const inserted = await sql`
    insert into sponsor_leads (offer_id, tenant_id, shown_tenant_id, session_id, email, consent_text)
    values (${offer_id}, ${o.tenant_id}, ${s.tenant_id}, ${s.id}, ${addr}, ${sponsorConsent(o.sponsor_name, o.title)})
    on conflict (offer_id, email) do update set deleted_at = null returning 1`;
  if (inserted.length) {
    await event(sql, s.tenant_id, s.quiz_id, s.id, "sponsor_lead", { offer_id });
    if (o.tenant_id) await enqueue(sql, o.tenant_id, "sponsor_lead.created", { offer_id, email: addr });
  }
  return c.body(null, 204);
});
