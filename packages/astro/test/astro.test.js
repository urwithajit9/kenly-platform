import { test } from "node:test";
import assert from "node:assert/strict";
import kenly, { loaderScript } from "../src/index.js";

test("astro integration injects the loader and the nudge, and exposes the host", () => {
  const scripts = [];
  let config;
  kenly({ host: "evnx", nudge: { quiz: "kenly/env-and-secrets", paths: ["/"] } }).hooks["astro:config:setup"]({
    injectScript: (stage, code) => scripts.push([stage, code]),
    updateConfig: (c) => (config = c),
  });
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0][0], "head-inline");
  assert.match(scripts[0][1], /cdn\.kenly\.dev\/widget\.js/);
  assert.match(scripts[0][1], /"mode":"nudge"/);
  assert.equal(config.vite.define["import.meta.env.KENLY_HOST"], '"evnx"');
  assert.doesNotMatch(loaderScript("https://x.test/w.js"), /cdn\.kenly/);
  assert.throws(() => kenly({ host: "UPPER" }), /workspace address/);
});
