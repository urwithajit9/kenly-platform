// Verifies a Supabase access token for the few admin actions that need server-side secrets.
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";
import type { Sql } from "postgres";
import type { Bindings } from "../env";
import { sha256 } from "./crypto";
import { unauthorized } from "./http";

const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

export async function verifyAdminJwt(env: Bindings, token: string | null): Promise<string> {
  if (!token) throw unauthorized("Sign in required");
  let payload: JWTPayload;
  try {
    if (env.SUPABASE_JWT_SECRET) {
      ({ payload } = await jwtVerify(token, new TextEncoder().encode(env.SUPABASE_JWT_SECRET), { audience: "authenticated" }));
    } else {
      const url = `${env.SUPABASE_URL}/auth/v1/.well-known/jwks.json`;
      let jwks = jwksCache.get(url);
      if (!jwks) jwksCache.set(url, (jwks = createRemoteJWKSet(new URL(url))));
      ({ payload } = await jwtVerify(token, jwks, { audience: "authenticated" }));
    }
  } catch {
    throw unauthorized("Session expired, sign in again");
  }
  if (!payload.sub) throw unauthorized();
  return payload.sub;
}

/** Resolve a workspace API key (knk_...) that carries `scope`; records its last use. */
export async function requireApiKey(sql: Sql, key: string | null, scope: "leads:read" | "badges:read"): Promise<string> {
  if (!key?.startsWith("knk_")) throw unauthorized("API key required");
  const [k] = await sql<{ id: string; tenant_id: string; scopes: string[] }[]>`
    select id, tenant_id, scopes from api_keys where key_hash = ${await sha256(key)} and revoked_at is null`;
  if (!k || !k.scopes.includes(scope)) throw unauthorized("API key is not valid");
  await sql`update api_keys set last_used_at = now() where id = ${k.id}`;
  return k.tenant_id;
}
