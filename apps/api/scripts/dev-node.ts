// Run the API on Node for local development and end-to-end tests, without wrangler:
//   DATABASE_URL=postgres://postgres@127.0.0.1:54322/postgres pnpm --filter @devproof/api dev:node
// It also serves the widget bundle at /widget.js so the web app can load it locally.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { serve } from "@hono/node-server";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import { Hono } from "hono";
import { connect, createApp } from "../src/app";
import type { Bindings, Deps } from "../src/env";
import { runCron } from "../src/jobs";

const require = createRequire(import.meta.url);
const env: Bindings = {
  DATABASE_URL: process.env.DATABASE_URL ?? "postgres://postgres@127.0.0.1:54322/postgres",
  SUPABASE_URL: process.env.SUPABASE_URL ?? "http://127.0.0.1:54321",
  SUPABASE_JWT_SECRET: process.env.SUPABASE_JWT_SECRET,
  BADGE_SIGNING_SECRET: process.env.BADGE_SIGNING_SECRET ?? "k1:local-badge-secret",
  CLIENT_HASH_SECRET: process.env.CLIENT_HASH_SECRET ?? "local-client-secret",
  WEB_ORIGIN: process.env.WEB_ORIGIN ?? "http://localhost:8080",
  API_ORIGIN: process.env.API_ORIGIN ?? "http://localhost:8787",
};

await initWasm(readFileSync(require.resolve("@resvg/resvg-wasm/index_bg.wasm")));
const fonts = ["DejaVuSans.ttf", "DejaVuSans-Bold.ttf", "DejaVuSansMono.ttf"].map((f) => readFileSync(require.resolve(`dejavu-fonts-ttf/ttf/${f}`)));
const deps: Deps = {
  sql: connect(env),
  fetch: (...a) => fetch(...a),
  renderPng: async (svg) => new Resvg(svg, { font: { fontBuffers: fonts, loadSystemFonts: false, defaultFontFamily: "DejaVu Sans" } }).render().asPng(),
};

const root = new Hono();
root.get("/widget.js", (c) => {
  const file = new URL("../../../packages/widget/dist/widget.bundle.js", import.meta.url);
  return c.body(readFileSync(file, "utf8"), 200, { "content-type": "text/javascript", "access-control-allow-origin": "*", "cache-control": "no-store" });
});
root.route("/", createApp(() => deps));
const port = Number(process.env.PORT ?? 8787);
serve({ fetch: (req) => root.fetch(req, env), port });
setInterval(() => void runCron("* * * * *", env, deps).catch(() => {}), 60_000);
console.log(`DevProof API on http://localhost:${port}`);
