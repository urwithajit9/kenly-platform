// Kenly staff moderation. Connects with a privileged database URL (never shipped anywhere).
//   MODERATION_DATABASE_URL=postgres://... pnpm moderate <command>
import postgres from "postgres";

const HELP = `Usage: pnpm moderate <command>

  summary                              Counts for the weekly pass
  listings                             Quizzes waiting for a directory decision
  list <tenant/quiz> [note]            Approve a listing (domain must be verified)
  reject <tenant/quiz> [note]          Reject a listing
  unlist <tenant/quiz> [note]          Take a listed quiz out of the directory
  names                                Badge names waiting for review
  approve-name <code>                  Show the chosen name
  reject-name <code>                   Show "Verified developer" instead
  reports [days]                       Badge reports (default 7 days)
  revoke <code> <reason>               Revoke a badge
  ceiling <tenant> <sessions>          Set a tenant's monthly session ceiling
  offers                               Marketplace sponsors and offers waiting for review
  approve-offer <id> | pause-offer <id> | reject-offer <id>
  sponsor-leads <offer-id>             Opt-in emails for a marketplace offer (CSV)
  suspend <tenant> | unsuspend <tenant>`;

function ref(s: string | undefined): [string, string] {
  const m = s?.match(/^([a-z0-9-]+)\/([a-z0-9-]+)$/);
  if (!m) throw new Error("expected tenant/quiz, e.g. acme/env-mastery");
  return [m[1]!, m[2]!];
}

export async function run(sql: postgres.Sql, argv: string[], out: (s: string) => void = console.log): Promise<void> {
  const [cmd, a, ...rest] = argv;
  const b = rest.join(" ") || null;
  const table = (rows: readonly Record<string, unknown>[]) => (rows.length ? console.table(rows) : out("Nothing to review."));
  switch (cmd) {
    case "summary": {
      const [r] = await sql`select
        (select count(*)::int from mod_pending_listings()) as listings,
        (select count(*)::int from mod_pending_names()) as names,
        (select count(*)::int from mod_reports(7)) as reports_7d`;
      out(`Pending listings: ${r!.listings} · names to review: ${r!.names} · reports in 7 days: ${r!.reports_7d}`);
      return;
    }
    case "listings":
      return table(await sql`select tenant || '/' || quiz as quiz, title, product, domain, domain_verified, published_at from mod_pending_listings()`);
    case "list":
    case "reject":
    case "unlist": {
      const [t, q] = ref(a);
      const decision = cmd === "list" ? "listed" : cmd === "reject" ? "rejected" : "unlisted";
      await sql`select mod_set_listing(${t}, ${q}, ${decision}, ${b})`;
      return out(`${t}/${q}: ${decision}`);
    }
    case "names":
      return table(await sql`select * from mod_pending_names()`);
    case "approve-name":
    case "reject-name":
      if (!a) throw new Error("badge code required");
      await sql`select mod_set_name(${a}, ${cmd === "approve-name"})`;
      return out(`${a}: name ${cmd === "approve-name" ? "approved" : "rejected"}`);
    case "offers":
      return table(await sql`select * from mod_sponsor_queue()`);
    case "approve-offer":
    case "pause-offer":
    case "reject-offer": {
      if (!a) throw new Error("expected an offer id");
      const status = ({ "approve-offer": "active", "pause-offer": "paused", "reject-offer": "rejected" } as const)[cmd];
      await sql`select mod_set_offer_status(${a}, ${status})`;
      return out(`Offer ${a} is now ${status}.`);
    }
    case "sponsor-leads": {
      if (!a) throw new Error("expected an offer id");
      const rows = await sql<{ email: string; consent_text: string; created_at: Date }[]>`select * from mod_sponsor_leads(${a})`;
      out("email,created_at,consent_text");
      for (const r of rows) out(`${r.email},${r.created_at.toISOString()},"${r.consent_text.replace(/"/g, '""')}"`);
      return;
    }
    case "reports":
      return table(await sql`select * from mod_reports(${Number(a ?? 7)})`);
    case "revoke":
      if (!a || !b) throw new Error("usage: revoke <code> <reason>");
      await sql`select mod_revoke(${a}, ${b})`;
      return out(`${a}: revoked (cached pages expire within an hour, images within a day)`);
    case "ceiling": {
      const n = Number(rest[0]);
      if (!a || !Number.isInteger(n) || n <= 0) throw new Error("usage: ceiling <tenant> <sessions>");
      await sql`select mod_set_ceiling(${a}, ${n})`;
      return out(`${a}: ceiling ${n} sessions/month`);
    }
    case "suspend":
    case "unsuspend":
      if (!a) throw new Error("tenant slug required");
      await sql`select mod_set_tenant_status(${a}, ${cmd === "suspend" ? "suspended" : "active"})`;
      return out(`${a}: ${cmd === "suspend" ? "suspended (its quizzes stop serving)" : "active"}`);
    default:
      out(HELP);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const url = process.env.MODERATION_DATABASE_URL;
  if (!url) {
    console.error("Set MODERATION_DATABASE_URL to a privileged connection string.");
    process.exit(2);
  }
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  run(sql, process.argv.slice(2))
    .catch((e: Error) => {
      console.error(`Error: ${e.message}`);
      process.exitCode = 1;
    })
    .finally(() => sql.end());
}
