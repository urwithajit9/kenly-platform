---
title: "Add a quiz to your docs in 5 minutes (HTML, React, Docusaurus/VitePress/MkDocs, iframe)"
published: false
description: "A hands-on guide to embedding a Kenly quiz in any documentation site, with working code for plain HTML, React, Docusaurus, VitePress, MkDocs and iframes."
tags: docs, webdev, javascript, tutorial
canonical_url: https://kenly.dev/blog/embed-a-quiz-in-your-docs
cover_image: 
---

<!-- Medium: paste from the first heading; Medium ignores the front matter. -->

# Add a quiz to your docs in 5 minutes

Kenly is a free, open platform for embeddable quizzes on documentation sites. This guide shows every way to put a Kenly quiz on a page. Pick the section that matches your stack and skip the rest.

All examples use one of Kenly's own public quizzes, `kenly/git-essentials`. Replace it with `your-workspace/your-quiz` once you have created your own at [kenly.dev/app](https://kenly.dev/app).

## Before you start: allow your origin

Embeds only load on origins you allow. In the admin app, open **Settings** for your product and add your site under **allowed origins**, for example `https://docs.example.com` and `http://localhost:3000` for local work.

Two options always work without this step: the hosted page and the iframe. If you only want to test, start with those.

## Option 1: plain HTML

The widget is a web component. It is about 7 KB gzipped, uses Shadow DOM, and needs no framework. Load the script once, then use the tag wherever you want a quiz.

```html
<script src="https://cdn.kenly.dev/widget.js" defer></script>

<kenly-quiz quiz="kenly/git-essentials" mode="modal" theme="auto"></kenly-quiz>
```

### Attributes

| Attribute | Values | Notes |
|---|---|---|
| `quiz` | `workspace/quiz` | Required. |
| `mode` | `inline`, `modal`, `page` | `modal` shows a button that opens the quiz. |
| `label` | any text | Button text in `modal` mode. |
| `theme` | `auto`, `dark`, `light` | `auto` follows the reader's system setting. |
| `accent` | hex color | For example `#4F46E5`. |

A modal with a custom button and your brand color:

```html
<kenly-quiz
  quiz="kenly/git-essentials"
  mode="modal"
  label="Test your Git basics"
  theme="auto"
  accent="#4F46E5"
></kenly-quiz>
```

An inline quiz that sits in the flow of the page:

```html
<kenly-quiz quiz="kenly/git-essentials" mode="inline" theme="light"></kenly-quiz>
```

### Listen to events

The widget fires DOM events. They bubble and are composed, so they cross the Shadow DOM boundary and you can listen on the element or on `document`.

| Event | `detail` |
|---|---|
| `kenly:start` | `{ track, total }` |
| `kenly:answer` | `{ position, correct }` |
| `kenly:complete` | `{ scorePct, band, passed, track }` |
| `kenly:cta-click` | `{ type, value }` |
| `kenly:badge` | `{ code, verifyUrl }` |

```html
<script>
  const quiz = document.querySelector("kenly-quiz");

  quiz.addEventListener("kenly:start", (e) => {
    console.log(`Started ${e.detail.track} track, ${e.detail.total} questions`);
  });

  quiz.addEventListener("kenly:complete", (e) => {
    const { scorePct, passed, track } = e.detail;
    console.log(`${track}: ${scorePct}% (${passed ? "passed" : "not passed"})`);
  });

  quiz.addEventListener("kenly:badge", (e) => {
    console.log("Badge issued:", e.detail.verifyUrl);
  });
</script>
```

Because the events bubble, one listener on `document` covers every quiz on the page:

```js
document.addEventListener("kenly:complete", (e) => {
  console.log(e.target.getAttribute("quiz"), e.detail.scorePct);
});
```

A common use is to reveal a "next steps" section once a reader finishes:

```html
<section id="next-steps" hidden>
  <h2>Next steps</h2>
  <p>Nice work. Continue with <a href="/guides/branching">branching</a>.</p>
</section>

<script>
  document.addEventListener("kenly:complete", (e) => {
    if (e.detail.passed) {
      document.getElementById("next-steps").hidden = false;
    }
  });
</script>
```

## Option 2: React

Install the package:

```bash
npm install @kenly-dev/react
```

Use the component. It loads the widget script for you, so you do not need a `<script>` tag.

```jsx
import { KenlyQuiz } from "@kenly-dev/react";

export default function GitQuiz() {
  return (
    <KenlyQuiz
      quiz="kenly/git-essentials"
      mode="inline"
      theme="auto"
      onComplete={(r) => console.log("Score:", r.scorePct, "Passed:", r.passed)}
      onBadge={(b) => console.log("Verify at:", b.verifyUrl)}
    />
  );
}
```

