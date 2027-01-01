"use client";

import { createElement, useEffect, useRef } from "react";

export interface QuizResult { scorePct: number; band: "<60" | "60-79" | "80+"; passed: boolean; track: string }
export interface KenlyQuizProps {
  /** "tenant-slug/quiz-slug" */
  quiz: string;
  /** "nudge": a corner card offers the quiz after `delay` seconds; closing it snoozes it for `snoozeDays`. */
  mode?: "inline" | "modal" | "page" | "nudge";
  /** A host running the quiz on its own site (plan 6). */
  host?: string;
  /** Nudge mode: seconds before the card appears (default 5). */
  delay?: number;
  /** Nudge mode: the card's question (default "How well do you know <quiz title>?"). */
  teaser?: string;
  /** Nudge mode: days a closed card stays away (default 30). */
  snoozeDays?: number;
  theme?: "auto" | "dark" | "light";
  accent?: string;
  label?: string;
  /** Where to load the element from; defaults to the Kenly CDN. */
  src?: string;
  api?: string;
  onStart?: (d: { track: string; total: number }) => void;
  onComplete?: (r: QuizResult) => void;
  onCtaClick?: (d: { type: string; value: string }) => void;
  onBadge?: (d: { code: string; verifyUrl: string }) => void;
}

const DEFAULT_SRC = "https://cdn.kenly.dev/widget.js";
let loading: Promise<void> | null = null;

function ensureScript(src: string): Promise<void> {
  if (typeof window === "undefined" || customElements.get("kenly-quiz")) return Promise.resolve();
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = () => customElements.whenDefined("kenly-quiz").then(() => resolve());
    s.onerror = () => ((loading = null), reject(new Error("Kenly widget failed to load")));
    document.head.appendChild(s);
  });
  return loading;
}

export function KenlyQuiz({ quiz, mode = "inline", theme = "auto", accent, label, host, delay, teaser, snoozeDays, src = DEFAULT_SRC, api, onStart, onComplete, onCtaClick, onBadge }: KenlyQuizProps) {
  const ref = useRef<HTMLElement>(null);
  const handlers = useRef({ onStart, onComplete, onCtaClick, onBadge });
  handlers.current = { onStart, onComplete, onCtaClick, onBadge };

  useEffect(() => {
    void ensureScript(src).catch(() => {});
  }, [src]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const map: [string, keyof typeof handlers.current][] = [["kenly:start", "onStart"], ["kenly:complete", "onComplete"], ["kenly:cta-click", "onCtaClick"], ["kenly:badge", "onBadge"]];
    const listeners = map.map(([evt, key]) => {
      const fn = (e: Event) => (handlers.current[key] as ((d: unknown) => void) | undefined)?.((e as CustomEvent).detail);
      el.addEventListener(evt, fn);
      return () => el.removeEventListener(evt, fn);
    });
    return () => listeners.forEach((off) => off());
  }, []);

  const hosted = `https://kenly.dev/q/${quiz}${host ? `?host=${encodeURIComponent(host)}` : ""}`;
  return createElement(
    "kenly-quiz",
    {
      ref, quiz, mode, theme, accent, label, api, host, teaser,
      ...(delay !== undefined ? { delay: String(delay) } : {}),
      ...(snoozeDays !== undefined ? { "snooze-days": String(snoozeDays) } : {}),
    },
    createElement("noscript", null, createElement("a", { href: hosted }, "Take the quiz on Kenly")),
  );
}
