// Session helpers shared by core routes and product modules.
import { DEFAULT_QUIZ_CONFIG, type QuizConfig, type QuizModules, type Track } from "@kenly/shared";
import type { Sql } from "postgres";
import { sha256 } from "./crypto";
import { forbidden, gone, unauthorized } from "./http";

export interface SessionRow {
  id: string;
  tenant_id: string;
  quiz_id: string;
  track: Track;
  status: "in_progress" | "completed" | "expired" | "flagged";
  question_ids: string[];
  option_orders: number[][];
  client_hash: string | null;
  expires_at: Date;
  score_pct: number | null;
  total_questions: number;
  flags: string[];
  config: QuizConfig;
  /** Effective modules: the quiz's choice, limited by the workspace's products. */
  modules: QuizModules;
}

export function hostOf(origin: string | undefined | null): string | null {
  if (!origin) return null;
  try {
    return new URL(origin).host;
  } catch {
    return null;
  }
}

export function normaliseOrigin(o: string): string {
  try {
    return new URL(o).origin;
  } catch {
    return o;
  }
}

export async function event(sql: Sql, tenantId: string, quizId: string | null, sessionId: string | null, name: string, props: Record<string, unknown> = {}) {
  await sql`insert into events (tenant_id, quiz_id, session_id, name, props)
    values (${tenantId}, ${quizId}, ${sessionId}, ${name}, ${sql.json(props as never)})`;
}

/** Load the session behind a bearer token. Expired sessions are marked and refused. */
export async function loadSession(sql: Sql, id: string, token: string | null): Promise<SessionRow> {
  if (!token || !/^[0-9a-f-]{36}$/i.test(id)) throw unauthorized();
  const hash = await sha256(token);
  const [s] = await sql<SessionRow[]>`
    select s.id, s.tenant_id, s.quiz_id, s.track, s.status, s.question_ids, s.option_orders, s.client_hash,
      s.expires_at, s.score_pct, s.total_questions, s.flags, q.config, quiz_effective_modules(q.id) as modules
    from sessions s join quizzes q on q.id = s.quiz_id
    where s.id = ${id} and s.token_hash = ${hash}`;
  if (!s) throw unauthorized();
  if (s.status === "expired") throw gone();
  if (s.status === "in_progress" && s.expires_at.getTime() < Date.now()) {
    await sql`update sessions set status = 'expired' where id = ${id} and status = 'in_progress'`;
    throw gone();
  }
  s.config = { ...DEFAULT_QUIZ_CONFIG, ...s.config };
  return s;
}

/** Refuse a product endpoint when its module is off for this quiz. */
export function requireModule(s: Pick<SessionRow, "modules">, module: keyof QuizModules) {
  if (!s.modules[module]) throw forbidden(`This quiz does not use ${module}`, "module_disabled");
}
