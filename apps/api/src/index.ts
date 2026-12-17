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

/** Renders through the Supabase Edge Function (supabase/functions/badge-png). */
function remoteRenderer(url: string, key: string) {
  return async (svg: string): Promise<Uint8Array> => {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "image/svg+xml", "x-kenly-render-key": key },
      body: svg,
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`PNG renderer answered HTTP ${res.status}`);
    return new Uint8Array(await res.arrayBuffer());
  };
}

function imageDeps(env: Bindings): Pick<Deps, "renderPng" | "pngCache"> {
  const bucket = env.BADGE_IMAGES;
  return {
    renderPng: env.PNG_RENDER_URL ? remoteRenderer(env.PNG_RENDER_URL, env.PNG_RENDER_KEY ?? "") : renderPng,
    pngCache: bucket && {
      get: async (key) => {
        const o = await bucket.get(key);
        return o ? new Uint8Array(await o.arrayBuffer()) : null;
      },
      put: async (key, png) => void (await bucket.put(key, png, { httpMetadata: { contentType: "image/png" } })),
    },
  };
}

// A new pool for every request: a Worker may not use a socket opened while serving another request
// ("Cannot perform I/O on behalf of a different request"). Sharing one pool made every other call
// fail. Hyperdrive pools the real database connections, so this costs little.
function depsFor(env: Bindings): Deps {
  const sql = connect(env);
  return { sql, fetch: (...a) => fetch(...a), ...imageDeps(env), end: () => sql.end({ timeout: 5 }) };
}

const app = createApp(depsFor);

export default {
  fetch: (req: Request, env: Bindings, ctx: ExecutionContext) => app.fetch(req, env, ctx),
  async scheduled(event: ScheduledController, env: Bindings, ctx: ExecutionContext) {
    const deps = { sql: connect(env), fetch: (...a: Parameters<typeof fetch>) => fetch(...a), ...imageDeps(env) };
    ctx.waitUntil(
      runCron(event.cron, env, deps)
        .then((r) => console.log(`cron ${event.cron}`, JSON.stringify(r)))
        .finally(() => deps.sql.end()),
    );
  },
};
