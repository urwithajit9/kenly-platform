---
title: "Turn your docs into a skills check: introducing Kenly"
published: false
description: "Kenly is a free, open platform for embeddable quizzes on documentation sites. Readers test what they learned. You learn what your docs fail to teach."
tags: docs, webdev, opensource, devrel
canonical_url: https://kenly.dev/blog/quizzes-for-your-docs
cover_image: 
---

<!-- Medium: paste from the first heading; Medium ignores the front matter. -->

# Turn your docs into a skills check: introducing Kenly

Most documentation has no feedback loop. People read a page, close the tab, and you never learn whether it worked. Page views tell you someone arrived. They do not tell you if that person understood anything.

Kenly is a small attempt to fix that. It is a free, open platform for embeddable quizzes on documentation sites. You write a few questions about your docs, drop one tag on a page, and readers can check what they learned. You get a clear picture of which ideas land and which do not.

This post explains what Kenly is, why quizzes belong on docs, and how it stays honest and private.

## Why put a quiz on a docs page

A short quiz does three useful things.

**It helps the reader.** Answering a question forces recall, and recall is how people remember. Kenly shows an explanation after each answer, so a wrong answer turns into a short lesson instead of a dead end.

**It helps you.** Per-question results show you where readers get stuck. If most people miss the question about environment variable precedence, the page about precedence needs work. That is a more direct signal than time on page.

**It gives readers something to show.** People like proof that they learned a tool. A badge that anyone can verify is a better reward than a checkmark that only lives in local storage.

## What Kenly is

Kenly is one hosted service at [kenly.dev](https://kenly.dev) with an API at `api.kenly.dev`. The quiz itself is a web component served from `https://cdn.kenly.dev/widget.js`. It is about 7 KB gzipped, uses Shadow DOM so your site styles do not leak in, and has no framework dependency.

Embedding takes two lines:

```html
<script src="https://cdn.kenly.dev/widget.js" defer></script>
<kenly-quiz quiz="your-workspace/your-quiz" mode="modal" theme="auto"></kenly-quiz>
```

There is also a React package, an iframe embed, and a hosted page for every quiz. The next post in this series covers each option in detail.

Kenly is free for every workspace. There is no pricing page. The only limit is an abuse guard: by default, 10,000 quiz sessions per workspace per month.

## Two products on one core

Kenly has one quiz engine and two products built on top of it. A workspace turns products on. Each quiz then turns modules on: leads, badges and sponsors.

### Kenly Leads

Kenly Leads turns a quiz into a consented lead. It is for teams that want to start a conversation with readers who show interest.

- **Score-band calls to action.** You set rules by minimum score. A reader who scores high might see "Try the advanced guide". A reader who scores low might see "Start with the tutorial".
- **Product hooks.** Each question can carry a short hook that appears when someone misses it. For example, a missed question about leaked secrets could point to a feature that scans for them.
- **Optional email opt-in.** If you enable it, readers can leave an email with consent text you write. Nobody is asked for an email to see their score.

### Kenly Skills

Kenly Skills turns a quiz into a verifiable badge. It is for projects that want readers to prove what they learned.

- **Badges.** A person who passes can claim a badge with a six-digit code sent to their email.
- **A badge wall.** Public badges appear on your workspace wall at `kenly.dev/wall/<workspace>`.
- **Optional sponsored recommendations.** You can show one relevant offer after a quiz. More on how that stays fair below.

## How Kenly stays honest

A badge is only useful if people trust it. Kenly makes a few design choices for that reason.

**The answer key never reaches the browser.** Scoring happens on the server. Questions and option order are shuffled. Answers are final once given.

**Attempts differ.** Every quiz has three tracks: Beginner, Expert and Master. By default they serve 5, 8 and 10 questions per attempt. Each track needs at least three times as many questions as it serves, so two attempts rarely look the same.

**Time limits are fair.** Each question has a time limit, 90 seconds by default. Answering over time still counts toward your score, but it cannot earn a badge. Before starting, a person can tick "I need extra time" to double the limit. That choice is never shown on the badge.

**Suspicious attempts do not earn badges.** Very fast answering (a median under 2 seconds) is flagged. So are repeat attempts within a 10-minute cooldown. Owners can also turn on a Cloudflare Turnstile bot check.

**The wording is modest.** A badge says "Passed the Expert track", not "Certified expert". It is a record of a quiz result, not a certification.

**Records are verifiable.** Each badge is an HMAC-signed record. The public verify page at `kenly.dev/verify/<code>` shows "Valid badge", "Record altered" if someone edited it, revoked, or private.

## How Kenly stays private

Kenly sets no cookies and loads no trackers.

When someone claims a badge, Kenly emails them a code. The badge stores only an HMAC of the email address, never the address itself. The holder gets a private manage link by email. With it they can make the badge public, unlisted or private, or delete it.

Sponsored recommendations follow the same rules. A quiz shows at most one offer, matched to topics the person missed. It is always labelled "Sponsored" and never affects the score or the badge. Clicks go through a Kenly redirect, so sponsors see only counts. If a sponsor wants contact details, a separate opt-in box names the sponsor, and the person decides.

Anyone can export or delete their data at [kenly.dev/privacy](https://kenly.dev/privacy).

## Try it

Kenly runs its own example quizzes. Try one to see the flow from start to badge:

- [kenly.dev/q/kenly/git-essentials](https://kenly.dev/q/kenly/git-essentials)
- [kenly.dev/q/kenly/env-and-secrets](https://kenly.dev/q/kenly/env-and-secrets)

When you are ready to add one to your own docs, sign in at [kenly.dev/app](https://kenly.dev/app). A setup wizard walks you through four steps: pick a product, create a quiz, add questions, and publish.

The next post shows how to embed a quiz in plain HTML, React, Docusaurus, VitePress, MkDocs, or an iframe. The third covers writing a question bank and issuing badges.
