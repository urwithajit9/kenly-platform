// Validate a question file before uploading it: pnpm tsx scripts/validate-questions.ts questions.md [--tracks 4,5,6]
import { readFileSync } from "node:fs";
import { detectFormat, parseUpload, POOL_MULTIPLIER, DEFAULT_QUIZ_CONFIG } from "../packages/shared/src/index";

const file = process.argv[2];
if (!file) {
  console.error("usage: validate-questions <file.json|file.csv|file.md>");
  process.exit(2);
}
const content = readFileSync(file, "utf8");
const { questions, errors } = parseUpload(content, detectFormat(file, content));
for (const e of errors) console.log(`row ${e.row}: ${e.message}`);
const count = (l: string) => questions.filter((q) => q.level === l).length;
const t = process.argv.indexOf("--tracks");
const sizes = t > 0 ? process.argv[t + 1]!.split(",").map(Number) : [DEFAULT_QUIZ_CONFIG.beginner, DEFAULT_QUIZ_CONFIG.expert, DEFAULT_QUIZ_CONFIG.master];
const need = { Beginner: sizes[0]!, Expert: sizes[1]!, Master: sizes[2]! };
console.log(`\n${questions.length} valid, ${errors.length} with errors`);
for (const [l, n] of Object.entries(need)) console.log(`  ${l.padEnd(8)} ${String(count(l)).padStart(3)} / ${n * POOL_MULTIPLIER} needed to publish`);
process.exit(errors.length ? 1 : 0);
