// Verifies a Supabase access token for the few admin actions that need server-side secrets.
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";
import type { Bindings } from "../env";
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
