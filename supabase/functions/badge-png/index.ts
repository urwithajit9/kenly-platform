// Supabase Edge Function: renders a badge SVG to PNG for the API Worker.
//
// Workers on Cloudflare's free plan get 10 ms of CPU per request, too little for resvg. Edge
// Functions get 2 s, so the Worker sends the SVG here and stores the PNG in R2: each badge
// image is rendered once. Deploy with `supabase functions deploy badge-png --no-verify-jwt`;
// access is checked with the shared PNG_RENDER_KEY instead of a Supabase JWT.
import { initWasm, Resvg } from "npm:@resvg/resvg-wasm@2.6.2";

const BASE = Deno.env.get("ASSET_BASE") ?? "https://cdn.jsdelivr.net/npm";
// Same files and versions as the Worker bundles; checked by SHA-256 so the CDN can't swap them.
const ASSETS = {
  wasm: ["@resvg/resvg-wasm@2.6.2/index_bg.wasm", "22bf6e9f9a100d972da0411a69c5ba504367fc1fa87b3b64e3f35e53926d2d70"],
  regular: ["dejavu-fonts-ttf@2.37.3/ttf/DejaVuSans.ttf", "7da195a74c55bef988d0d48f9508bd5d849425c1770dba5d7bfc6ce9ed848954"],
  bold: ["dejavu-fonts-ttf@2.37.3/ttf/DejaVuSans-Bold.ttf", "e6476c1b80502924294eed40894c5b18e06c181444ca953e5334262df9c27724"],
  mono: ["dejavu-fonts-ttf@2.37.3/ttf/DejaVuSansMono.ttf", "b4a6c3e4faab8773f4ff761d56451646409f29abedd68f05d38c2df667d3c582"],
} as const;
const MAX_SVG_BYTES = 64 * 1024;

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

async function load([path, sha]: readonly [string, string]): Promise<Uint8Array> {
  const res = await fetch(`${BASE}/${path}`);
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  const bytes = await res.arrayBuffer();
  if (hex(await crypto.subtle.digest("SHA-256", bytes)) !== sha) throw new Error(`${path}: checksum mismatch`);
  return new Uint8Array(bytes);
}

let ready: Promise<Uint8Array[]> | null = null;
function setup(): Promise<Uint8Array[]> {
  ready ??= (async () => {
    const [wasm, ...fonts] = await Promise.all([load(ASSETS.wasm), load(ASSETS.regular), load(ASSETS.bold), load(ASSETS.mono)]);
    await initWasm(wasm);
    return fonts;
  })().catch((e) => {
    ready = null; // retry on the next request
    throw e;
  });
  return ready;
}

/** Constant-time comparison of two strings via their SHA-256 digests. */
async function sameSecret(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(a)), crypto.subtle.digest("SHA-256", enc.encode(b))]);
  const u = new Uint8Array(x), v = new Uint8Array(y);
  let d = 0;
  for (let i = 0; i < u.length; i++) d |= u[i] ^ v[i];
  return d === 0;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("POST an SVG", { status: 405 });
  const key = Deno.env.get("PNG_RENDER_KEY");
  if (!key) return new Response("PNG_RENDER_KEY is not set", { status: 500 });
  if (!(await sameSecret(req.headers.get("x-kenly-render-key") ?? "", key))) return new Response("Forbidden", { status: 403 });

  const svg = await req.text();
  if (svg.length > MAX_SVG_BYTES || !svg.trimStart().startsWith("<svg")) return new Response("Expected an SVG under 64 KB", { status: 400 });

  try {
    const fonts = await setup();
    const png = new Resvg(svg, { font: { fontBuffers: fonts, defaultFontFamily: "DejaVu Sans", loadSystemFonts: false } }).render().asPng();
    return new Response(png, { headers: { "content-type": "image/png" } });
  } catch (e) {
    console.error("render failed", e);
    return new Response("Render failed", { status: 502 });
  }
});
