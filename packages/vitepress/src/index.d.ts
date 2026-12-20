export interface KenlyNudgeOptions {
  quiz: string;
  delay?: number;
  teaser?: string;
  snoozeDays?: number;
  paths?: string[];
  theme?: "auto" | "dark" | "light";
}
export interface KenlyVitePressOptions {
  host?: string;
  nudge?: KenlyNudgeOptions;
  src?: string;
}
export function withKenly<T extends object>(config?: T, options?: KenlyVitePressOptions): T;
