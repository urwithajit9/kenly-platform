// Runs against dist, which is what npm users get.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { KenlyQuiz } from "../dist/index.js";

test("dist keeps the use client directive, so Next.js server components can import it", () => {
  assert.match(readFileSync(new URL("../dist/index.js", import.meta.url), "utf8"), /^"use client";/);
});

test("renders the element with its attributes and a noscript link", () => {
  const html = renderToStaticMarkup(createElement(KenlyQuiz, { quiz: "kenly/docker", host: "acme", mode: "nudge", delay: 5, snoozeDays: 7 }));
  assert.match(html, /^<kenly-quiz /);
  for (const attr of ['quiz="kenly/docker"', 'host="acme"', 'mode="nudge"', 'delay="5"', 'snooze-days="7"']) assert.ok(html.includes(attr), attr);
  assert.ok(html.includes('href="https://kenly.dev/q/kenly/docker?host=acme"'));
});
