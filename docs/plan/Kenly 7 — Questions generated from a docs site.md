# Kenly 7: questions generated from a docs site

Plan, Dec 19, 2026. Goal: give Kenly a docs site's address and get back a reviewed set of quiz questions. Each question has four options, the right answer, an explanation and a link to the exact docs section that supports it.

Today questions are written by hand, about 45–69 per quiz. Kenly 6 needs domain and tool quizzes for many subjects, which is too much to write by hand. Generation does the first draft; a person still approves every question.

## 1. What goes in, what comes out

**In:**
- the docs site's address (`https://docs.evnx.dev`);
- the kind of quiz: **tool** (evnx CLI) or **domain** ("Environment files and secrets");
- the questions per track (default 15 / 24 / 30 for a pool serving 5 / 8 / 10).

**Out:** draft questions in Kenly's question format (the same Markdown as `content/kenly-quizzes/*.md`, or straight into the admin as drafts). Each draft has:

| Field | Example |
|---|---|
| Track | Expert |
| Question and 4 options, one correct | "What does `evnx sync --direction reverse` do?" |
| Explanation | One or two sentences, in Kenly's own words |
| **Reference** | `https://docs.evnx.dev/cli/commands/sync#direction`, the section the answer comes from |
| Supporting excerpt | A short exact quote from that section. Used only to verify the question; never shown or published |
| Topics | `evnx, sync` |
| Source version | The section's text hash and the date it was read |

## 2. The pipeline

```
docs URL → 1 Collect → 2 Map topics → 3 Draft → 4 Verify → 5 Review → publish
                                                         ↑ re-check when the docs change
```

### Step 1: Collect the docs

1. **Ask first, crawl second.** Use, in this order:
   - `llms.txt` / `llms-full.txt`, which many docs tools now publish for exactly this;
   - `sitemap.xml`;
   - a same-site crawl.
