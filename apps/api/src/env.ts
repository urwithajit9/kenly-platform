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
  /** kenly-qgen job API (Modal), e.g. https://<ws>--kenly-qgen-api.us-east.modal.run, and its bearer token. */
  QGEN_API_URL?: string;
  QGEN_API_TOKEN?: string;
  EMAIL_FROM?: string;
  ALERT_EMAIL?: string;
  WEB_ORIGIN: string;
  API_ORIGIN: string;
  /** Kill switch: "false" stops new sessions within seconds. */
  SESSIONS_ENABLED?: string;
  RATE_LIMITER?: { limit(opts: { key: string }): Promise<{ success: boolean }> };
  /** Badge PNGs are rendered by the Supabase Edge Function at this URL when set (free-plan Workers
   *  lack the CPU for resvg); otherwise in the Worker. PNG_RENDER_KEY authenticates the call. */
  PNG_RENDER_URL?: string;
  PNG_RENDER_KEY?: string;
  /** R2 bucket holding rendered badge PNGs, so each image is rendered once. */
  BADGE_IMAGES?: {
    get(key: string): Promise<{ arrayBuffer(): Promise<ArrayBuffer> } | null>;
    put(key: string, value: Uint8Array, opts?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  };
}

export interface Deps {
  sql: Sql;
  fetch: typeof fetch;
  renderPng?: (svg: string) => Promise<Uint8Array>;
  /** Store for rendered PNGs, keyed by badge code and SVG hash. */
  pngCache?: { get(key: string): Promise<Uint8Array | null>; put(key: string, png: Uint8Array): Promise<void> };
  sendEmail?: (msg: { to: string; subject: string; text: string; html?: string }) => Promise<void>;
  /** Set when the deps belong to one request (the Worker): closes its database pool afterwards. */
  end?: () => Promise<void>;
}

export type AppEnv = {
  Bindings: Bindings;
  Variables: { deps: Deps; sql: Sql; clientHash: string; userId?: string };
};
