import { base32, hmac, randomBytes, safeEqual } from "./crypto";

export interface Snapshot {
  verification_code: string;
  tenant_name: string;
  product_name: string;
  quiz_title: string;
  track: string;
  display_name: string;
  score_pct: number;
  total_questions: number;
  issued_at: string; // ISO
  /** The host's site when a host ran the attempt ("taken on evnx.dev"); signed only when present,
   *  so badges issued before hosts existed keep verifying. */
  host_domain?: string | null;
}

/** kn_ + 26 base32 chars from 128 random bits. */
export function newCode(): string {
  return `kn_${base32(randomBytes(16)).slice(0, 26)}`;
}

export function canonical(s: Snapshot): string {
  return [s.verification_code, s.tenant_name, s.product_name, s.quiz_title, s.track, s.display_name, s.score_pct, s.total_questions, new Date(s.issued_at).toISOString()]
    .concat(s.host_domain ? [`host:${s.host_domain}`] : [])
    .map((v) => String(v).replace(/\|/g, "\\|"))
    .join("|");
}

function parseKeys(current: string, old?: string): Map<string, string> {
  const m = new Map<string, string>();
  for (const part of [current, ...(old ? old.split(",") : [])]) {
    const i = part.indexOf(":");
    if (i > 0) m.set(part.slice(0, i).trim(), part.slice(i + 1).trim());
  }
  return m;
}

export async function signSnapshot(s: Snapshot, current: string): Promise<string> {
  const [kid] = current.split(":");
  const secret = parseKeys(current).get(kid!);
  if (!secret) throw new Error("BADGE_SIGNING_SECRET must look like kid:secret");
  return `${kid}.${await hmac(secret, canonical(s))}`;
}

export async function verifySnapshot(s: Snapshot, signature: string, current: string, old?: string): Promise<boolean> {
  const dot = signature.indexOf(".");
  if (dot < 0) return false;
  const secret = parseKeys(current, old).get(signature.slice(0, dot));
  if (!secret) return false;
  return safeEqual(signature.slice(dot + 1), await hmac(secret, canonical(s)));
}
