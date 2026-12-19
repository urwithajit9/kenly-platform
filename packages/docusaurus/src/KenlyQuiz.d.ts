export interface KenlyQuizProps {
  quiz: string;
  mode?: "inline" | "modal";
  label?: string;
  theme?: "auto" | "dark" | "light";
  accent?: string;
  /** Overrides the plugin's host for this quiz. */
  host?: string;
}
export default function KenlyQuiz(props: KenlyQuizProps): unknown;
