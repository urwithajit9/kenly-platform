// Builds dist/widget.js (short-cached loader name) and dist/v1/widget.<hash>.js (immutable).
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { build } from "esbuild";

const out = await build({ entryPoints: ["src/widget.ts"], bundle: true, minify: true, format: "iife", target: "es2020", write: false, legalComments: "none" });
const code = out.outputFiles[0].text;
const hash = createHash("sha256").update(code).digest("hex").slice(0, 10);
mkdirSync("dist/v1", { recursive: true });
writeFileSync(`dist/v1/widget.${hash}.js`, code);
// The loader is tiny and cached for 5 minutes, so fixes roll out quickly while the bundle stays immutable.
writeFileSync("dist/widget.js", `(function(){var s=document.createElement("script");s.src="https://cdn.devproof.dev/v1/widget.${hash}.js";s.async=true;document.head.appendChild(s)})();\n`);
writeFileSync("dist/widget.bundle.js", code);
writeFileSync("dist/manifest.json", JSON.stringify({ file: `v1/widget.${hash}.js` }, null, 2));
console.log(`built v1/widget.${hash}.js (${code.length} bytes)`);
