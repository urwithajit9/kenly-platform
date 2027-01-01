// @kenly-dev/astro: integrations: [kenly({ host: "evnx", nudge: { quiz: "kenly/env-and-secrets", paths: ["/"] } })]
import { WIDGET_SRC, nudgeScript } from "./core.js";

export function loaderScript(src = WIDGET_SRC) {
  return `(function(){if(document.querySelector('script[data-kenly]'))return;var s=document.createElement("script");s.src=${JSON.stringify(src)};s.defer=true;s.setAttribute("data-kenly","");document.head.appendChild(s)})();`;
}

export default function kenly(options = {}) {
  if (options.host !== undefined && !/^[a-z0-9-]{2,40}$/.test(options.host)) throw new Error('@kenly-dev/astro: host is your Kenly workspace address, like "evnx"');
  const nudge = options.nudge ? nudgeScript({ host: options.host, ...options.nudge }) : "";
  return {
    name: "@kenly-dev/astro",
    hooks: {
      "astro:config:setup": ({ injectScript, updateConfig }) => {
        injectScript("head-inline", loaderScript(options.src) + nudge);
        // <KenlyQuiz> reads the site-wide host from here.
        updateConfig({ vite: { define: { "import.meta.env.KENLY_HOST": JSON.stringify(options.host ?? "") } } });
      },
    },
  };
}
