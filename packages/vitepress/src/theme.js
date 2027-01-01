// .vitepress/theme/index.js:
//   import DefaultTheme from "vitepress/theme"; import { KenlyQuiz } from "@kenly-dev/vitepress/theme";
//   export default { extends: DefaultTheme, enhanceApp({ app }) { app.component("KenlyQuiz", KenlyQuiz) } };
import { defineComponent, h } from "vue";
import { quizAttrs } from "./core.js";

export const KenlyQuiz = defineComponent({
  name: "KenlyQuiz",
  props: { quiz: { type: String, required: true }, mode: String, label: String, theme: String, accent: String, host: String },
  setup(props) {
    return () => {
      const siteHost = typeof document !== "undefined" ? document.querySelector('meta[name="kenly-host"]')?.getAttribute("content") : undefined;
      const clean = Object.fromEntries(Object.entries(props).filter(([, v]) => v !== undefined));
      return h("kenly-quiz", quizAttrs({ host: siteHost ?? undefined, ...clean }));
    };
  },
});
