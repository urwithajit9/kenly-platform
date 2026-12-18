// Server-drawn badge image. Text is drawn into the image, so it cannot inject markup into
// pages; it is still escaped because the SVG is XML.
export interface BadgeData {
  display_name: string;
  quiz_title: string;
  product_name: string;
  tenant_name: string;
  track: string;
  score_pct: number;
  total_questions: number;
  issued_at: string;
  code: string;
  state: "valid" | "revoked";
  email_verified?: boolean;
  /** The site a host ran the attempt on: the header reads "Kenly · taken on evnx.dev". */
  host_domain?: string | null;
  /** Drawn below the card, outside the record, labelled "Sponsored". */
  sponsor?: { title: string; sponsor_name: string } | null;
}

export function escapeXml(s: string): string {
  return s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);
}

function clip(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

export function badgeSvg(b: BadgeData): string {
  const e = (s: string, n: number) => escapeXml(clip(s, n));
  const date = new Date(b.issued_at).toISOString().slice(0, 10);
  const ring = 2 * Math.PI * 86;
  const pct = Math.max(0, Math.min(100, b.score_pct));
  const revoked = b.state === "revoked";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<rect width="1200" height="630" fill="#090D16"/>
<rect x="40" y="40" width="1120" height="550" rx="28" fill="#0F172A" stroke="#1E293B" stroke-width="2"/>
<text x="96" y="130" font-family="sans-serif" font-size="30" fill="#94A3B8">${b.host_domain ? `Kenly · taken on ${e(b.host_domain, 40)}` : b.tenant_name === "Kenly" ? "Kenly" : `Kenly · ${e(b.tenant_name, 40)}`}</text>
<text x="96" y="230" font-family="sans-serif" font-size="64" font-weight="700" fill="#F8FAFC">${e(b.display_name, 28)}</text>
<text x="96" y="300" font-family="sans-serif" font-size="36" fill="#F8FAFC">Passed the ${e(b.track, 10)} track</text>
<text x="96" y="352" font-family="sans-serif" font-size="32" fill="#818CF8">${e(b.quiz_title, 44)}</text>
<text x="96" y="400" font-family="sans-serif" font-size="26" fill="#94A3B8">${e(b.product_name, 40)} · ${b.total_questions} questions · ${date}</text>
<text x="96" y="520" font-family="monospace" font-size="24" fill="#94A3B8">Assessment authored by ${e(b.tenant_name, 30)} · scored on the Kenly server</text>
<text x="96" y="556" font-family="monospace" font-size="22" fill="#475569">${e(b.code, 40)}${b.email_verified ? " · email verified" : ""}</text>
<g transform="translate(960 300)">
<circle r="86" fill="none" stroke="#1E293B" stroke-width="18"/>
<circle r="86" fill="none" stroke="${revoked ? "#F87171" : "#10B981"}" stroke-width="18" stroke-linecap="round"
 stroke-dasharray="${((ring * pct) / 100).toFixed(1)} ${ring.toFixed(1)}" transform="rotate(-90)"/>
<text y="18" text-anchor="middle" font-family="sans-serif" font-size="${pct === 100 ? 44 : 52}" font-weight="700" fill="#F8FAFC">${pct}%</text>
</g>
${b.sponsor && !revoked ? `<text x="600" y="616" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#64748B">Sponsored · ${e(b.sponsor.title, 50)} · ${e(b.sponsor.sponsor_name, 30)}</text>` : ""}
${revoked ? `<text x="960" y="450" text-anchor="middle" font-family="sans-serif" font-size="34" font-weight="700" fill="#F87171">REVOKED</text>` : ""}
</svg>`;
}
