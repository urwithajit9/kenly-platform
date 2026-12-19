import { Hono } from "hono";
import { cors } from "hono/cors";
import postgres from "postgres";
import type { AppEnv, Bindings, Deps } from "./env";
import { clientHash } from "./core/crypto";
import { errorResponse } from "./core/http";
import { leadExportRoutes, leadSessionRoutes } from "./modules/leads";
import { badgeRoutes, skillSessionRoutes } from "./modules/skills";
import { sponsorRoutes, sponsorSessionRoutes } from "./modules/sponsors";
import { admin } from "./routes/admin";
import { pub } from "./routes/public";
import { sessions } from "./routes/sessions";

export function connect(env: Bindings) {
  const url = env.HYPERDRIVE?.connectionString ?? env.DATABASE_URL;
  if (!url) throw new Error("No database configured: bind HYPERDRIVE or set DATABASE_URL");
  return postgres(url, { max: 5, prepare: true, idle_timeout: 5 });
}

/** makeDeps lets tests share one pool; the Worker creates a pool per request (Hyperdrive pools for us)
 *  and sets deps.end so it is closed after the response. */
export function createApp(makeDeps: (env: Bindings) => Deps) {
  const app = new Hono<AppEnv>();

  app.use("*", async (c, next) => {
    const deps = makeDeps(c.env);
    c.set("deps", deps);
    c.set("sql", deps.sql);
    const ip = c.req.header("cf-connecting-ip") ?? c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? "0.0.0.0";
    try {
      c.set("clientHash", await clientHash(c.env.CLIENT_HASH_SECRET, ip, c.req.header("user-agent") ?? ""));
      await next();
      c.header("x-content-type-options", "nosniff");
      c.header("strict-transport-security", "max-age=31536000; includeSubDomains");
      c.header("referrer-policy", "no-referrer");
    } finally {
      // Workers can't reuse a socket opened by another request, so each request gets its own pool
      // (Hyperdrive keeps the real connections warm) and closes it once the response is sent.
      if (deps.end) {
        const closing = deps.end().catch(() => {});
        try {
          c.executionCtx.waitUntil(closing);
        } catch {
          await closing;
        }
      }
    }
  });

  // No cookies anywhere, so any origin may call the API; embed origins are enforced at session start.
  app.use("/v1/*", cors({ origin: (o) => o || "*", allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"], allowHeaders: ["content-type", "authorization"], maxAge: 86400 }));

  app.get("/health", async (c) => {
    await c.var.sql`select 1`;
    return c.json({ ok: true });
  });
  // Kenly Core
  app.route("/v1/sessions", sessions);
  app.route("/v1/admin", admin);
  app.route("/v1", pub);
  // Product modules (plan document 5)
  app.route("/v1/sessions", leadSessionRoutes);
  app.route("/v1/leads", leadExportRoutes);
  app.route("/v1/sessions", skillSessionRoutes);
  app.route("/v1", badgeRoutes);
  app.route("/v1", sponsorRoutes);
  app.route("/v1/sessions", sponsorSessionRoutes);
  app.notFound((c) => c.json({ error: { code: "not_found", message: "Not found" } }, 404));
  app.onError((err, c) => errorResponse(c, err));
  return app;
}
