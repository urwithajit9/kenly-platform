import type { Sql } from "postgres";

export interface Bindings {
  /** Hyperdrive binding in production; DATABASE_URL is used locally and in tests. */
  HYPERDRIVE?: { connectionString: string };
  DATABASE_URL?: string;
  SUPABASE_URL: string;
  /** Legacy HS256 JWT secret; when unset, tokens are verified against the project's JWKS. */
  SUPABASE_JWT_SECRET?: string;
  /** "kid:secret". Old kids stay verifiable through BADGE_SIGNING_SECRETS_OLD ("kid:secret,kid:secret"). */
  BADGE_SIGNING_SECRET: string;
  BADGE_SIGNING_SECRETS_OLD?: string;
  CLIENT_HASH_SECRET: string;
  TURNSTILE_SECRET?: string;
  TURNSTILE_SITE_KEY?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  ALERT_EMAIL?: string;
  WEB_ORIGIN: string;
  API_ORIGIN: string;
  /** Kill switch: "false" stops new sessions within seconds. */
  SESSIONS_ENABLED?: string;
  RATE_LIMITER?: { limit(opts: { key: string }): Promise<{ success: boolean }> };
}

export interface Deps {
  sql: Sql;
  fetch: typeof fetch;
  renderPng?: (svg: string) => Promise<Uint8Array>;
  sendEmail?: (msg: { to: string; subject: string; text: string }) => Promise<void>;
}

export type AppEnv = {
  Bindings: Bindings;
  Variables: { deps: Deps; sql: Sql; clientHash: string; userId?: string };
};
