export interface KenlyNudgeOptions {
  quiz: string;
  delay?: number;
  teaser?: string;
  snoozeDays?: number;
  /** Only on pages whose path starts with one of these; "/" alone is the home page. */
  paths?: string[];
  theme?: "auto" | "dark" | "light";
}
export interface KenlyAstroOptions {
  host?: string;
  nudge?: KenlyNudgeOptions;
  src?: string;
}
export function loaderScript(src?: string): string;
export default function kenly(options?: KenlyAstroOptions): { name: string; hooks: Record<string, unknown> };
