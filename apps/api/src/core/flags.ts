// Plain-words reasons for a flagged attempt, and when a new attempt can earn a badge.
// The rules are simple and public (see the quiz intro), so naming them helps honest people
// without giving anything away.
import { LIMITS, type FlagInfo } from "@kenly/shared";
import type { Sql } from "postgres";
import type { SessionRow } from "./session";

type Code = FlagInfo["reasons"][number]["code"];
const ORDER: Code[] = ["repeat_client", "cooldown", "too_fast", "over_time"];

export async function flagInfo(sql: Sql, s: SessionRow, flags: string[]): Promise<FlagInfo | null> {
  const codes = ORDER.filter((c) => flags.includes(c));
  if (!codes.length) return null;
  const cfg = s.config;
  const [st] = await sql<{ time_factor: number; last_start: Date }[]>`
    select time_factor,
      (select max(started_at) from sessions o
        where o.quiz_id = s.quiz_id and o.track = s.track and o.client_hash is not distinct from s.client_hash) as last_start
    from sessions s where s.id = ${s.id}`;
  const now = Date.now();
  let retry = 0;
  // Every new attempt inside the cooldown is flagged, this one included, so the wait always applies.
  if (cfg.cooldown_minutes > 0 && st?.last_start) retry = st.last_start.getTime() + cfg.cooldown_minutes * 60_000;

  const reasons = [] as FlagInfo["reasons"];
  for (const code of codes) {
    if (code === "cooldown") {
      reasons.push({ code, message: `This track was started again within ${cfg.cooldown_minutes} minutes of the last attempt.` });
    } else if (code === "too_fast") {
      reasons.push({ code, message: `Answers came faster than ${cfg.min_seconds_per_question} seconds per question on average. Take time to read each question.` });
    } else if (code === "over_time") {
      const secs = cfg.seconds_per_question * (st?.time_factor ?? 1);
      reasons.push({ code, message: `At least one answer took longer than the ${secs}-second limit.` });
    } else {
      reasons.push({ code, message: `This browser finished this quiz ${LIMITS.repeatClientThreshold} or more times in the last 24 hours.` });
      if (s.client_hash) {
        const done = await sql<{ completed_at: Date }[]>`
          select completed_at from sessions
          where quiz_id = ${s.quiz_id} and client_hash = ${s.client_hash}
            and status in ('completed','flagged') and completed_at > now() - interval '24 hours'
          order by completed_at`;
        // Fewer than the threshold must remain inside the window.
        const k = done.length - LIMITS.repeatClientThreshold;
        if (k >= 0 && done[k]) retry = Math.max(retry, done[k]!.completed_at.getTime() + 86_400_000);
      }
    }
  }
  return { reasons, retry_at: retry > now ? new Date(retry).toISOString() : null };
}
