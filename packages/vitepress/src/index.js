// @kenly-dev/vitepress: export default withKenly(defineConfig({ … }), { host: "evnx", nudge: { quiz: "kenly/env-and-secrets" } })
import { WIDGET_SRC, nudgeScript } from "./core.js";

export function withKenly(config = {}, options = {}) {
  if (options.host !== undefined && !/^[a-z0-9-]{2,40}$/.test(options.host)) throw new Error('@kenly-dev/vitepress: host is your Kenly workspace address, like "evnx"');
  const head = [...(config.head ?? []), ["script", { src: options.src ?? WIDGET_SRC, defer: "" }]];
  if (options.host) head.push(["meta", { name: "kenly-host", content: options.host }]);
  if (options.nudge) head.push(["script", {}, nudgeScript({ host: options.host, ...options.nudge })]);
  const vue = config.vue ?? {};
  const prev = vue.template?.compilerOptions?.isCustomElement;
  return {
    ...config,
    head,
    vue: {
      ...vue,
      template: {
        ...vue.template,
        compilerOptions: {
          ...vue.template?.compilerOptions,
          // Let Vue leave <kenly-quiz> to the browser.
          isCustomElement: (tag) => tag === "kenly-quiz" || (prev ? prev(tag) : false),
        },
      },
    },
  };
}
