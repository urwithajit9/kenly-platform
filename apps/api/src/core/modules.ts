// The contract between Kenly Core and product modules. Core scores an attempt; each enabled
// module adds its part of the result. Modules never change the score or the flags.
import type { CompleteResponse } from "@kenly/shared";
import type { Sql } from "postgres";
import type { Bindings } from "../env";
import type { SessionRow } from "./session";

export interface ResultContext {
  sql: Sql;
  env: Bindings;
  session: SessionRow;
  scorePct: number;
  passed: boolean;
  flagged: boolean;
}

export type ResultSlot = Partial<Pick<CompleteResponse, "cta" | "missed" | "consent_text" | "can_claim_badge" | "recommendations">>;

export interface ProductModule {
  name: "leads" | "skills" | "sponsors";
  /** Whether the module is on for this attempt. */
  enabled(s: SessionRow): boolean;
  result(ctx: ResultContext): Promise<ResultSlot>;
}

/** Up to three missed questions with their explanations; Leads adds product hooks. */
export async function coreMissed(ctx: ResultContext): Promise<CompleteResponse["missed"]> {
  return ctx.sql<CompleteResponse["missed"]>`
    select a.position, q.question_text as text, q.explanation, null::text as product_hook
    from session_answers a join questions q on q.id = a.question_id
    where a.session_id = ${ctx.session.id} and not a.is_correct
    order by a.position limit 3`;
}
