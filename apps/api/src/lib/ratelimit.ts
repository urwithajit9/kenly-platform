import type { Bindings } from "../env";

// Uses the Workers rate-limit binding in production (configured per minute in wrangler.toml).
// Locally and in tests a fixed-window counter in memory stands in for it.
const windows = new Map<string, { count: number; reset: number }>();

export async function allow(env: Bindings, key: string, limit: number, windowMs = 60_000): Promise<boolean> {
  if (env.RATE_LIMITER) return (await env.RATE_LIMITER.limit({ key })).success;
  const now = Date.now();
  const w = windows.get(key);
  if (!w || w.reset <= now) {
    windows.set(key, { count: 1, reset: now + windowMs });
    if (windows.size > 50_000) windows.clear();
    return true;
  }
  w.count++;
  return w.count <= limit;
}

export function resetRateLimits() {
  windows.clear();
}
