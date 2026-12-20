// @kenly/docusaurus: plugins: [["@kenly/docusaurus", { host: "evnx", nudge: { quiz: "kenly/env-and-secrets", paths: ["/"] } }]]
import { WIDGET_SRC, nudgeScript } from "./core.js";

export default function kenlyPlugin(_context, options = {}) {
  const src = options.src ?? WIDGET_SRC;
  return {
    name: "@kenly/docusaurus",
    async contentLoaded({ actions }) {
      // Read by <KenlyQuiz> so every quiz on the site runs with the same host.
      actions.setGlobalData({ host: options.host ?? null });
    },
    injectHtmlTags() {
      return {
        headTags: [{ tagName: "script", attributes: { src, defer: true } }],
        postBodyTags: options.nudge ? [{ tagName: "script", innerHTML: nudgeScript({ host: options.host, ...options.nudge }) }] : [],
      };
    },
  };
}

export function validateOptions({ options }) {
  if (options.host !== undefined && !/^[a-z0-9-]{2,40}$/.test(options.host)) throw new Error("@kenly/docusaurus: host is your Kenly workspace address, like \"evnx\"");
  if (options.nudge) nudgeScript({ host: options.host, ...options.nudge }); // throws on a bad quiz id
  return options;
}
