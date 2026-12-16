// Cloudflare Worker entry: HTTP API plus cron triggers.
import { initWasm, Resvg } from "@resvg/resvg-wasm";
// Bundled as modules by wrangler (see [[rules]] in wrangler.toml).
import resvgWasm from "@resvg/resvg-wasm/index_bg.wasm";
import fontRegular from "dejavu-fonts-ttf/ttf/DejaVuSans.ttf";
import fontBold from "dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf";
import fontMono from "dejavu-fonts-ttf/ttf/DejaVuSansMono.ttf";
import { connect, createApp } from "./app";
import type { Bindings, Deps } from "./env";
import { runCron } from "./jobs";

let wasmReady: Promise<void> | null = null;
async function renderPng(svg: string): Promise<Uint8Array> {
  wasmReady ??= initWasm(resvgWasm as WebAssembly.Module);
  await wasmReady;
  const fonts = [fontRegular, fontBold, fontMono].map((f) => new Uint8Array(f as ArrayBuffer));
  return new Resvg(svg, { font: { fontBuffers: fonts, defaultFontFamily: "DejaVu Sans", loadSystemFonts: false } }).render().asPng();
}

const pools = new WeakMap<object, Deps>();
function depsFor(env: Bindings): Deps {
  let d = pools.get(env);
  if (!d) pools.set(env, (d = { sql: connect(env), fetch: (...a) => fetch(...a), renderPng }));
  return d;
}

const app = createApp(depsFor);

export default {
  fetch: (req: Request, env: Bindings, ctx: ExecutionContext) => app.fetch(req, env, ctx),
  async scheduled(event: ScheduledController, env: Bindings, ctx: ExecutionContext) {
    const deps = { sql: connect(env), fetch: (...a: Parameters<typeof fetch>) => fetch(...a), renderPng };
    ctx.waitUntil(
      runCron(event.cron, env, deps)
        .then((r) => console.log(`cron ${event.cron}`, JSON.stringify(r)))
        .finally(() => deps.sql.end()),
    );
  },
};