Supported props: `quiz`, `mode`, `theme`, `accent`, `label`, `onStart`, `onComplete`, `onCtaClick`, `onBadge`. The callbacks receive the same data as the matching DOM events.

A modal version with a custom button:

```jsx
<KenlyQuiz
  quiz="kenly/git-essentials"
  mode="modal"
  label="Check your understanding"
  accent="#4F46E5"
/>
```

## Option 3: Docusaurus

You have two choices. Since Docusaurus pages are React and MDX, the simplest is the React package from Option 2:

```mdx
---
title: Git basics
---

import { KenlyQuiz } from "@kenly-dev/react";

# Git basics

Your page content here.

<KenlyQuiz quiz="kenly/git-essentials" mode="modal" label="Test yourself" />
```

If you prefer the plain tag, load the script once for the whole site. For example, in `docusaurus.config.js`:

```js
// docusaurus.config.js (excerpt)
export default {
  // ...your existing config
  scripts: [
    { src: "https://cdn.kenly.dev/widget.js", defer: true },
  ],
};
```

Then use the tag in any `.mdx` page:

```mdx
## Check your understanding

<kenly-quiz quiz="kenly/git-essentials" mode="inline" theme="auto"></kenly-quiz>
```

## Option 4: VitePress

VitePress compiles Markdown with Vue, so tell Vue that `kenly-quiz` is a custom element, and add the script to the site head. For example, in `.vitepress/config.mts`:

```ts
// .vitepress/config.mts (excerpt)
import { defineConfig } from "vitepress";

export default defineConfig({
  // ...your existing config
  head: [
    ["script", { src: "https://cdn.kenly.dev/widget.js", defer: "" }],
  ],
  vue: {
    template: {
      compilerOptions: {
        isCustomElement: (tag) => tag.startsWith("kenly-"),
      },
    },
  },
});
```

Then use the tag in any Markdown page:

```md
## Check your understanding

<kenly-quiz quiz="kenly/git-essentials" mode="inline" theme="auto"></kenly-quiz>
```

## Option 5: MkDocs

MkDocs (including Material for MkDocs) passes raw HTML through Markdown. Add the script with `extra_javascript`. For example, in `mkdocs.yml`:

```yaml
# mkdocs.yml (excerpt)
extra_javascript:
  - https://cdn.kenly.dev/widget.js
```

Then put the tag on its own lines in any page, with a blank line before and after:

```md
## Check your understanding

<kenly-quiz quiz="kenly/git-essentials" mode="modal" label="Test yourself"></kenly-quiz>

More content continues here.
```

## Option 6: iframe

If you cannot add scripts, for example on a locked-down CMS, use an iframe. It works without an allowed origin.

```html
<iframe
  src="https://kenly.dev/embed/kenly/git-essentials"
  title="Git essentials quiz"
  style="width:100%;min-height:640px;border:0"
></iframe>
```

The iframe does not expose the DOM events from Option 1. Use the web component or the React package if you need them.

## Option 7: just link to it

Every quiz also has a hosted page. Link to it from a README, a newsletter, or the end of a tutorial:

```md
[Take the Git essentials quiz](https://kenly.dev/q/kenly/git-essentials)
```

## Optional: verify your domain

Verified domains can appear in the public directory at [kenly.dev/directory](https://kenly.dev/directory). Verify with either a DNS record or a meta tag. The admin app gives you the token.

DNS TXT record:

```text
Name:  _kenly.docs.example.com
Value: kenly-verify=<token>
```

Or a meta tag in your site head:

```html
<meta name="kenly-verification" content="<token>">
```

## Troubleshooting

- **The quiz does not appear.** Check that your current origin, including the port for local work, is in the allowed origins list. Test with the hosted page to rule out quiz setup problems.
- **Nothing happens in VitePress.** Confirm the `isCustomElement` setting, then restart the dev server.
- **Raw tag shows as text in MkDocs.** Keep the tag on its own lines with blank lines around it.
- **Events never fire.** Make sure you attach listeners to `kenly-quiz` elements, not an iframe.

## What readers see

Whatever method you use, the flow is the same. Readers pick a track (Beginner, Expert or Master), answer shuffled questions, and see an explanation after each answer. Scoring happens on the server. Kenly sets no cookies and loads no trackers.

The next post covers the admin side: writing a question bank, publishing, and issuing verifiable badges.
