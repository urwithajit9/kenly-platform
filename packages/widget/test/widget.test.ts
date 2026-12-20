import { beforeEach, describe, expect, it, vi } from "vitest";
import { buttonFill, flagHtml, nudgeAllowed, nudgeSnooze } from "../src/widget";

const meta = { tenant: "acme", tenant_name: "Acme", quiz: "env", title: "Env <Mastery>", description: null, product_name: "Env", product_url: "https://x", brand_color: "#4F46E5", logo_url: null, tracks: [{ track: "Beginner", questions: 2 }], pass_mark: 80, turnstile_site_key: null, listed: true };
const start = { session_id: "11111111-1111-4111-8111-111111111111", token: "kns_x", expires_at: "", total: 2, questions: [
  { position: 0, id: "a", text: "Q one?", options: ["<b>x</b>", "y"] },
  { position: 1, id: "b", text: "Q two?", options: ["p", "q"] },
] };
const complete = { score_pct: 100, correct: 2, total: 2, passed: true, flagged: false, band: "80+", cta: { headline: "Go", body: null, type: "command", label: "Install", value: "npm i env" }, missed: [], can_claim_badge: true, consent_text: "Share with Acme", modules: { leads: true, badges: true, sponsors: false }, recommendations: [] as unknown[] };

const tick = () => new Promise((r) => setTimeout(r, 0));
let calls: { url: string; body?: unknown; auth?: string }[];

beforeEach(() => {
  calls = [];
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : undefined, auth: (init?.headers as Record<string, string>)?.authorization });
    const j = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status });
    if (url.endsWith("/v1/quizzes/acme/env")) return j(meta);
    if (url.endsWith("/v1/sessions")) return j(start, 201);
    if (url.includes("/answers")) return j({ correct: true, correct_option: 0, explanation: "Because." });
    if (url.includes("/complete")) return j(complete);
    if (url.endsWith("/certificate/code")) return j({ expires_at: "", email_hint: "a****@example.com" }, 202);
    if (url.endsWith("/certificate")) return j({ code: "kn_x", verify_url: "https://kenly.test/verify/kn_x", manage_url: "https://kenly.test/badge/manage#code=kn_x&token=knm_y" }, 201);
    if (url.endsWith("/sponsor-lead")) return new Response(null, { status: 204 });
    if (url.includes("/beacons")) return new Response(null, { status: 204 });
    return j({ error: { message: "nope" } }, 404);
  });
  Object.defineProperty(navigator, "sendBeacon", { value: () => false, configurable: true });
  document.body.innerHTML = "";
});

function mount() {
  const el = document.createElement("kenly-quiz");
  el.setAttribute("quiz", "acme/env");
  el.setAttribute("api", "https://api.test");
  document.body.appendChild(el);
  return el;
}
const $ = (el: Element, sel: string) => el.shadowRoot!.querySelector<HTMLElement>(sel)!;

