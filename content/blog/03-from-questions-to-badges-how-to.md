---
title: "How to write a question bank, publish a quiz, and issue verifiable badges with Kenly"
published: false
description: "A step-by-step admin guide to Kenly: question formats, tracks, the pool rule, time limits, CTA rules, sponsors, analytics, the API and webhooks."
tags: docs, devrel, tutorial, opensource
canonical_url: https://kenly.dev/blog/from-questions-to-badges-how-to
cover_image: 
---

<!-- Medium: paste from the first heading; Medium ignores the front matter. -->

# How to write a question bank, publish a quiz, and issue verifiable badges with Kenly

Kenly is a free, open platform for embeddable quizzes on documentation sites. The previous post showed how to embed a quiz. This one covers everything before and after: writing questions, setting up tracks, publishing, issuing badges, and reading results.

Everything here happens in the admin app at [kenly.dev/app](https://kenly.dev/app).

## Step 1: run the setup wizard

The first time you sign in, a wizard walks you through four steps:

1. **Product.** Turn on Kenly Leads, Kenly Skills, or both for your workspace.
2. **Quiz.** Name the quiz. Its address becomes `your-workspace/your-quiz`.
3. **Questions.** Write them in the app or import a file.
4. **Publish.** Make the quiz live.

Each quiz then turns modules on or off: **leads**, **badges** and **sponsors**. A quiz for a getting-started page might use badges only. A quiz on a product page might use leads only.

## Step 2: plan your tracks

Every quiz has three tracks: **Beginner**, **Expert** and **Master**. By default an attempt serves 5, 8 and 10 questions per track.

Kenly enforces a **pool rule**: each track needs at least three times the questions it serves. With the defaults, that means:

| Track | Questions per attempt | Minimum pool |
|---|---|---|
| Beginner | 5 | 15 |
| Expert | 8 | 24 |
| Master | 10 | 30 |

The rule exists so that attempts differ. Kenly picks questions from the pool and shuffles both question and option order. A larger pool also makes it harder to pass by memorizing.

A good split: Beginner covers what the quick start teaches, Expert covers configuration and common errors, Master covers edge cases and the reasons behind design choices.

## Step 3: write the questions

You can write questions in the app, but a file in your repo is easier to review. Kenly imports JSON, CSV and Markdown.

### Markdown format

Markdown reads well in a pull request. Each question is a level-two heading with the track in brackets and a stable id.

```md
## [Beginner] q1
Which file should never be committed?
- [ ] .env.example
- [x] .env
> Explanation: .env holds real secrets. Commit .env.example with placeholder values instead.
> Hook: Our CLI can scan your repo for committed secrets.
> Topics: env, secrets

## [Expert] q2
Where should a CI pipeline read production secrets from?
- [ ] A .env file committed to a private branch
- [x] The CI provider's secret store
- [ ] A comment in the workflow file
> Explanation: Secret stores keep values out of the repo and out of logs.
> Topics: secrets, ci
```

- `- [x]` marks the correct option. `- [ ]` marks the others.
- `> Explanation:` shows after the reader answers, right or wrong.
- `> Hook:` is a product hook. It shows only when someone misses the question, and only on quizzes with the leads module.
- `> Topics:` is a comma-separated list. Topics drive sponsored recommendations, so tag them carefully.

### CSV format

CSV suits spreadsheets. The columns are:

```text
id, level, question, option_1, option_2, option_3, option_4, option_5, option_6, correct_index, explanation, product_hook, topics
```

`correct_index` is 0-based. Leave unused option columns empty.

```csv
id,level,question,option_1,option_2,option_3,option_4,option_5,option_6,correct_index,explanation,product_hook,topics
q1,Beginner,Which file should never be committed?,.env.example,.env,,,,,1,.env holds real secrets.,Our CLI can scan your repo for committed secrets.,"env, secrets"
```

### Updating and duplicates

Ids matter. Re-uploading a file with the same ids updates those questions in place, so you can keep the file in your docs repo and import it after each change. Exact duplicates are rejected. Near-duplicates are flagged for you to review.

### Tips for good questions

- Test one idea per question.
- Make wrong options plausible. Use mistakes you have seen in issues.
- Write the explanation for someone who got it wrong.
- Avoid "all of the above". Option order is shuffled.

## Step 4: set the rules

### Pass mark

The default pass mark is 80%.

### Time limits

Each question has a time limit, 90 seconds by default. Set it to 0 to turn it off. Answering over time still counts toward the score but cannot earn a badge.

Before starting, a reader can tick "I need extra time" to double the limit. This is never shown on the badge. Leave it available; it costs you nothing and helps people who need it.

### Integrity checks

These run automatically:

- Answers are final once given.
- Scoring happens on the server. The answer key never reaches the browser.
- Very fast answering (a median under 2 seconds) is flagged and cannot earn a badge.
- Repeat attempts within a 10-minute cooldown are flagged and cannot earn a badge.

You can also turn on a Cloudflare Turnstile bot check.

## Step 5: configure Kenly Leads (optional)

With the leads module on, add **CTA rules by minimum score**. Kenly shows the rule for the highest band the reader reached. For example:

| Minimum score | Call to action |
|---|---|
| 0% | "Start with the quick start guide" |
| 60% | "Read the configuration reference" |
| 90% | "Book a call about team setup" |

Product hooks from your questions appear on missed answers. If you turn on the email opt-in, write clear consent text. Readers always see their score whether or not they opt in.

## Step 6: configure badges (Kenly Skills)

With the badges module on, a reader who passes can claim a badge:

1. They enter their email and receive a six-digit code.
2. They enter the code and get the badge.

The badge stores only an HMAC of the email, never the address. There is one badge per person, quiz and track.

Each badge is an HMAC-signed record with a public verify page at `kenly.dev/verify/<code>`. The page shows "Valid badge", "Record altered" if someone edited it, revoked, or private.

Holders get a private manage link by email. With it they can make the badge public, unlisted or private, or delete it. They also get a 1200x630 PNG image for a README or LinkedIn, and a ready-made README Markdown snippet.

Badge wording is honest: "Passed the Expert track", not a certification. Public badges appear on your badge wall at `kenly.dev/wall/<your-workspace>`. Link to it from your docs to show the community that learns there.

## Step 7: add sponsored recommendations (optional)

With the sponsors module on, a reader may see **at most one** offer after the quiz. It is matched to the topics of questions they missed, always labelled "Sponsored", and never affects score or badge.

You choose the source:

- **Your own offers**, such as your paid course or a partner's tool.
- **Kenly marketplace offers**, which Kenly reviews.
- **Both.**

Clicks go through a Kenly redirect, so sponsors see only counts. An optional separate opt-in box names the sponsor, so readers know who gets their details.

## Step 8: publish and embed

Publish from the wizard or the quiz page. Add your docs site under allowed origins, then embed:

```html
<script src="https://cdn.kenly.dev/widget.js" defer></script>
<kenly-quiz quiz="your-workspace/your-quiz" mode="modal" theme="auto"></kenly-quiz>
```

The hosted page `https://kenly.dev/q/your-workspace/your-quiz` works with no setup.

## Step 9: read the analytics

The analytics page shows views, starts, completions, pass rate and lead opt-in. Two reports are worth checking weekly:

- **Per-question performance.** A question most people miss points to a docs page that needs work, or a question that needs rewriting.
- **Where attempts start.** This shows which pages drive quiz attempts.

A Kenly Skills section covers badge activity.

## Step 10: connect the API and webhooks

### API

Create an API key in the admin app. Keys start with `knk_`. Use them to read leads and badges:

```bash
curl -H "Authorization: Bearer knk_your_key" https://api.kenly.dev/v1/leads
curl -H "Authorization: Bearer knk_your_key" https://api.kenly.dev/v1/badges
```

### Webhooks

Kenly sends four events: `lead.created`, `certificate.issued`, `sponsor.click` and `sponsor_lead.created`. Failed deliveries are retried up to five times.

Each request has a `Kenly-Signature` header in the form `t=…,v1=…`. The `v1` value is an HMAC-SHA256 over `t.body`: the timestamp, a dot, and the raw request body. Verify it before you trust the payload. A minimal Node.js example with Express, assuming a hex-encoded signature:

```js
import crypto from "node:crypto";
import express from "express";

const app = express();
const SECRET = process.env.KENLY_WEBHOOK_SECRET;

app.post("/webhooks/kenly", express.raw({ type: "*/*" }), (req, res) => {
  const header = req.get("Kenly-Signature") || "";
  const parts = Object.fromEntries(
    header.split(",").map((p) => p.trim().split("="))
  );

  const expected = crypto
    .createHmac("sha256", SECRET)
    .update(`${parts.t}.${req.body.toString("utf8")}`)
    .digest("hex");

  const given = Buffer.from(parts.v1 || "");
  const valid =
    given.length === expected.length &&
    crypto.timingSafeEqual(given, Buffer.from(expected));

  if (!valid) return res.status(400).send("Invalid signature");

  const event = JSON.parse(req.body);
  console.log("Kenly event:", event);
  res.sendStatus(200);
});

app.listen(3000);
```

Use the raw body. Parsing JSON first and re-serializing it changes the bytes and breaks the signature.

## Privacy, in one line for your readers

Kenly sets no cookies and loads no trackers. Anyone can export or delete their data at [kenly.dev/privacy](https://kenly.dev/privacy). Link to it from your docs page.

## Limits

Kenly is free for every workspace. The default abuse limit is 10,000 quiz sessions per workspace per month.

To see a finished setup, take one of Kenly's own quizzes: `kenly/git-essentials` or `kenly/env-and-secrets`.
