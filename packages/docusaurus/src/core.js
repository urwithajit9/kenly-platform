// Builds the <kenly-quiz> tag and the loader script. Kept dependency-free so every integration can ship it as-is.
export const WIDGET_SRC = "https://cdn.kenly.dev/widget.js";
const ATTRS = ["quiz", "host", "mode", "theme", "accent", "label", "delay", "teaser", "snooze-days", "api", "web"];

/** Escapes a value for an HTML attribute. */
export function escAttr(v) {
  return String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Attributes from options; `snoozeDays` becomes `snooze-days`. Unknown keys are ignored. */
export function quizAttrs(opts = {}) {
  const o = { ...opts };
  if (o.snoozeDays !== undefined) o["snooze-days"] = o.snoozeDays;
  if (!o.quiz || !/^[a-z0-9-]+\/[a-z0-9-]+$/.test(o.quiz)) throw new Error(`Kenly: quiz must look like "tenant/quiz" (got ${JSON.stringify(o.quiz)})`);
  const out = {};
  for (const k of ATTRS) if (o[k] !== undefined && o[k] !== null && o[k] !== "") out[k] = String(o[k]);
  return out;
}

export function quizTag(opts) {
  const a = quizAttrs(opts);
  return `<kenly-quiz ${Object.entries(a).map(([k, v]) => `${k}="${escAttr(v)}"`).join(" ")}></kenly-quiz>`;
}

/**
 * Inline script that adds a nudge <kenly-quiz> to <body> once the page has loaded (for site-wide nudges).
 * `paths`: only on pages whose path starts with one of these, e.g. ["/", "/blog/"] ("/" alone means the home page only).
 */
export function nudgeScript(opts) {
  const { paths, ...rest } = opts;
  const a = quizAttrs({ mode: "nudge", ...rest });
  const match = Array.isArray(paths) && paths.length
    ? `var p=location.pathname,ok=${JSON.stringify(paths)}.some(function(x){return x==="/"?p==="/":p.indexOf(x)===0});if(!ok)return;`
    : "";
  return `(function(){function add(){${match}if(document.querySelector('kenly-quiz[mode="nudge"]'))return;var e=document.createElement("kenly-quiz");var a=${JSON.stringify(a).replace(/</g, "\\u003c")};for(var k in a)e.setAttribute(k,a[k]);document.body.appendChild(e)}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",add);else add()})();`;
}
