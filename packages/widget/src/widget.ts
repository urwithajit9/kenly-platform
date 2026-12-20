// <kenly-quiz>: the embeddable quiz runner. Vanilla TypeScript, Shadow DOM, no framework,
// no cookies; the session token lives only in memory. Budget: 12 KB gzipped (see size.mjs).
import type { AnswerResponse, CompleteResponse, QuizMeta, StartSessionResponse, Track } from "@kenly/shared";
import { CSS } from "./styles";

type Q = StartSessionResponse["questions"][number];
// & as a named entity: some DOM implementations (happy-dom) leave "&#38;" undecoded in attributes.
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => (c === "&" ? "&amp;" : `&#${c.charCodeAt(0)};`));
/** Escape, then render `inline code` from question banks as <code>. */
const md = (s: unknown) => esc(s).replace(/`([^`\n]+)`/g, "<code>$1</code>");
const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : "#");

declare global {
  interface Window {
    turnstile?: { render(el: HTMLElement, o: Record<string, unknown>): string; remove(id: string): void };
  }
}

/** Why a flagged attempt cannot earn a badge, and when to try again (in the reader's time zone). */
/** Relative luminance of a #rrggbb colour (WCAG). */
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** The accent, darkened just enough for white button text to read (contrast at least 4.5:1). */
export function buttonFill(hex: string): string {
  let [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
  const css = () => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  for (let n = 0; n < 40 && 1.05 / (luminance(css()) + 0.05) < 4.5; n++) [r, g, b] = [r * 0.94, g * 0.94, b * 0.94];
  return css();
}

export function flagHtml(r: Pick<CompleteResponse, "flagged" | "flag_info">, now = new Date()): string {
  if (!r.flagged) return "";
  const f = r.flag_info;
  const items = (f?.reasons ?? []).map((x) => `<li>${esc(x.message)}</li>`).join("");
  let when = "You can try again now.";
  if (f?.retry_at) {
    const t = new Date(f.retry_at);
    const sameDay = t.toDateString() === now.toDateString();
    const time = t.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    when = `A new attempt can earn a badge after ${sameDay ? time : `${t.toLocaleDateString([], { month: "short", day: "numeric" })}, ${time}`}.`;
  }
  return `<div class="flag" role="note"><b>This attempt can't earn a badge</b>${items ? `<ul>${items}</ul>` : ""}<p>${esc(when)}</p></div>`;
}

/**
 * Nudge mode: a small corner card that offers the quiz after a delay. A visitor who closes it
 * is not asked again for `snooze-days` (default 30); "Don't show again" stops it for good.
 * Kept in the visitor's own browser (localStorage), per quiz; nothing is sent anywhere.
 */
const NUDGE_KEY = (quiz: string) => `kenly:nudge:${quiz}`;
export function nudgeAllowed(quiz: string, now = Date.now()): boolean {
  try {
    const v = localStorage.getItem(NUDGE_KEY(quiz));
    if (!v) return true;
    if (v === "never") return false;
    return now >= Number(v);
  } catch {
    return true; // storage blocked: show it, it just can't be remembered
  }
}
export function nudgeSnooze(quiz: string, days: number | "never", now = Date.now()) {
  try {
    localStorage.setItem(NUDGE_KEY(quiz), days === "never" ? "never" : String(now + days * 86_400_000));
  } catch {
    /* storage blocked */
  }
}

export class KenlyQuiz extends HTMLElement {
  static observedAttributes = ["theme", "accent"];
  private root: ShadowRoot;
  private meta?: QuizMeta;
  private s?: StartSessionResponse;
  private i = 0;
  private picked: number | null = null;
  private verdict?: AnswerResponse;
  private shownAt = 0;
  private result?: CompleteResponse;
  private busy = false;
  private open = false;
  /** When the clock for the current question started: the previous answer, or the start. */
  private clockFrom = 0;
  private tick?: ReturnType<typeof setInterval>;
  /** Auto-advance after an answer: the timer and how long it runs. "Stay on this question" stops it. */
  private advance?: ReturnType<typeof setTimeout>;
  private advanceMs = 0;
  /** Option that holds keyboard focus (roving tabindex); arrows move it, Enter or 1-9 answer. */
  private focusIdx = 0;
  private claimHint?: string;
  private claimName = "";
  private claimEmail = "";
  private extraTime = false;
  private sponsorDone = new Set<string>();
  /** Nudge mode: the corner card is showing, and the timer that brings it in. */
  private nudgeOn = false;
  private nudgeTimer?: ReturnType<typeof setTimeout>;

