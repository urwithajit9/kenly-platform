// Pure scoring: no I/O, so it is unit-tested in isolation.
import type { Band, Cta, QuizConfig, Track } from "@devproof/shared";
import { randomInt } from "./crypto";

export type Rng = (max: number) => number;

export function trackSize(config: QuizConfig, track: Track): number {
  return track === "Beginner" ? config.beginner : track === "Expert" ? config.expert : config.master;
}

/** Fisher-Yates over a copy. */
export function shuffle<T>(items: readonly T[], rng: Rng = randomInt): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rng(i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Draw n distinct items from the pool. */
export function draw<T>(pool: readonly T[], n: number, rng: Rng = randomInt): T[] {
  return shuffle(pool, rng).slice(0, n);
}

/** order[shownIndex] = originalIndex */
export function optionOrder(count: number, rng: Rng = randomInt): number[] {
  return shuffle(
    Array.from({ length: count }, (_, i) => i),
    rng,
  );
}

export function toOriginal(order: readonly number[], shown: number): number | null {
  const v = order[shown];
  return v === undefined ? null : v;
}

export function toShown(order: readonly number[], original: number): number {
  return order.indexOf(original);
}

export function band(scorePct: number): Band {
  return scorePct >= 80 ? "80+" : scorePct >= 60 ? "60-79" : "<60";
}

export interface ScoredAnswer {
  correct: boolean;
  ms: number | null;
}

export interface ScoreInput {
  answers: ScoredAnswer[];
  total: number;
  config: QuizConfig;
  /** Flags decided outside scoring, e.g. cooldown or repeat_client. */
  priorFlags?: string[];
}

export interface ScoreResult {
  score_pct: number;
  correct: number;
  passed: boolean;
  band: Band;
  flags: string[];
}

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid]! : Math.round((s[mid - 1]! + s[mid]!) / 2);
}

export function score({ answers, total, config, priorFlags = [] }: ScoreInput): ScoreResult {
  if (total <= 0) throw new Error("total must be positive");
  const correct = answers.filter((a) => a.correct).length;
  const score_pct = Math.round((correct / total) * 100);
  const flags = new Set(priorFlags);
  const med = median(answers.map((a) => a.ms).filter((m): m is number => typeof m === "number"));
  if (med !== null && med < config.min_seconds_per_question * 1000) flags.add("too_fast");
  return {
    score_pct,
    correct,
    passed: score_pct >= config.pass_mark,
    band: band(score_pct),
    flags: [...flags].sort(),
  };
}

export interface CtaRule extends Cta {
  min_score: number;
}

/** The rule with the highest min_score at or below the score. */
export function pickCta(rules: readonly CtaRule[], scorePct: number): CtaRule | null {
  let best: CtaRule | null = null;
  for (const r of rules) if (r.min_score <= scorePct && (!best || r.min_score > best.min_score)) best = r;
  return best;
}
