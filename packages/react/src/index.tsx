import { createElement, useEffect, useRef } from "react";

export interface QuizResult { scorePct: number; band: "<60" | "60-79" | "80+"; passed: boolean; track: string }
export interface DevProofQuizProps {
  /** "tenant-slug/quiz-slug" */
  quiz: string;
  mode?: "inline" | "modal" | "page";
  theme?: "auto" | "dark" | "light";
  accent?: string;
  label?: string;
  /** Where to load the element from; defaults to the DevProof CDN. */
  src?: string;
  api?: string;
  onStart?: (d: { track: string; total: number }) => void;
  onComplete?: (r: QuizResult) => void;
  onCtaClick?: (d: { type: string; value: string }) => void;
  onBadge?: (d: { code: string; verifyUrl: string }) => void;
}

const DEFAULT_SRC = "https://cdn.devproof.dev/widget.js";
let loading: Promise<void> | null = null;

function ensureScript(src: string): Promise<void> {
  if (typeof window === "undefined" || customElements.get("devproof-quiz")) return Promise.resolve();
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = () => customElements.whenDefined("devproof-quiz").then(() => resolve());
    s.onerror = () => ((loading = null), reject(new Error("DevProof widget failed to load")));
    document.head.appendChild(s);
  });
  return loading;
}

export function DevProofQuiz({ quiz, mode = "inline", theme = "auto", accent, label, src = DEFAULT_SRC, api, onStart, onComplete, onCtaClick, onBadge }: DevProofQuizProps) {
  const ref = useRef<HTMLElement>(null);
  const handlers = useRef({ onStart, onComplete, onCtaClick, onBadge });
  handlers.current = { onStart, onComplete, onCtaClick, onBadge };

  useEffect(() => {
    void ensureScript(src).catch(() => {});
  }, [src]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const map: [string, keyof typeof handlers.current][] = [["devproof:start", "onStart"], ["devproof:complete", "onComplete"], ["devproof:cta-click", "onCtaClick"], ["devproof:badge", "onBadge"]];
    const listeners = map.map(([evt, key]) => {
      const fn = (e: Event) => (handlers.current[key] as ((d: unknown) => void) | undefined)?.((e as CustomEvent).detail);
      el.addEventListener(evt, fn);
      return () => el.removeEventListener(evt, fn);
    });
    return () => listeners.forEach((off) => off());
  }, []);

  const hosted = `https://devproof.dev/q/${quiz}`;
  return createElement(
    "devproof-quiz",
    { ref, quiz, mode, theme, accent, label, api },
    createElement("noscript", null, createElement("a", { href: hosted }, "Take the quiz on DevProof")),
  );
}
