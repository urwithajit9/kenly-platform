import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { nudgeScript, quizAttrs, quizTag } from "../src/core.js";
import plugin, { validateOptions } from "../src/index.js";

test("quiz tag: attributes escaped, snoozeDays renamed, bad ids refused", () => {
  assert.equal(quizTag({ quiz: "kenly/env-and-secrets", label: 'Say "hi" <b>', snoozeDays: 7 }), '<kenly-quiz quiz="kenly/env-and-secrets" label="Say &quot;hi&quot; &lt;b&gt;" snooze-days="7"></kenly-quiz>');
  assert.throws(() => quizAttrs({ quiz: "nope" }), /tenant\/quiz/);
  assert.deepEqual(quizAttrs({ quiz: "a/b", onclick: "x", mode: "" }), { quiz: "a/b" });
});

function runNudge(script, path) {
  const added = [];
  const doc = {
    readyState: "complete",
    querySelector: () => null,
    createElement: () => ({ attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } }),
    body: { appendChild: (e) => added.push(e) },
  };
  vm.runInNewContext(script, { document: doc, location: { pathname: path } });
  return added;
}

test("nudge script adds one nudge element, only on matching paths", () => {
  const s = nudgeScript({ quiz: "kenly/env-and-secrets", host: "evnx", delay: 5, paths: ["/", "/blog/"] });
  const home = runNudge(s, "/");
  assert.equal(home.length, 1);
  assert.deepEqual(home[0].attrs, { quiz: "kenly/env-and-secrets", host: "evnx", mode: "nudge", delay: "5" });
  assert.equal(runNudge(s, "/blog/post-1").length, 1);
  assert.equal(runNudge(s, "/docs/intro").length, 0);
  assert.equal(runNudge(nudgeScript({ quiz: "a/b" }), "/anything").length, 1);
  assert.ok(!nudgeScript({ quiz: "a/b", teaser: "</script><script>alert(1)" }).includes("</script>"));
});

test("docusaurus plugin: widget in head, nudge after body, host shared with components", async () => {
  const p = plugin({}, { host: "evnx", nudge: { quiz: "kenly/env-and-secrets", paths: ["/"] } });
  const tags = p.injectHtmlTags();
  assert.deepEqual(tags.headTags, [{ tagName: "script", attributes: { src: "https://cdn.kenly.dev/widget.js", defer: true } }]);
  assert.match(tags.postBodyTags[0].innerHTML, /"mode":"nudge"/);
  let data;
  await p.contentLoaded({ actions: { setGlobalData: (d) => (data = d) } });
  assert.deepEqual(data, { host: "evnx" });
  assert.deepEqual(plugin({}, {}).injectHtmlTags().postBodyTags, []);
  assert.throws(() => validateOptions({ options: { host: "Bad Host!" } }), /workspace address/);
  assert.throws(() => validateOptions({ options: { nudge: { quiz: "x" } } }), /tenant\/quiz/);
});

test("validateOptions gives Docusaurus the plugin id it needs", () => {
  assert.deepEqual(validateOptions({ options: { host: "evnx" } }), { id: "default", host: "evnx" });
  assert.equal(validateOptions({ options: { id: "second" } }).id, "second");
});
