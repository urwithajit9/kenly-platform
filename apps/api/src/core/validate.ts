import type { Context } from "hono";

/** zValidator hook: turn zod failures into the shared error shape. */
export function validationHook(result: { success: boolean; error?: { issues: ReadonlyArray<{ path: PropertyKey[]; message: string }> } }, c: Context) {
  if (!result.success) {
    const issue = result.error?.issues[0];
    const where = issue?.path.map(String).join(".") || "body";
    return c.json({ error: { code: "invalid_request", message: `${where}: ${issue?.message ?? "invalid"}` } }, 400);
  }
}
