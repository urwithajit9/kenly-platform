import { test } from "node:test";
import assert from "node:assert/strict";
import { withKenly } from "../src/index.js";

test("withKenly adds the widget, the host meta, the nudge and keeps existing config", () => {
  const c = withKenly(
    { title: "Docs", head: [["link", { rel: "icon", href: "/f.svg" }]], vue: { template: { compilerOptions: { isCustomElement: (t) => t === "my-el" } } } },
    { host: "evnx", nudge: { quiz: "kenly/env-and-secrets" } },
  );
  assert.equal(c.title, "Docs");
  assert.equal(c.head[0][0], "link");
  assert.deepEqual(c.head[1], ["script", { src: "https://cdn.kenly.dev/widget.js", defer: "" }]);
  assert.deepEqual(c.head[2], ["meta", { name: "kenly-host", content: "evnx" }]);
  assert.match(c.head[3][2], /"mode":"nudge"/);
  const isCE = c.vue.template.compilerOptions.isCustomElement;
  assert.ok(isCE("kenly-quiz") && isCE("my-el") && !isCE("div"));
  assert.equal(withKenly({}, {}).head.length, 1);
});
