# Kenly 6: domain quizzes, hosts and integrations

Plan, Dec 19, 2026. It follows plan documents 1–5 and changes how tool sites use Kenly.

## 1. The idea

People who land on a tool's site often don't know the tool yet, but they know its domain. Someone on evnx.dev may never have heard of evnx, but they know `.env` files. So the order is:

1. **Domain quiz first.** For example, "Environment files and secrets", "Workflow automation" or "Containers". Anyone who knows the domain can pass and earn a badge.
2. **Then the tool, as a recommendation.** The result page shows the host site's tool ("Try evnx", with its install command) as the next step.
3. **Then more badges on Kenly.** The tool's own quiz (evnx CLI) and related domain quizzes on kenly.dev.

All quizzes live on Kenly, and Kenly writes and maintains the questions. A tool site only **hosts**: it links to or embeds a Kenly quiz and adds its own recommendation. Later, when Kenly has users, a tool's maintainers can be offered their own workspace and take over their tool quiz.

## 2. Decisions (Dec 19, 2026)

| Question | Choice | Notes |
|---|---|---|
| Who owns the quizzes | **Kenly**, for both domain and tool quizzes (e.g. `kenly/env-and-secrets`, `kenly/evnx-cli`) | One question bank per subject, kept current by Kenly. |
| How tool sites use them | **As hosts**: link, pop-up dialog, or a redirect to kenly.dev with a return link | No quiz copies. A host workspace holds only its domains, its recommendation and its analytics. |
| Later: tools own their quiz | Supported. A tool quiz can move to the tool's workspace (section 7) | Badges already issued stay valid. |
| Badge text for a hosted attempt | **"Kenly · taken on evnx.dev"** | Caveat in section 4.4. |
| Integrations, in order | **Next.js + MDX**, then **Docusaurus** and **Astro Starlight**, then **VitePress**, then guides for **Mintlify** and **plain HTML** (Hugo, MkDocs, Sphinx) | Next.js first because evnx.dev and docs.evnx.dev run on it. |
| Questions per attempt | 5 / 8 / 10 (Beginner / Expert / Master) for every Kenly quiz, pools 15 / 24 / 30 | All 11 Kenly quizzes serve 4 / 5 / 6 today. Each needs 24 more questions. Start with `env-and-secrets` and `evnx-cli` (section 6). |
| Leads opt-in for evnx | Off for now | As decided in the evnx plan. |

## 3. The three ways a host uses a quiz

| Mode | What the visitor sees | Best for |
|---|---|---|
| **Dialog** (`mode="modal"`; exists) | A button on the host's page opens the quiz in a dialog over it. Closing it, at any point, leaves the visitor where they were. | Docs pages and landing pages. Nobody leaves the site. |
| **Nudge** (`mode="nudge"`; new) | A small corner card after 25 s or halfway down the page: "Know .env files? Get a badge in 2 minutes". **Take the quiz** opens the dialog. It also has **Not now** (hides it for 7 days) and **Don't show again**. | Telling every visitor the quiz exists, without covering the content. |
| **Link with return** (`mode="link"` or a plain link; new) | A link to the hosted quiz on kenly.dev. A **"Back to evnx.dev"** bar is on top the whole time, and the result page has a **Back to evnx.dev** button. This works whether the visitor finishes, fails or quits. | Sites that can't run scripts (GitBook, some Mintlify setups), READMEs, emails and social posts. |

**Link format:**

```
https://kenly.dev/q/kenly/env-and-secrets?host=evnx&return=https%3A%2F%2Fevnx.dev%2Fdocs
```

The `return` address must be on one of the host's allowed domains. Kenly ignores any other address, so the link can't be used to send people to an unrelated site.

## 4. What changes in Kenly

### 4.1 Host settings (a section on the workspace's admin pages)

- **Allowed domains:** these exist already, e.g. `evnx.dev`, `docs.evnx.dev`.
- **Hosted quizzes:** pick Kenly quizzes to host, e.g. `kenly/env-and-secrets` and `kenly/evnx-cli`. For each one:
  - **Recommendation card:** headline, one line of text, and an action, which is a link, a command to copy (`curl -fsSL https://evnx.dev/install.sh | bash`) or a signup. It can differ by score band, like the CTA rules quizzes have today.
  - **Next badges:** up to 3 quizzes to suggest after the result, e.g. "evnx CLI" after the domain quiz.

### 4.2 The result page of a hosted attempt

1. Score and badge claim, as today.
2. **"Recommended by evnx.dev"**: the host's card, always labelled with the host's name so nobody mistakes it for Kenly's own advice.
3. **"Earn your next badge"**: the host's next badges, then related Kenly quizzes.
4. **"Back to evnx.dev"**, in link mode, or **Close**, in dialog mode.

### 4.3 How a hosted attempt is recognised

- **Embeds** (dialog, nudge): `<kenly-quiz quiz="kenly/env-and-secrets" host="evnx">`. The API accepts `host` only when the page's origin is one of that host's allowed domains.
- **Links:** `?host=evnx&return=…`. The return address is checked against the host's domains.
- The attempt records the host and its domain. The host's Analytics page then shows its own numbers for Kenly's quizzes:
  - starts, completions and pass rates;
  - clicks on its recommendation and next badges;
  - badges claimed.

  It never shows anyone's email address.

