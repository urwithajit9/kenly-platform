import { describe, expect, it } from "vitest";
import { DEFAULT_QUIZ_CONFIG } from "@kenly/shared";
import { band, draw, median, optionOrder, pickCta, score, shuffle, toOriginal, toShown } from "../src/core/scoring";
import { canonical, newCode, signSnapshot, verifySnapshot, type Snapshot } from "../src/core/cert";
import { checkDisplayName } from "../src/modules/skills/names";
import { base32, clientHash } from "../src/core/crypto";

const cfg = { ...DEFAULT_QUIZ_CONFIG };

describe("scoring", () => {
  it("bands at 60 and 80", () => {
    expect([0, 59, 60, 79, 80, 100].map(band)).toEqual(["<60", "<60", "60-79", "60-79", "80+", "80+"]);
  });
  it("shuffle and draw are permutations without duplicates", () => {
    for (let i = 0; i < 200; i++) {
      const pool = Array.from({ length: 30 }, (_, k) => k);
      const d = draw(pool, 10);
      expect(new Set(d).size).toBe(10);
      expect(d.every((x) => pool.includes(x))).toBe(true);
      expect(shuffle(pool).sort((a, b) => a - b)).toEqual(pool);
    }
  });
  it("option mapping round-trips for every order", () => {
    for (let i = 0; i < 200; i++) {
      const n = 2 + (i % 5);
      const order = optionOrder(n);
      for (let shown = 0; shown < n; shown++) expect(toShown(order, toOriginal(order, shown)!)).toBe(shown);
      expect(toOriginal(order, n)).toBeNull();
    }
  });
  it("scores, passes at the pass mark and flags fast answering", () => {
    const answers = Array.from({ length: 10 }, (_, i) => ({ correct: i < 8, ms: 5000 }));
    expect(score({ answers, total: 10, config: cfg })).toEqual({ score_pct: 80, correct: 8, passed: true, band: "80+", flags: [] });
    const fast = answers.map((a) => ({ ...a, ms: 900 }));
    expect(score({ answers: fast, total: 10, config: cfg, priorFlags: ["cooldown"] }).flags).toEqual(["cooldown", "too_fast"]);
    expect(score({ answers: answers.slice(0, 7), total: 10, config: cfg }).passed).toBe(false);
  });
  it("score is always 0..100 and monotonic in correct answers", () => {
    for (let total = 1; total <= 10; total++) {
      let prev = -1;
      for (let c = 0; c <= total; c++) {
        const r = score({ answers: Array.from({ length: total }, (_, i) => ({ correct: i < c, ms: null })), total, config: cfg });
        expect(r.score_pct).toBeGreaterThanOrEqual(Math.max(prev, 0));
        expect(r.score_pct).toBeLessThanOrEqual(100);
        prev = r.score_pct;
      }
    }
  });
  it("median", () => {
    expect(median([])).toBeNull();
    expect(median([3, 1, 2])).toBe(2);
    expect(median([1, 2, 3, 4])).toBe(3);
  });
  it("picks the highest rule at or below the score", () => {
    const r = (min_score: number) => ({ min_score, headline: String(min_score), body: null, type: "link" as const, label: "x", value: "y" });
    const rules = [r(80), r(0), r(60)];
    expect(pickCta(rules, 59)?.min_score).toBe(0);
    expect(pickCta(rules, 60)?.min_score).toBe(60);
    expect(pickCta(rules, 100)?.min_score).toBe(80);
    expect(pickCta([r(50)], 10)).toBeNull();
  });
});

describe("certificates", () => {
  const snap: Snapshot = {
    verification_code: newCode(), tenant_name: "Acme", product_name: "Env", quiz_title: "Env | Mastery",
    track: "Expert", display_name: "Ada", score_pct: 88, total_questions: 8, issued_at: "2026-12-17T00:00:00Z",
  };
  it("codes match the database pattern", () => {
    for (let i = 0; i < 100; i++) expect(newCode()).toMatch(/^kn_[a-z2-7]{26}$/);
    expect(base32(new Uint8Array([0xff]))).toBe("74");
  });
  it("signs, verifies, detects tampering and supports rotation", async () => {
    const sig = await signSnapshot(snap, "k1:secret-one");
    expect(await verifySnapshot(snap, sig, "k1:secret-one")).toBe(true);
    expect(await verifySnapshot({ ...snap, score_pct: 100 }, sig, "k1:secret-one")).toBe(false);
    expect(await verifySnapshot(snap, sig, "k2:secret-two", "k1:secret-one")).toBe(true);
    expect(await verifySnapshot(snap, sig, "k2:secret-two")).toBe(false);
    expect(canonical(snap)).toContain("Env \\| Mastery");
  });
});

