import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";

export class ApiError extends Error {
  constructor(public status: ContentfulStatusCode, public code: string, message: string) {
    super(message);
  }
}

export const bad = (message: string, code = "invalid_request") => new ApiError(400, code, message);
export const unauthorized = (message = "Invalid or missing token") => new ApiError(401, "unauthorized", message);
export const forbidden = (message: string, code = "forbidden") => new ApiError(403, code, message);
export const notFound = (message = "Not found") => new ApiError(404, "not_found", message);
export const conflict = (message: string, code = "conflict") => new ApiError(409, code, message);
export const gone = (message = "This session has expired") => new ApiError(410, "expired", message);
export const tooMany = (message = "Too many requests, try again shortly", code = "rate_limited") =>
  new ApiError(429, code, message);

export function errorResponse(c: Context, err: unknown) {
  if (err instanceof ApiError) {
    return c.json({ error: { code: err.code, message: err.message } }, err.status);
  }
  console.error("unhandled", err instanceof Error ? err.stack : err);
  return c.json({ error: { code: "internal", message: "Something went wrong" } }, 500);
}

export function bearer(c: Context): string | null {
  const h = c.req.header("authorization") ?? "";
  const m = h.match(/^Bearer\s+(\S+)$/i);
  return m ? m[1]! : null;
}

/** Cache-Control for edge-cached public responses: one minute in browsers, `seconds` at the edge. */
export const edgeCache = (seconds: number) => `public, max-age=60, s-maxage=${seconds}`;
