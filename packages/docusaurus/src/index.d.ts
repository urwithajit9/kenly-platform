export interface KenlyNudgeOptions {
  /** "tenant/quiz", e.g. "kenly/env-and-secrets". */
  quiz: string;
  /** Seconds before the card appears (default 5). */
  delay?: number;
  /** The card's question. */
  teaser?: string;
  /** Days a closed card stays away (default 30). */
  snoozeDays?: number;
  /** Only on pages whose path starts with one of these; "/" alone is the home page. Default: every page. */
  paths?: string[];
  theme?: "auto" | "dark" | "light";
}
export interface KenlyPluginOptions {
  /** Your Kenly workspace address when hosting quizzes (badges say "taken on <your site>"). */
  host?: string;
  /** A corner card that offers one quiz. */
  nudge?: KenlyNudgeOptions;
  /** Widget URL; defaults to Kenly's CDN. */
  src?: string;
}
declare function kenlyPlugin(context: unknown, options?: KenlyPluginOptions): { name: string };
export default kenlyPlugin;