describe("display names", () => {
  it("accepts normal names and normalises spacing", () => {
    expect(checkDisplayName("  Ada   Lovelace ")).toEqual({ ok: true, name: "Ada Lovelace", needsReview: false });
    expect(checkDisplayName("José O'Neil-Smith")).toMatchObject({ ok: true });
    expect(checkDisplayName("김민준")).toMatchObject({ ok: true });
  });
  it("rejects links, email and markup", () => {
    for (const n of ["see https://x.io", "me@x.com", "<script>", "a".repeat(61), "", "visit acme.dev"]) {
      expect(checkDisplayName(n).ok).toBe(false);
    }
  });
  it("sends doubtful names to review", () => {
    expect(checkDisplayName("Kenly Official")).toMatchObject({ ok: true, needsReview: true });
  });
});

describe("client hash", () => {
  it("is stable within a day and changes across days", async () => {
    const d1 = new Date("2026-12-17T01:00:00Z");
    const d2 = new Date("2026-12-18T01:00:00Z");
    expect(await clientHash("s", "1.2.3.4", "ua", d1)).toBe(await clientHash("s", "1.2.3.4", "ua", d1));
    expect(await clientHash("s", "1.2.3.4", "ua", d1)).not.toBe(await clientHash("s", "1.2.3.4", "ua", d2));
  });
});

describe("email templates", () => {
  it("send HTML with a text fallback and escape user-written text", async () => {
    const { badgeCodeEmail, badgeReadyEmail } = await import("../src/core/email-templates");
    const code = badgeCodeEmail({ webOrigin: "https://kenly.dev", code: "069514", track: "Beginner", quizTitle: `<script>x</script> & "Docker"`, minutes: 15 });
    expect(code.subject).toBe("069514 is your Kenly badge code");
    expect(code.text).toContain("069514");
    expect(code.html).toContain(">069514</div>");
    expect(code.html).not.toContain("<script>");
    expect(code.html).toContain("&lt;script&gt;x&lt;/script&gt; &amp; &quot;Docker&quot;");
    const ready = badgeReadyEmail({
      webOrigin: "https://kenly.dev", track: "Expert", quizTitle: "Docker", verifyUrl: "https://kenly.dev/verify/kn_a",
      manageUrl: "https://kenly.dev/badge/manage#code=kn_a&token=t", imageUrl: "https://api.kenly.dev/v1/verify/kn_a/badge.png",
    });
    expect(ready.text).toContain("https://kenly.dev/badge/manage#code=kn_a&token=t");
    expect(ready.html).toContain('href="https://kenly.dev/badge/manage#code=kn_a&amp;token=t"');
    expect(ready.html).toContain('src="https://api.kenly.dev/v1/verify/kn_a/badge.png"');
  });
});

describe("Supabase auth email templates", () => {
  it("keep Supabase's placeholders and the Kenly frame", async () => {
    const { authEmailTemplates } = await import("../src/core/email-templates");
    const t = authEmailTemplates("https://kenly.dev");
    for (const { subject, html } of Object.values(t)) {
      expect(subject).toMatch(/Kenly/);
      expect(html.match(/\{\{ \.ConfirmationURL \}\}/g)?.length).toBe(2);
      expect(html).toContain("https://kenly.dev/icon-192.png");
    }
    expect(t.email_change.html).toContain("{{ .NewEmail }}");
  });
});


describe("generation site check", () => {
  it("allows only the workspace's own hosts (and subdomains), https only; Kenly's own workspace may use any", async () => {
    const { siteAllowed } = await import("../src/routes/admin");
    expect(siteAllowed("https://docs.acme.dev/start", "acme", ["acme.dev"])).toBe(true);
    expect(siteAllowed("https://acme.dev", "acme", ["acme.dev"])).toBe(true);
    expect(siteAllowed("https://evilacme.dev", "acme", ["acme.dev"])).toBe(false);
    expect(siteAllowed("http://acme.dev", "acme", ["acme.dev"])).toBe(false);
    expect(siteAllowed("https://docs.evnx.dev", "kenly", [])).toBe(true);
    expect(siteAllowed("not a url", "kenly", [])).toBe(false);
  });
});
