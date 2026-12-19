// Writes Supabase Auth's email templates (same frame as Kenly's own emails) to supabase/templates/.
// Usage: pnpm auth-emails [https://kenly.dev]
import { writeFileSync } from "node:fs";
import { authEmailTemplates } from "../apps/api/src/core/email-templates";

const origin = process.argv[2] ?? "https://kenly.dev";
const t = authEmailTemplates(origin);
const rows: string[] = [];
for (const [name, { subject, html }] of Object.entries(t)) {
  writeFileSync(`supabase/templates/${name}.html`, html + "\n");
  rows.push(`| ${name} | \`supabase/templates/${name}.html\` | ${subject} |`);
}
console.log(["| Template | File | Subject |", "|---|---|---|", ...rows].join("\n"));