  // Frameworks such as React 19 set unknown props as properties; mirror them to attributes.
  set quiz(v: string) { this.setAttribute("quiz", v); }
  set mode(v: string) { this.setAttribute("mode", v); }
  set api(v: string) { if (v) this.setAttribute("api", v); }
  set web(v: string) { if (v) this.setAttribute("web", v); }
  set label(v: string) { if (v) this.setAttribute("label", v); }
  set theme(v: string) { this.setAttribute("theme", v); }
  set accent(v: string) { if (v) this.setAttribute("accent", v); }
  set delay(v: string | number) { this.setAttribute("delay", String(v)); }
  set teaser(v: string) { if (v) this.setAttribute("teaser", v); }

  constructor() {
    super();
    this.root = this.attachShadow({ mode: "open" });
  }

  private get apiBase() {
    return (this.getAttribute("api") ?? "https://api.kenly.dev").replace(/\/$/, "");
  }
  private get webBase() {
    return (this.getAttribute("web") ?? "https://kenly.dev").replace(/\/$/, "");
  }
  private get quizRef() {
    return this.getAttribute("quiz") ?? "";
  }
  /** A host running this quiz on its own site (plan 6), e.g. host="evnx". */
  private get hostSlug() {
    return this.getAttribute("host") ?? "";
  }
  /** Kenly's hosted page only: where "Back to …" leads (checked by the API). */
  private get returnTo() {
    return this.getAttribute("return") ?? "";
  }
  private get displayMode() {
    return this.getAttribute("mode") ?? "inline";
  }
  private get hostedUrl() {
    return `${this.webBase}/q/${this.quizRef}`;
  }

  connectedCallback() {
    this.applyTheme();
    // An inline quiz holds its place while it loads, so the page doesn't jump when it appears.
    if (this.displayMode === "inline" && !this.meta) {
      this.paint(`<div class="skel" role="status" aria-label="Loading quiz"><i></i><i></i><i class="w"></i><i class="w"></i></div>`);
    }
    this.load();
  }
  attributeChangedCallback() {
    this.applyTheme();
  }

  private applyTheme() {
    const t = this.getAttribute("theme") ?? "auto";
    this.setAttribute("data-theme", t);
    const accent = this.getAttribute("accent") ?? this.meta?.brand_color;
    if (accent && /^#[0-9a-f]{6}$/i.test(accent)) {
      // The accent colours highlights and filled buttons. Links take it only when the site
      // sets it (it picks one per theme); a product's single brand colour may not read as
      // link text on the dark theme.
      this.style.setProperty("--kn-accent", accent);
      this.style.setProperty("--kn-fill", buttonFill(accent));
      if (this.getAttribute("accent")) this.style.setProperty("--kn-link", accent);
    }
  }

  private emit(name: string, detail: unknown = {}) {
    // The /embed page forwards a filtered copy of these events to its parent frame.
    this.dispatchEvent(new CustomEvent(`kenly:${name}`, { detail, bubbles: true, composed: true }));
  }