describe("<kenly-quiz>", () => {
  it("runs a full attempt, escapes content and emits events", async () => {
    const el = mount();
    const events: string[] = [];
    for (const n of ["start", "answer", "complete"]) el.addEventListener(`kenly:${n}`, () => events.push(n));
    await tick();
    expect($(el, "h2").textContent).toBe("Env <Mastery>");
    $(el, '[data-a="start"]').click();
    await tick(); await tick();
    expect(calls.find((c) => c.url.endsWith("/v1/sessions"))!.body).toMatchObject({ quiz: "acme/env", track: "Beginner" });
    expect($(el, '[data-i="0"]').innerHTML).toContain("&lt;b&gt;");
    for (let q = 0; q < 2; q++) {
      $(el, '[data-i="0"]').click();
      await tick();
      expect($(el, "[aria-live]").textContent).toContain("Correct");
      $(el, '[data-a="next"]').click();
      await tick();
    }
    expect(calls.filter((c) => c.url.includes("/answers")).every((c) => c.auth === "Bearer kns_x")).toBe(true);
    expect($(el, "h2").textContent).toBe("Passed the Beginner track");
    expect($(el, "pre").textContent).toBe("npm i env");
    expect($(el, 'form[data-f="claim"]')).toBeTruthy();
    expect(($(el, 'form[data-f="lead"] input[type=checkbox]') as HTMLInputElement).checked).toBe(false);
    expect(events).toEqual(["start", "answer", "answer", "complete"]);
  });

  it("answers with one tap and moves on by itself; the reader can stay", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const tick = () => vi.advanceTimersByTimeAsync(1);
    try {
      const el = mount();
      await tick();
      $(el, '[data-a="start"]').click();
      await tick(); await tick();
      expect(el.shadowRoot!.querySelector('[data-a="submit"]')).toBeNull();
      $(el, '[data-i="1"]').click(); // one tap submits
      await tick();
      expect(calls.filter((c) => c.url.includes("/answers")).at(-1)!.body).toMatchObject({ chosen: 1 });
      expect($(el, '[data-a="next"] .fill')).toBeTruthy();
      expect(el.shadowRoot!.querySelectorAll('[data-a="pick"]:not([disabled])').length).toBe(0);
      await vi.advanceTimersByTimeAsync(8000); // auto-advance
      await tick();
      expect($(el, ".muted").textContent).toContain("Question 2 of 2");
      // Number keys answer too; "Stay on this question" stops the auto-advance.
      $(el, ".opts").dispatchEvent(new KeyboardEvent("keydown", { key: "1", bubbles: true }));
      await tick();
      $(el, '[data-a="pause"]').click();
      await vi.advanceTimersByTimeAsync(20000);
      expect($(el, '[data-a="next"]').textContent).toContain("See my result");
      expect(el.shadowRoot!.querySelector('[data-a="pause"]')).toBeNull();
      $(el, '[data-a="next"]').click();
      await tick();
      expect($(el, "h2").textContent).toBe("Passed the Beginner track");
    } finally {
      vi.useRealTimers();
    }
  });

  it("runs for a host: sends host and return, shows the host's card, next badges and the way back", async () => {
    const host = {
      name: "evnx", domain: "evnx.dev", return_url: "https://evnx.dev/docs",
      recommendation: { headline: "Try evnx", body: "Checks <your> .env files.", type: "command", label: "Install", value: "curl -fsSL https://evnx.dev/install.sh | bash" },
      next: [{ quiz: "kenly/evnx-cli", title: "evnx CLI" }],
    };
    Object.assign(complete, { host });
    try {
      const el = mount();
      el.setAttribute("host", "evnx");
      el.setAttribute("return", "https://evnx.dev/docs");
      el.setAttribute("web", "https://kenly.test");
      await tick();
      $(el, '[data-a="start"]').click();
      await tick(); await tick();
      expect(calls.find((c) => c.url.endsWith("/v1/sessions"))!.body).toMatchObject({ host: "evnx", return_url: "https://evnx.dev/docs" });
      for (const i of [0, 1]) {
        $(el, '[data-i="0"]').click();
        await tick();
        $(el, '[data-a="next"]').click();
        await tick(); await tick();
        void i;
      }
      const card = $(el, ".cta.host");
      expect(card.textContent).toContain("Recommended by evnx.dev");
      expect(card.innerHTML).toContain("Checks &lt;your&gt; .env files.");
      const next = $(el, '[data-a="hnext"]') as HTMLAnchorElement;
      expect(next.textContent).toBe("evnx CLI");
      expect(next.href).toBe("https://kenly.test/q/kenly/evnx-cli?host=evnx&return=https%3A%2F%2Fevnx.dev%2Fdocs");
      expect(($(el, '[data-a="hback"]') as HTMLAnchorElement).href).toBe("https://evnx.dev/docs");
      $(el, '[data-a="hcopy"]').click();
      await tick();
      expect(calls.filter((c) => c.url.includes("/beacons")).map((c) => c.body)).toContainEqual(expect.objectContaining({ name: "host_click", props: { kind: "recommendation" } }));
    } finally {
      delete (complete as { host?: unknown }).host;
    }
  });

  it("hides the opt-in form when the Leads module is off", async () => {
    const original = complete.consent_text;
    (complete as { consent_text: string | null }).consent_text = null;
    const el = mount();
    await tick();
    $(el, '[data-a="start"]').click();
    await tick(); await tick();
    for (let q = 0; q < 2; q++) {
      $(el, '[data-i="0"]').click();
      await tick();
      $(el, '[data-a="next"]').click();
      await tick();
    }
    expect(el.shadowRoot!.querySelector('form[data-f="lead"]')).toBeNull();
    expect(el.shadowRoot!.querySelector('form[data-f="claim"]')).toBeTruthy();
    (complete as { consent_text: string | null }).consent_text = original;
  });

  it("claims a badge with an emailed code, shows the clock and labels sponsored offers", async () => {
    const s0 = (start as { seconds_per_question?: number }).seconds_per_question;
    (start as { seconds_per_question?: number }).seconds_per_question = 90;
    complete.recommendations = [{ offer_id: "o", sponsor_name: "Acme <Academy>", title: "Env course", body: null, cta_label: "Learn more", click_url: "https://api.test/v1/r/o?p=result&t=x" }];
    const el = mount();
    await tick();
    $(el, '[data-a="start"]').click();
    await tick(); await tick();
    expect($(el, ".clock").textContent).toMatch(/1:30 left/);
    for (let q = 0; q < 2; q++) {
      $(el, '[data-i="0"]').click();
      await tick();
      $(el, '[data-a="next"]').click();
      await tick();
    }
    const spon = $(el, ".spon");
    expect(spon.textContent).toContain("Sponsored · Acme <Academy>");
    expect(spon.querySelector("a")!.getAttribute("rel")).toContain("sponsored");
    const f = $(el, 'form[data-f="claim"]') as HTMLFormElement;
    (f.elements.namedItem("n") as HTMLInputElement).value = "Ada";
    (f.elements.namedItem("e") as HTMLInputElement).value = "ada@example.com";
    f.dispatchEvent(new Event("submit"));
    await tick(); await tick();
    expect(calls.find((c) => c.url.endsWith("/certificate/code"))!.body).toEqual({ display_name: "Ada", email: "ada@example.com" });
    const codeForm = $(el, 'form[data-f="code"]') as HTMLFormElement;
    expect(codeForm.textContent).toContain("a****@example.com");
    // Pasting the code claims right away; spaces and dashes are dropped, no button press needed.
    const k = codeForm.elements.namedItem("k") as HTMLInputElement;
    k.value = "123 45";
    k.dispatchEvent(new Event("input"));
    expect(calls.some((c) => c.url.endsWith("/certificate"))).toBe(false);
    k.value = "123-456";
    k.dispatchEvent(new Event("input"));
    await tick(); await tick();
    expect(calls.find((c) => c.url.endsWith("/certificate"))!.body).toEqual({ code: "123456" });
    expect(el.shadowRoot!.textContent).toContain("Your badge is ready");
    (start as { seconds_per_question?: number }).seconds_per_question = s0;
    complete.recommendations = [];
  });

  it("asks for extra time before starting and takes a sponsor opt-in in its own box", async () => {
    (meta as { seconds_per_question?: number }).seconds_per_question = 90;
    complete.recommendations = [{ offer_id: "o1", sponsor_name: "Acme Academy", title: "Env course", body: null, cta_label: "Learn more", click_url: "https://api.test/v1/r/o1", consent_text: "Share my email with Acme Academy" }];
    const el = mount();
    await tick();
    const extra = $(el, 'input[data-a="extra"]') as HTMLInputElement;
    expect(extra.closest("label")!.textContent).toContain("180 seconds");
    extra.click();
    $(el, '[data-a="start"]').click();
    await tick(); await tick();
    expect(calls.find((c) => c.url.endsWith("/v1/sessions"))!.body).toMatchObject({ extra_time: true });
    for (let q = 0; q < 2; q++) {
      $(el, '[data-i="0"]').click();
      await tick();
      $(el, '[data-a="next"]').click();
      await tick();
    }
    const f = $(el, 'form[data-f="spon"]') as HTMLFormElement;
    expect((f.querySelector("input[type=checkbox]") as HTMLInputElement).checked).toBe(false);
    (f.elements.namedItem("e") as HTMLInputElement).value = "fan@example.com";
    f.dispatchEvent(new Event("submit"));
    await tick(); await tick();
    expect(calls.find((c) => c.url.endsWith("/sponsor-lead"))!.body).toEqual({ offer_id: "o1", email: "fan@example.com", consent: true });
    expect($(el, ".spon").textContent).toContain("may contact you");
    delete (meta as { seconds_per_question?: number }).seconds_per_question;
    complete.recommendations = [];
  });

  it("accepts configuration as properties, as React 19 sets them", () => {
    const el = document.createElement("kenly-quiz") as HTMLElement & Record<string, string>;
    el.mode = "page";
    el.api = "https://api.test";
    el.quiz = "acme/env";
    expect([el.getAttribute("mode"), el.getAttribute("api"), el.getAttribute("quiz")]).toEqual(["page", "https://api.test", "acme/env"]);
  });

  it("colours buttons and links with a site's accent, dark enough for white text", () => {
    expect(buttonFill("#B4461C")).toBe("#b4461c");          // already readable: unchanged
    const f = buttonFill("#E8652A");                          // too light for white text: darkened
    expect(f).not.toBe("#e8652a");
    const el = mount();
    el.setAttribute("accent", "#E8652A");
    expect(el.style.getPropertyValue("--kn-link")).toBe("#E8652A");
    expect(el.style.getPropertyValue("--kn-fill")).toBe(f);
  });

  it("holds its place with a loading card until the quiz arrives", async () => {
    const el = mount();
    expect($(el, ".skel").getAttribute("role")).toBe("status");
    await tick();
    expect(el.shadowRoot!.querySelector(".skel")).toBeNull();
    expect($(el, "h2").textContent).toBe("Env <Mastery>");
  });

  it("falls back to a hosted link when the API fails", async () => {
    vi.stubGlobal("fetch", async () => new Response("", { status: 500 }));
    const el = mount();
    await tick(); await tick();
    expect($(el, "a").getAttribute("href")).toBe("https://kenly.dev/q/acme/env");
  });

  it("renders `inline code` from question banks as code, and escapes everything else", async () => {
    const q0 = (start.questions as { text: string; options: string[] }[])[0]!;
    const saved = { text: q0.text, options: [...q0.options] };
    q0.text = "Which command lists `<containers>`?";
    q0.options = ["`docker ps`", "docker <b>bold</b>"];
    const el = mount();
    await tick();
    $(el, '[data-a="start"]').click();
    await tick(); await tick();
    expect($(el, "#qt").innerHTML).toBe("Which command lists <code>&lt;containers&gt;</code>?");
    const opts = el.shadowRoot!.querySelectorAll(".ot");
    expect(opts[0]!.innerHTML).toBe("<code>docker ps</code>");
    expect(opts[1]!.querySelector("b")).toBeNull();
    Object.assign(q0, saved);
  });

  it("says why a flagged attempt can't earn a badge and when to try again", () => {
    const now = new Date("2026-12-19T06:00:00Z");
    const html = flagHtml({ flagged: true, flag_info: { reasons: [{ code: "cooldown", message: "Started <again> within 10 minutes." }], retry_at: "2026-12-19T06:09:00Z" } }, now);
    expect(html).toContain("This attempt can't earn a badge");
    expect(html).toContain("Started &#60;again&#62; within 10 minutes.");
    expect(html).toMatch(/A new attempt can earn a badge after .*9/);
    expect(flagHtml({ flagged: true, flag_info: { reasons: [], retry_at: null } }, now)).toContain("You can try again now.");
    expect(flagHtml({ flagged: false, flag_info: null })).toBe("");
  });

  it("nudge mode: offers the quiz in a corner card after the delay, then opens it", async () => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const el = document.createElement("kenly-quiz");
    el.setAttribute("quiz", "acme/env");
    el.setAttribute("api", "https://api.test");
    el.setAttribute("mode", "nudge");
    el.setAttribute("delay", "5");
    document.body.appendChild(el);
    await vi.advanceTimersByTimeAsync(10); // quiz loads
    expect(el.shadowRoot!.querySelector(".nudge")).toBeNull();
    expect(calls.some((c) => c.url.includes("/beacons"))).toBe(false); // not seen yet
    await vi.advanceTimersByTimeAsync(5000);
    const card = $(el, ".nudge");
    expect(card.textContent).toContain("How well do you know Env <Mastery>?");
    expect(card.textContent).toContain("2 questions");
    expect(card.innerHTML).not.toContain("<Mastery>"); // escaped
    $(el, '[data-a="nudge-go"]').click();
    await vi.advanceTimersByTimeAsync(0);
    expect(el.shadowRoot!.querySelector(".nudge")).toBeNull();
    expect($(el, ".sheet [role=dialog], .sheet").textContent).toContain("Pick a track");
    expect(nudgeAllowed("acme/env")).toBe(false); // engaged: not offered again for 30 days
    vi.useRealTimers();
  });

  it("nudge mode: closing snoozes for 30 days, 'Don't show again' for good", async () => {
    localStorage.clear();
    const now = Date.UTC(2026, 11, 20);
    nudgeSnooze("a/q", 30, now);
    expect(nudgeAllowed("a/q", now + 29 * 86_400_000)).toBe(false);
    expect(nudgeAllowed("a/q", now + 31 * 86_400_000)).toBe(true);
    nudgeSnooze("a/q", "never", now);
    expect(nudgeAllowed("a/q", now + 3650 * 86_400_000)).toBe(false);

    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const el = document.createElement("kenly-quiz");
    el.setAttribute("quiz", "acme/env");
    el.setAttribute("api", "https://api.test");
    el.setAttribute("mode", "nudge");
    el.setAttribute("delay", "0");
    document.body.appendChild(el);
    await vi.advanceTimersByTimeAsync(10);
    $(el, '[data-a="nudge-later"]').click();
    expect(el.shadowRoot!.querySelector(".nudge")).toBeNull();
    expect(nudgeAllowed("acme/env")).toBe(false);
    // A snoozed visitor never sees it on the next page.
    document.body.innerHTML = "";
    const again = document.createElement("kenly-quiz");
    again.setAttribute("quiz", "acme/env");
    again.setAttribute("api", "https://api.test");
    again.setAttribute("mode", "nudge");
    again.setAttribute("delay", "0");
    document.body.appendChild(again);
    await vi.advanceTimersByTimeAsync(10);
    expect(again.shadowRoot!.querySelector(".nudge")).toBeNull();
    vi.useRealTimers();
  });
});
