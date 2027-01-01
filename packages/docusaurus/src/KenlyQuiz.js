// <KenlyQuiz quiz="kenly/env-and-secrets" mode="modal" label="Test your knowledge" /> in MDX.
import { createElement } from "react";
import { usePluginData } from "@docusaurus/useGlobalData";
import { quizAttrs } from "./core.js";

export default function KenlyQuiz(props) {
  const data = usePluginData("@kenly-dev/docusaurus") ?? {};
  const attrs = quizAttrs({ host: data.host ?? undefined, ...props });
  const hosted = `https://kenly.dev/q/${attrs.quiz}${attrs.host ? `?host=${encodeURIComponent(attrs.host)}` : ""}`;
  return createElement("kenly-quiz", attrs, createElement("noscript", null, createElement("a", { href: hosted }, attrs.label ?? "Take the quiz on Kenly")));
}
