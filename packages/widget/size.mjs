import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
const BUDGET = 12 * 1024;
const size = gzipSync(readFileSync("dist/widget.bundle.js"), { level: 9 }).length;
console.log(`widget core: ${(size / 1024).toFixed(2)} KB gzipped (budget ${BUDGET / 1024} KB)`);
if (size > BUDGET) {
  console.error("Widget is over its size budget");
  process.exit(1);
}