### 4.4 The badge

- **Header:** "Kenly · taken on evnx.dev", from the domain recorded on the attempt. It's stored on the badge and covered by its signature, so it can't be changed afterwards.
- **Caveat:** with dialog and nudge, the browser proves which site the quiz ran on. With a plain link it can't: anyone can copy the link and post it elsewhere. If that's misused, those badges can say **"via evnx.dev"** instead. I'd decide that after launch, from real use.
- **No host:** the badge says just "Kenly", as now.

### 4.5 Widget and hosted page

- New attributes: `host`, `mode="nudge"`, `mode="link"`, plus `delay` and `label` for the nudge.
- The hosted quiz page (kenly.dev/q/…) reads `host` and `return` and shows the "Back to …" bar.
- Size budget: the widget stays under 12 KB gzipped (7.6 KB today).

## 5. Integrations for docs tools

The script and tag work on any site. Each integration makes it a one-line import, and the admin's **Embed** page gets a tab per tool with the code already filled in (quiz, host, mode).

| Tool | What ships | Effort |
|---|---|---|
| **Next.js + MDX** (App Router, next-mdx-remote) | `@kenly/react` gains `host` and `mode`. Guide: load the script with `next/script`, put `<KenlyQuiz>` in the MDX components map, add the nudge to the root layout. Tested on evnx.dev first. | ½ day |
| **Docusaurus** | `@kenly/docusaurus` plugin: adds the script to every page and makes `<KenlyQuiz>` available in MDX without imports. Options in `docusaurus.config.js`: quiz, host, nudge. | ¾ day |
| **Astro / Starlight** | `@kenly/astro` integration: injects the script, plus a `KenlyQuiz.astro` component for `.mdx`/`.astro` pages. | ¾ day |
| **VitePress** | `@kenly/vitepress`: a theme plugin that registers `<KenlyQuiz>` and adds the script to the head. | ½ day |
| **Mintlify** | Guide: Mintlify loads custom `.js` files from the docs repo, so the script goes there and the tag goes in MDX. Link mode is the fallback. | guide |
| **Plain HTML** (Hugo, MkDocs Material, Sphinx, Jekyll) | Guides: a Hugo shortcode, an MkDocs theme override, a Sphinx `raw` block, a Jekyll include. | guide |
| **GitBook and others without scripts** | Link mode with return. | guide |

Every integration gets a small example site in the kenly-platform repo, built in CI, so a framework update that breaks the embed is caught before customers see it.

## 6. Questions

All 11 Kenly quizzes serve 4 / 5 / 6 questions from pools of 12 / 15 / 18. Moving to 5 / 8 / 10 needs pools of 15 / 24 / 30: **+3 Beginner, +9 Expert and +12 Master per quiz, 24 each, 264 in all.**

| Order | Quiz | Why first |
|---|---|---|
| 1 | `env-and-secrets` (domain) | The quiz evnx.dev hosts first. |
| 2 | `evnx-cli` (tool) | evnx's next badge after the domain quiz. |
| 3+ | The other 9 | One a week, starting with the ones that get the most starts. |

Until a quiz has its new questions, it keeps 4 / 5 / 6. Raising the counts before the pools are big enough would be refused anyway ("This track does not have enough questions yet").

Every new question cites its source in the explanation and goes through `validate-questions.ts`. The near-duplicate check runs on upload.

## 7. Later: a tool takes over its quiz

When a tool's maintainers sign up, Kenly can **move** their tool quiz (e.g. `kenly/evnx-cli` → `evnx/evnx-cli`) into their workspace:

- Old links redirect to the new address.
- Badges already issued keep their code and stay valid.
- From then on, new badges read "Kenly · evnx".

Domain quizzes stay with Kenly, so they remain neutral.

## 8. Phases

| Phase | Work | Effort |
|---|---|---|
| 1. Hosts | Host settings, `host` on embeds and links, return links, the result cards, "taken on" on badges (with the signature), host analytics, tests | 2–3 days |
| 2. Nudge and link modes | Widget modes, the "Back to …" bar on hosted pages | 1 day |
| 3. evnx goes live | evnx workspace as host; 24 + 24 questions for `env-and-secrets` and `evnx-cli`; `<KenlyQuiz>` in evnx's shared MDX package; quiz page, end of Getting started, landing-page nudge, README link | 1 day of code, plus question writing and your review |
| 4. Integrations | `@kenly/react` update and Next.js guide; Docusaurus and Astro packages; VitePress; guides; admin Embed tabs; example sites in CI | 3–4 days |
| 5. Questions for the other 9 quizzes | 24 each | ongoing, about 1 a week |
| 6. Later | Tool workspaces take over tool quizzes (section 7); domain quizzes on kenly.dev itself suggest tools through the Sponsors module | after launch |

## 9. Risks

| Risk | Answer |
|---|---|
| Hosts expect their tool on the badge | The badge names the site ("taken on evnx.dev"), not the tool. The tool gets the recommendation card, the next badges and analytics. |
| One question bank serves many hosts, so one error shows everywhere | It also means one fix reaches everywhere. "Report a problem" on every result; staff fix within the week. |
| The return link is used to send people elsewhere | Return addresses only work on the host's allowed domains. |
| Too many packages to maintain | Each one is a thin wrapper around the same script tag. The example sites in CI catch breakage. |
