import { DISPLAY_NAME_RE } from "@devproof/shared";

// Small, deliberately conservative list. Doubtful names go to review rather than being refused.
const REVIEW = ["admin", "official", "devproof", "anthropic", "nazi", "hitler", "fuck", "shit", "cunt", "nigg", "fag", "rape", "porn", "sex"];

export type NameCheck = { ok: false; reason: string } | { ok: true; name: string; needsReview: boolean };

export function checkDisplayName(input: string): NameCheck {
  const name = input.normalize("NFKC").trim().replace(/\s+/g, " ");
  if (!name) return { ok: false, reason: "Enter a name" };
  if (name.length > 60) return { ok: false, reason: "Use 60 characters or fewer" };
  if (/https?:|www\.|@|\.(com|dev|io|net|org)\b/i.test(name)) return { ok: false, reason: "Names cannot contain links or email addresses" };
  if (!DISPLAY_NAME_RE.test(name)) return { ok: false, reason: "Use letters, digits, spaces and . - ' only" };
  const flat = name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  return { ok: true, name, needsReview: REVIEW.some((w) => flat.includes(w)) };
}

export const PLACEHOLDER_NAME = "Verified developer";