2. **Be polite.** Respect `robots.txt` and a site's terms. Make at most one request a second, cap the run at 500 pages, and identify as `KenlyBot` with a contact URL.
3. **Keep the content only.** Strip navigation, footers and code-copy buttons, but keep headings, their anchors (for deep links) and code blocks.
4. **Save a snapshot** of each section (URL#anchor, text, hash, date read). Every question is tied to a snapshot, so a later change in the docs can be detected.

### Step 2: Map the topics

An LLM reads the section titles and a short summary of each section, then proposes a **coverage plan**: which topics belong in Beginner, Expert and Master, and how many questions each gets. You can edit this plan before any question is drafted. It stops the drafts from bunching on one page, such as the install page.

- **Domain quizzes** draw on several neutral sources: official specifications, MDN, OWASP, the framework docs. A **neutrality rule** applies: a domain question must be answerable without knowing any particular product.
- **Tool quizzes** draw on the tool's own docs, README and changelog.

### Step 3: Draft

For each planned topic, the LLM gets **only the relevant sections** and writes questions as structured JSON with the fields in section 1. It must follow these rules:

- one clearly correct option;
- distractors that are plausible but wrong, and real commands or terms where possible, never made up to look silly;
- no "all of the above";
- the explanation in its own words;
- a reference that must be one of the given section URLs.

The rules are the same style guide used for the current hand-written questions.

### Step 4: Verify automatically

A draft is dropped or flagged when it fails any check:

| Check | How |
|---|---|
| The excerpt exists | The excerpt must appear word for word in the cited snapshot |
| The answer follows from the source | A second, independent LLM call answers the question **using only the cited section**. It must pick the same option, and must not be able to justify another one |
| The link works | HTTP 200, and the anchor exists on the page |
| Not a duplicate | Kenly's near-duplicate check against the quiz's existing questions |
| Format | `validate-questions.ts`: four options, one correct, lengths, track counts |
| Neutral (domain quizzes only) | It fails if the question or correct answer names a product that the question doesn't need |

### Step 5: Review by a person

The drafts that pass land as **draft** questions:
- in the admin's Questions page for a workspace;
- or as a Markdown file in `content/` for Kenly's own quizzes, reviewed as a pull request, the way patch 15 was.

The reviewer sees the question, the reference link and the excerpt side by side, then approves, edits or rejects it. **Nothing is published without a person's approval.**

### Keeping questions current

Kenly re-reads the docs on a schedule (weekly for tool quizzes). When a cited section's hash changes, the questions that cite it are marked **"source changed, check"** in the admin, and the quiz owner gets an email. The question stays live until someone looks at it, unless the cited page has disappeared. In that case it is paused automatically.

## 3. Where it runs

| Phase | Form | Who uses it |
|---|---|---|
| A | **A command in kenly-platform**: `pnpm gen:questions --url https://docs.evnx.dev --kind tool --out content/kenly-quizzes/evnx.draft.md`. It runs on your machine with your API key and writes a draft file for review. | Kenly staff, for Kenly's own 11+ quizzes |
| B | **A background job**: a queue and a worker, because the API Workers can't run minutes-long jobs on the free plan. Drafts appear in the admin, and the owner gets an email when they are ready. | Workspace owners, from **Questions → Generate from docs** |
| C | **Freshness checks**: a scheduled job re-reads the sources and marks changed questions. | Everyone |

Phase A needs no new infrastructure and uses the same review flow as today. Phase B follows once A has produced a few good quizzes.

## 4. Data model additions

- `doc_sources`: workspace, quiz, root URL, kind, schedule, last run, status.
- `doc_sections`: source, URL with anchor, title, text hash, date read. The text is kept only as long as verification needs it.
- `questions` gains: `reference_url`, `source_section_id`, `source_hash`, `origin` (`manual` | `generated`), `review_status` (`draft` | `approved` | `source_changed`).
- **Public result pages** show the **reference link** under each missed question's explanation, as "Learn more". That sends people back to the docs site, which is what a host wants.

## 5. Cost and limits (estimates)

- A 200-page docs site is roughly 300–600k tokens to read once. Mapping topics uses summaries, not full pages. Drafting and verifying about 70 questions reads perhaps 1–2M tokens in total.
- With a mid-sized model, that is a few US dollars per quiz. Verification can use a smaller, cheaper model. I'd measure the real cost on evnx in phase A before quoting any figure to customers.
- Limits for phase B:
  - one generation per quiz per day;
  - 500 pages per source;
  - owners can only generate from domains on their own workspace's allowed-domains list. Kenly staff can use any public docs whose terms allow it.

## 6. Legal and quality guardrails

- **Original wording.** Questions and explanations are written fresh; no docs text is reproduced. The excerpt is a short internal check and is never published. Every question links back to the source.
- **Permission.** Respect `robots.txt` and site terms. For hosted tools, the host owns or controls the docs. For other sites, Kenly generates only from public documentation and links back.
- **Wrong answers are worse than no question.** That is why there are two independent checks (excerpt plus a second answer), a link check, a human review, and the "Report a problem" link on every result.

## 7. First test: evnx

1. Run phase A on `https://docs.evnx.dev` and the evnx README.
2. Compare its drafts with the 69 hand-written and source-checked evnx questions (patch 15). Measure:
   - how many pass verification;
   - how many you approve unchanged;
   - how many were already covered.
3. Use the same run on the `env-and-secrets` domain quiz with neutral sources (OWASP, twelve-factor, the GitHub, Docker and Kubernetes docs) to tune the neutrality rule.

## 8. Decisions to make (asked when this phase starts)

| Question | Recommended | Alternative |
|---|---|---|
| LLM provider | The Claude API, with structured JSON output; one model drafts, another checks | Any provider behind a small interface, so it can be swapped |
| First form | Phase A, the command in the repo | Go straight to the admin button (phase B) |
| Who can generate at first | Kenly staff only | Workspace owners too, behind a flag |
| Reference link on results | Shown as "Learn more" under missed questions | Only in the admin |