  private async call<T>(path: string, body?: unknown): Promise<T> {
    const res = await fetch(this.apiBase + path, {
      method: body === undefined ? "GET" : "POST",
      headers: { "content-type": "application/json", ...(this.s ? { authorization: `Bearer ${this.s.token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (res.status === 204) return undefined as T;
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { error?: { message?: string } }).error?.message ?? `Request failed (${res.status})`);
    return data as T;
  }

  private beacon(name: string, props: Record<string, string | number | boolean> = {}) {
    const body = JSON.stringify({ name, quiz: this.quizRef, session_id: this.s?.session_id, props });
    try {
      navigator.sendBeacon?.(this.apiBase + "/v1/beacons", new Blob([body], { type: "text/plain" })) ||
        fetch(this.apiBase + "/v1/beacons", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
    } catch {
      /* analytics must never break the quiz */
    }
  }

  private async load() {
    try {
      this.meta = await this.call<QuizMeta>(`/v1/quizzes/${this.quizRef}`);
      this.applyTheme();
      if (this.displayMode === "nudge") return this.scheduleNudge();
      this.beacon("quiz_view");
      this.render();
    } catch {
      if (this.displayMode === "nudge") return; // a nudge that cannot load simply never appears
      this.paint(`<p>The quiz could not load here. <a href="${esc(this.hostedUrl)}" target="_blank" rel="noopener">Open it on Kenly</a>.</p>`);
    }
  }

  private scheduleNudge() {
    if (!nudgeAllowed(this.quizRef)) return;
    const secs = Math.max(0, Number(this.getAttribute("delay") ?? 5) || 0);
    this.nudgeTimer = setTimeout(() => {
      if (!this.isConnected || this.open) return;
      this.nudgeOn = true;
      this.beacon("quiz_view"); // counted when it is actually seen
      this.render();
      this.emit("nudge", { quiz: this.quizRef });
    }, secs * 1000);
  }
  private get snoozeDays() {
    const n = Number(this.getAttribute("snooze-days") ?? 30);
    return Number.isFinite(n) && n >= 0 ? n : 30;
  }
  private nudgeHtml() {
    const title = this.meta?.title ?? "this topic";
    const tracks = this.meta?.tracks ?? [];
    const qs = tracks.map((t) => t.questions);
    const range = qs.length ? (Math.min(...qs) === Math.max(...qs) ? `${qs[0]} questions` : `${Math.min(...qs)}–${Math.max(...qs)} questions`) : "";
    const teaser = this.getAttribute("teaser") ?? `How well do you know ${title}?`;
    return `<aside class="nudge" part="nudge" role="complementary" aria-label="Quiz">` +
      `<button class="x" data-a="nudge-later" aria-label="Close">×</button>` +
      `<b>${esc(teaser)}</b><p class="muted">${esc([range, "earn a badge you can share"].filter(Boolean).join(" · "))}</p>` +
      `<div class="nav"><button class="btn primary" data-a="nudge-go">Take the quiz</button><button class="btn link" data-a="nudge-never">Don't show again</button></div></aside>`;
  }

  private paint(inner: string) {
    const body = `<div class="card" part="card">${inner}</div>`;
    let html: string;
    if (this.displayMode === "modal") {
      const label = this.getAttribute("label") ?? "Test your knowledge";
      html = `<button class="btn primary" data-a="open">${esc(label)}</button>` +
        (this.open ? `<div class="back" data-a="close"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(this.meta?.title ?? "Quiz")}"><button class="x" data-a="close" aria-label="Close">×</button>${body}</div>` : "");
    } else if (this.displayMode === "nudge") {
      html = this.open
        ? `<div class="back" data-a="close"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(this.meta?.title ?? "Quiz")}"><button class="x" data-a="close" aria-label="Close">×</button>${body}</div>`
        : this.nudgeOn ? this.nudgeHtml() : "";
    } else html = body;
    this.root.innerHTML = `<style>${CSS}</style>${html}<slot></slot>`;
    this.root.querySelectorAll<HTMLElement>("[data-a]").forEach((el) => el.addEventListener("click", (e) => this.act(el.dataset.a!, el, e)));
    this.root.querySelectorAll<HTMLFormElement>("form").forEach((f) => f.addEventListener("submit", (e) => (e.preventDefault(), this.act(f.dataset.f!, f, e))));
    this.root.querySelector<HTMLElement>(".opts")?.addEventListener("keydown", (e) => this.keys(e));
    // The six-digit code claims as soon as it is complete (typed, pasted or filled from the SMS/email bar).
    const codeIn = this.root.querySelector<HTMLInputElement>('form[data-f="code"] input[name="k"]');
    codeIn?.addEventListener("input", () => {
      const v = codeIn.value.replace(/\D/g, "").slice(0, 6);
      if (v !== codeIn.value) codeIn.value = v;
      if (v.length === 6 && !this.busy) codeIn.form?.requestSubmit();
    });
    if (this.open) this.root.addEventListener("keydown", this.onEsc);
    (this.root.querySelector<HTMLElement>("[data-focus]") ?? (this.open ? this.root.querySelector<HTMLElement>(".sheet .card") : null))?.focus();
  }

  private onEsc = (e: Event) => {
    if ((e as KeyboardEvent).key === "Escape" && this.open) (this.open = false), this.render();
  };

  private keys(e: KeyboardEvent) {
    const n = this.s?.questions[this.i]?.options.length ?? 0;
    if (!n || this.verdict || this.busy) return;
    if (["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(e.key)) {
      // Arrows only move focus; answering takes Enter, Space, a click or a number key.
      e.preventDefault();
      const d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
      this.focusIdx = (this.focusIdx + d + n) % n;
      this.root.querySelectorAll<HTMLElement>(".opts .opt").forEach((b, k) => (b.tabIndex = k === this.focusIdx ? 0 : -1));
      this.root.querySelector<HTMLElement>(`[data-i="${this.focusIdx}"]`)?.focus();
    } else if (/^[1-9]$/.test(e.key) && Number(e.key) <= n) {
      e.preventDefault();
      void this.answer(Number(e.key) - 1);
    }
  }

  /** Seconds left on the current question's clock, or null when the quiz has no limit. */
  private left(): number | null {
    const lim = this.s?.seconds_per_question ?? 0;
    return lim > 0 ? Math.max(0, Math.ceil(lim - (Date.now() - this.clockFrom) / 1000)) : null;
  }
  private clockText() {
    const l = this.left();
    if (l === null) return "";
    if (l === 0) return "Time is up. You can still answer, but this attempt cannot earn a badge.";
    return `${this.verdict ? "Next question: " : ""}${Math.floor(l / 60)}:${String(l % 60).padStart(2, "0")} left`;
  }
  private startClock() {
    clearInterval(this.tick);
    if (!this.s?.seconds_per_question) return;
    this.tick = setInterval(() => {
      const el = this.root.querySelector(".clock");
      if (!el || !this.s || this.result) return clearInterval(this.tick);
      el.textContent = this.clockText();
      if (this.left() === 0) el.setAttribute("role", "status"), clearInterval(this.tick); // announce once
    }, 1000);
  }
  disconnectedCallback() {
    clearTimeout(this.nudgeTimer);
    clearInterval(this.tick);
    clearTimeout(this.advance);
  }

  /** Reading time before moving on: 3 s, plus a little for long explanations, at most 8 s. */
  private readMs(explanation: string) {
    return Math.min(8000, Math.max(3000, 1500 + explanation.length * 30));
  }
  private stopAdvance() {
    clearTimeout(this.advance);
    this.advance = undefined;
  }

  private render() {
    const m = this.meta;
    if (!m) return;
    if (this.result) return this.paint(this.resultHtml(this.result));
    const q = this.s?.questions[this.i];
    if (!q) {
      return this.paint(
        `<p class="muted">${esc(m.tenant_name === m.product_name ? m.tenant_name : `${m.tenant_name} · ${m.product_name}`)}</p><h2 tabindex="-1" data-focus>${esc(m.title)}</h2>` +
          (m.description ? `<p>${esc(m.description)}</p>` : "") +
          `<p class="muted">Pick a track. Score ${m.pass_mark}% or more to earn a badge.${m.seconds_per_question ? ` Each question has ${m.seconds_per_question} seconds.` : ""}</p>` +
          (m.seconds_per_question
            ? `<label class="chk"><input type="checkbox" data-a="extra" ${this.extraTime ? "checked" : ""}> I need extra time (${m.seconds_per_question * 2} seconds per question)</label>`
            : "") +
          `<div class="tracks">` +
          m.tracks.map((t) => `<button class="btn opt" data-a="start" data-t="${t.track}" ${this.busy ? "disabled" : ""}><b>${t.track}</b><span>${t.questions} questions</span></button>`).join("") +
          `</div><p class="err" role="alert"></p><p class="tiny">Scored on the Kenly server. No cookies.</p>`,
      );
    }
    this.paint(this.questionHtml(q));
  }

  private questionHtml(q: Q) {
    const total = this.s!.total;
    const v = this.verdict;
    const opts = q.options
      .map((o, k) => {
        const state = v ? (k === v.correct_option ? " ok" : k === this.picked ? " bad" : "") : k === this.picked ? " sel" : "";
        const mark = v && k === v.correct_option ? `<span class="mk">✓ Correct</span>` : v && k === this.picked ? `<span class="mk">✗ Your answer</span>` : "";
        return `<button class="opt${state}" data-a="pick" data-i="${k}" tabindex="${this.focusIdx === k ? 0 : -1}" ${v || this.busy ? "disabled" : ""}><span class="ot">${md(o)}</span>${mark}</button>`;
      })
      .join("");
    return (
      `<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${this.i}" aria-label="Progress"><i style="width:${(this.i / total) * 100}%"></i></div>` +
      `<p class="muted">Question ${this.i + 1} of ${total}${this.s!.seconds_per_question ? ` · <span class="clock" role="timer">${esc(this.clockText())}</span>` : ""}</p><h3 id="qt" class="qt" tabindex="-1" ${v ? "" : "data-focus"}>${md(q.text)}</h3>` +
      `<div class="opts" role="group" aria-labelledby="qt">${opts}</div>` +
      (v ? "" : `<p class="tiny">Tap an answer to submit it${this.busy ? "…" : "."}</p>`) +
      `<div aria-live="polite">${v ? `<p class="${v.correct ? "good" : "warn"}" tabindex="-1" data-focus><b>${v.correct ? "✓ Correct." : "✗ Not quite."}</b> ${md(v.explanation)}</p>` : ""}</div>` +
      `<p class="err" role="alert"></p>` +
      (v
        ? `<div class="nav"><button class="btn primary go" data-a="next">${this.advance ? `<i class="fill" style="animation-duration:${this.advanceMs}ms"></i>` : ""}<span>${this.i + 1 < total ? "Next question" : "See my result"}</span></button>` +
          (this.advance ? `<button class="btn link" data-a="pause">Stay on this question</button>` : "") + `</div>`
        : "")
    );
  }

  private resultHtml(r: CompleteResponse) {
    const c = r.cta;
    const ring = 2 * Math.PI * 42;
    const ctaHtml = c
      ? `<div class="cta"><b>${esc(c.headline)}</b>${c.body ? `<p>${esc(c.body)}</p>` : ""}` +
        (c.type === "command"
          ? `<pre class="code" tabindex="0" aria-label="Command">${esc(c.value)}</pre><button class="btn" data-a="copy">Copy command</button>`
          : `<a class="btn primary" data-a="cta" href="${esc(safeUrl(c.value))}" target="_blank" rel="noopener">${esc(c.label)}</a>`) +
        `</div>`
      : "";
    // The host's part (plan 6): its card, always named, then next badges and the way back.
    const h = r.host;
    const back = h?.return_url ?? (this.hostSlug && typeof location !== "undefined" ? location.href : "");
    const nextUrl = (quiz: string) =>
      `${this.webBase}/q/${quiz}` + (h ? `?host=${encodeURIComponent(this.hostSlug)}&return=${encodeURIComponent(back)}` : "");
    const hostHtml = h
      ? (h.recommendation
          ? `<div class="cta host"><span class="tag">Recommended by ${esc(h.domain)}</span><b>${esc(h.recommendation.headline)}</b>${h.recommendation.body ? `<p>${esc(h.recommendation.body)}</p>` : ""}` +
            (h.recommendation.type === "command"
              ? `<pre class="code" tabindex="0" aria-label="Command">${esc(h.recommendation.value)}</pre><button class="btn" data-a="hcopy">Copy command</button>`
              : `<a class="btn primary" data-a="hcta" href="${esc(safeUrl(h.recommendation.value))}" target="_blank" rel="noopener">${esc(h.recommendation.label)}</a>`) +
            `</div>`
          : "") +
        (h.next.length
          ? `<h4>Earn your next badge</h4><ul class="next">${h.next.map((n) => `<li><a data-a="hnext" href="${esc(nextUrl(n.quiz))}" target="_blank" rel="noopener">${esc(n.title)}</a></li>`).join("")}</ul>`
          : "") +
        (h.return_url ? `<a class="btn" data-a="hback" href="${esc(safeUrl(h.return_url))}">Back to ${esc(h.domain)}</a>` : "")
      : "";
    const missed = r.missed.length
      ? `<h4>Worth a second look</h4><ul class="miss">${r.missed.map((m) => `<li><p class="qt">${md(m.text)}</p>${m.explanation ? `<p class="muted">${md(m.explanation)}</p>` : ""}${m.product_hook ? `<p>${esc(m.product_hook)}</p>` : ""}</li>`).join("")}</ul>`
      : "";
    // Sponsored offers: always labelled, visually separate, and outside the score and badge.
    const spon = (r.recommendations ?? [])
      .map((o) => `<div class="cta spon"><span class="tag">Sponsored · ${esc(o.sponsor_name)}</span><b>${esc(o.title)}</b>${o.body ? `<p>${esc(o.body)}</p>` : ""}<a class="btn" href="${esc(safeUrl(o.click_url))}" target="_blank" rel="sponsored noopener noreferrer">${esc(o.cta_label)}</a>` +
        (o.consent_text
          ? this.sponsorDone.has(o.offer_id)
            ? `<p class="good">Thanks. ${esc(o.sponsor_name)} may contact you about this.</p>`
            : `<form data-f="spon" data-o="${esc(o.offer_id)}" class="f"><label>Your email<input name="e" type="email" required autocomplete="email"></label><label class="chk"><input name="c" type="checkbox" required> ${esc(o.consent_text)}</label><button class="btn" ${this.busy ? "disabled" : ""}>Send to ${esc(o.sponsor_name)}</button></form>`
          : "") +
        `</div>`)
      .join("");
    const claim = this.claimHint
      ? `<form data-f="code" class="f"><label>Code sent to ${esc(this.claimHint)}<input name="k" required inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" data-focus></label><button class="btn primary" ${this.busy ? "disabled" : ""}>Confirm and claim</button><button type="button" class="btn link" data-a="resend">Send a new code</button></form>`
      : `<form data-f="claim" class="f"><label>Name on your badge<input name="n" required maxlength="60" autocomplete="name" value="${esc(this.claimName)}"></label><label>Email, to confirm it is you<input name="e" type="email" required autocomplete="email" value="${esc(this.claimEmail)}"></label><button class="btn primary" ${this.busy ? "disabled" : ""}>Email me a code</button><p class="tiny">We email a six-digit code and then a private link to manage the badge. The badge never shows your email. It says what happened: track, score, questions and date; it is not a certification.</p></form>`;
    return (
      `<div class="res"><svg viewBox="0 0 100 100" width="96" height="96" aria-hidden="true"><circle cx="50" cy="50" r="42" class="rb"/><circle cx="50" cy="50" r="42" class="rf ${r.passed ? "p" : ""}" stroke-dasharray="${(ring * r.score_pct) / 100} ${ring}" transform="rotate(-90 50 50)"/><text x="50" y="57" text-anchor="middle">${r.score_pct}%</text></svg>` +
      `<div><h2 tabindex="-1" data-focus>${r.passed ? `Passed the ${esc(this.track)} track` : "Keep going"}</h2><p class="muted">${r.correct} of ${r.total} correct</p></div></div>` +
      flagHtml(r) + hostHtml + ctaHtml + missed +
      (this.badgeHtml ?? (r.can_claim_badge ? claim : "")) +
      // The opt-in form exists only when the Leads module is on (consent_text is null otherwise).
      (r.consent_text === null
        ? ""
        : this.leadDone
        ? `<p class="good">Thanks, you are on the list.</p>`
        : `<form data-f="lead" class="f"><label>Email (optional)<input name="e" type="email" required autocomplete="email"></label><label class="chk"><input name="c" type="checkbox" required> ${esc(r.consent_text)}</label><button class="btn" ${this.busy ? "disabled" : ""}>Send</button></form>`) +
      spon +
      `<p class="err" role="alert"></p><button class="btn link" data-a="restart">Try another track</button>`
    );
  }

  private track: Track = "Beginner";
  private badgeHtml?: string;
  private leadDone = false;

  private err(msg: string) {
    const el = this.root.querySelector(".err");
    if (el) el.textContent = msg;
  }

  private async turnstile(): Promise<string | undefined> {
    const key = this.meta?.turnstile_site_key;
    if (!key) return undefined;
    if (!window.turnstile) {
      await new Promise<void>((ok, fail) => {
        const sc = document.createElement("script");
        sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        sc.onload = () => ok();
        sc.onerror = () => fail(new Error("Bot check could not load"));
        document.head.appendChild(sc);
      });
    }
    // Turnstile cannot render inside a shadow root, so it gets a light-DOM child shown through the slot.
    const box = document.createElement("div");
    this.appendChild(box);
    return new Promise((ok, fail) => {
      const id = window.turnstile!.render(box, {
        sitekey: key,
        callback: (t: string) => (window.turnstile!.remove(id), box.remove(), ok(t)),
        "error-callback": () => (box.remove(), fail(new Error("Bot check failed, reload and try again"))),
      });
    });
  }

  private async act(a: string, el: HTMLElement, e: Event) {
    try {
      if (a === "open") (this.open = true), this.render();
      else if (a === "nudge-go") {
        // Engaged: not offered again for the snooze period, whatever happens next.
        nudgeSnooze(this.quizRef, this.snoozeDays);
        this.nudgeOn = false;
        this.open = true;
        this.render();
      } else if (a === "nudge-later" || a === "nudge-never") {
        nudgeSnooze(this.quizRef, a === "nudge-never" ? "never" : this.snoozeDays);
        this.nudgeOn = false;
        this.render();
        this.emit("nudge-dismiss", { quiz: this.quizRef, forever: a === "nudge-never" });
      }
      else if (a === "close") (this.open = false), this.render();
      else if (a === "start") {
        this.busy = true;
        this.render();
        this.track = el.dataset.t as Track;
        const utm = Object.fromEntries([...new URLSearchParams(location.search)].filter(([k]) => k.startsWith("utm_")).map(([k, v]) => [k.slice(4), v.slice(0, 200)]));
        this.s = await this.call<StartSessionResponse>("/v1/sessions", { quiz: this.quizRef, track: this.track, turnstile: await this.turnstile(), utm, ...(this.extraTime ? { extra_time: true } : {}), ...(this.hostSlug ? { host: this.hostSlug } : {}), ...(this.hostSlug && this.returnTo ? { return_url: this.returnTo } : {}) });
        Object.assign(this, { i: 0, picked: null, verdict: undefined, busy: false, shownAt: Date.now(), clockFrom: Date.now() });
        this.emit("start", { track: this.track, total: this.s.total });
        this.render();
        this.startClock();
      } else if (a === "extra") this.extraTime = (el as HTMLInputElement).checked;
      else if (a === "spon") {
        e.preventDefault();
        const f = el as HTMLFormElement;
        this.busy = true;
        await this.call(`/v1/sessions/${this.s!.session_id}/sponsor-lead`, { offer_id: f.dataset.o, email: (f.elements.namedItem("e") as HTMLInputElement).value, consent: true });
        this.sponsorDone.add(f.dataset.o!);
        this.busy = false;
        this.render();
      } else if (a === "pick") await this.answer(Number(el.dataset.i));
      else if (a === "pause") this.stopAdvance(), this.render();
      else if (a === "next") {
        this.stopAdvance();
        if (this.i + 1 < this.s!.total) {
          Object.assign(this, { i: this.i + 1, picked: null, verdict: undefined, shownAt: Date.now(), focusIdx: 0 });
          this.render();
        } else {
          this.busy = true;
          this.result = await this.call<CompleteResponse>(`/v1/sessions/${this.s!.session_id}/complete`, {});
          this.busy = false;
          const r = this.result;
          this.emit("complete", { scorePct: r.score_pct, band: r.band, passed: r.passed, track: this.track });
          this.render();
        }
      } else if (a === "hcta" || a === "hcopy" || a === "hnext" || a === "hback") {
        if (a === "hcopy") {
          await navigator.clipboard?.writeText(this.result?.host?.recommendation?.value ?? "");
          el.textContent = "Copied";
        }
        this.beacon("host_click", { kind: { hcta: "recommendation", hcopy: "recommendation", hnext: "next_badge", hback: "return" }[a]! });
        this.emit("host-click", { kind: a, href: (el as HTMLAnchorElement).href ?? null });
      } else if (a === "cta" || a === "copy") {
        if (a === "copy") {
          await navigator.clipboard?.writeText(this.result?.cta?.value ?? "");
          el.textContent = "Copied";
        }
        this.beacon("cta_click", { cta_type: this.result?.cta?.type ?? "", band: this.result?.band ?? "" });
        this.emit("cta-click", { type: this.result?.cta?.type, value: this.result?.cta?.value });
      } else if (a === "lead") {
        e.preventDefault();
        const f = el as HTMLFormElement;
        this.busy = true;
        await this.call(`/v1/sessions/${this.s!.session_id}/lead`, { email: (f.elements.namedItem("e") as HTMLInputElement).value, consent: true });
        Object.assign(this, { busy: false, leadDone: true });
        this.render();
      } else if (a === "claim" || a === "resend") {
        e.preventDefault();
        if (a === "claim") {
          const f = el as HTMLFormElement;
          this.claimName = (f.elements.namedItem("n") as HTMLInputElement).value;
          this.claimEmail = (f.elements.namedItem("e") as HTMLInputElement).value;
        }
        this.busy = true;
        const sent = await this.call<{ email_hint: string }>(`/v1/sessions/${this.s!.session_id}/certificate/code`, { display_name: this.claimName, email: this.claimEmail });
        Object.assign(this, { busy: false, claimHint: sent.email_hint });
        this.render();
      } else if (a === "code") {
        e.preventDefault();
        const code = ((el as HTMLFormElement).elements.namedItem("k") as HTMLInputElement).value.trim();
        this.busy = true;
        const b = await this.call<{ code: string; verify_url: string; manage_url: string }>(`/v1/sessions/${this.s!.session_id}/certificate`, { code });
        this.busy = false;
        this.badgeHtml = `<div class="cta"><b>Your badge is ready</b><p><a href="${esc(safeUrl(b.verify_url))}" target="_blank" rel="noopener">View and share your badge</a></p><p class="tiny">We also emailed you a private link to change visibility or delete the badge later: <a href="${esc(safeUrl(b.manage_url))}" target="_blank" rel="noopener">manage badge</a>. Public badges appear on the <a href="${esc(`${this.webBase}/wall/${this.meta?.tenant ?? ""}`)}" target="_blank" rel="noopener">badge wall</a>.</p></div>`;
        this.emit("badge", { code: b.code, verifyUrl: b.verify_url });
        this.render();
      } else if (a === "restart") {
        clearInterval(this.tick);
        this.stopAdvance();
        Object.assign(this, { s: undefined, result: undefined, badgeHtml: undefined, leadDone: false, busy: false, claimHint: undefined, sponsorDone: new Set() });
        this.render();
      }
    } catch (x) {
      this.busy = false;
      this.render();
      this.err((x as Error).message);
    }
  }

  /** One tap answers: the choice is sent at once, the verdict shows, and the next question follows. */
  private async answer(k: number) {
    const q = this.s?.questions[this.i];
    if (!q || this.verdict || this.busy) return;
    Object.assign(this, { picked: k, focusIdx: k, busy: true });
    this.render();
    try {
      this.verdict = await this.call<AnswerResponse>(`/v1/sessions/${this.s!.session_id}/answers`, { position: q.position, chosen: k, ms: Date.now() - this.shownAt });
      // The server times each answer from the previous one, so the next question's clock starts now.
      this.clockFrom = Date.now();
      this.emit("answer", { position: q.position, correct: this.verdict.correct });
    } catch (x) {
      Object.assign(this, { picked: null, busy: false });
      this.render();
      this.err((x as Error).message);
      return;
    }
    this.busy = false;
    this.advanceMs = this.readMs(this.verdict.explanation ?? "");
    this.advance = setTimeout(() => void this.act("next", this, new Event("auto")), this.advanceMs);
    this.render();
  }
}

if (!customElements.get("kenly-quiz")) customElements.define("kenly-quiz", KenlyQuiz);
