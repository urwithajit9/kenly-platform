# DevProof 3 — Frontend Structure & Stack (v3)

Dec 17, 2026 · @Ajit-megaproject

The web app (devproof-web) is a hand-maintained TanStack Start app rendered on the server on Cloudflare Workers. It was started in Lovable; Lovable is no longer part of development. The embeddable widget stays hand-built in devproof-platform.

## Scope

| Surface | Lives in | Why |
| --- | --- | --- |
| Admin app: setup, quiz editor, questions, leads, analytics, settings, usage | devproof-web | Forms and tables over Supabase under RLS |
| Public pages: home, embed guide, directory, verify, badge manage, privacy | devproof-web | Server-rendered, so each page carries its own social tags |
| Hosted quiz and embed frame | devproof-web shell with the widget inside | One quiz runner for every surface |
| Embeddable widget and React wrapper | devproof-platform | 12 KB budget, Shadow DOM, third-party CSP rules |
| Badge and social images | Worker (document 2) | Drawn on the server from the database |

**The rule for the split.** Anything that runs on someone else's website, or that must be trusted, lives in the platform repository. Anything a tenant or visitor sees on devproof.dev lives in the web repository, which never changes the schema.

## Stack

| Layer | Choice | Notes |
| --- | --- | --- |
| Framework | TanStack Start (React 19, Vite), server rendering | Built with nitro's `cloudflare_module` preset into a Worker |
| Routing | TanStack Router file routes | Loaders fetch public data on the server; `head()` sets tags |
| Styling | Tailwind CSS with tokens as CSS variables | Tokens in one file (design system section) |
| Components | shadcn/ui on Radix primitives | Owned in the repository |
| Server state | TanStack Query | Admin queries keyed by workspace |
| Forms | react-hook-form with zod | Product schema in `src/lib/draft-rules.ts` |
| Public data | Generated client in `src/lib/api` (openapi-fetch) | Built from the platform's `openapi.json` |
| Admin data | `src/lib/repo`: LiveRepo (supabase-js, anon key, RLS, plus three API calls) or DemoRepo (in memory) | Demo mode when Supabase settings are absent |
| Auth | Supabase Auth: GitHub and email magic link | PKCE flow; session in localStorage, no cookies |
| Charts | Recharts, lazy-loaded on the analytics route | |
| Fonts | Inter and JetBrains Mono, self-hosted with Fontsource | |
| Hosting | Cloudflare Workers (the app) and Pages (`cdn.devproof.dev` for the widget) | Document 4 |
| Testing | Vitest, Testing Library, Playwright with axe-core, bundle budgets | Last section |

Configuration is public only: `VITE_API_URL`, `VITE_WEB_URL`, `VITE_WIDGET_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.

## Surfaces and routes

The admin lives under `/app` and is noindex.

| Surface | Route | Social preview and SEO | Data source |
| --- | --- | --- | --- |
| Home, embed guide | `/`, `/docs` | Yes | Static |
| Directory list and detail | `/directory?search=`, `/directory/{tenant}/{quiz}` | Yes; detail adds JSON-LD | GET /v1/directory, GET /v1/quizzes (server loaders) |
| Hosted quiz | `/q/{tenant}/{quiz}` | Yes; noindex when the quiz is not listed | Quiz metadata loader, then the widget |
| Embed frame | `/embed/{tenant}/{quiz}` | No; any site may frame it | The widget in page mode; events forwarded to the parent |
| Verify page | `/verify/{code}` | Required: title from the badge, og:image from the badge PNG, noindex unless public | GET /v1/verify (server loader) |
| Badge manage | `/badge/manage#code=…&token=…` | No, noindex | PATCH and DELETE /v1/certificates |
| Privacy | `/privacy`, `/privacy/confirm#token=…` | No, noindex | POST /v1/privacy/requests and /confirm |
| Admin app | `/app`, `/app/quiz`, `/app/questions`, `/app/leads`, `/app/analytics`, `/app/settings`, `/app/usage` | No, noindex | LiveRepo or DemoRepo |

Removed in v3: `/pricing` and `/app/billing`.

## Project structure

```text
devproof-web/
  src/
    routes/                   file routes; routeTree.gen.ts is generated
    components/
      admin/                  AuthScreens, SetupWizard, SetupIntegration, DomainProof, QuizEditor,
                              CtaRules, Questions, QuestionRow, Leads, Analytics, Settings,
                              SettingsHooks, Usage
      directory/              DirectoryList, DirectoryDetail
      quiz/                   HostedQuiz, EmbedFrame, WidgetLoader
      verify/                 VerifyPage, BadgeManage
      privacy/                Preferences, ConfirmRequest
      layout/, brand/, marketing/, ui/
    lib/
      api/                    openapi.json, generated schema.d.ts, client and error helper
      repo/                   types, live, live-settings, live-util, demo
      shared/                 upload parser and limits, synced from packages/shared
      auth.tsx                session and current workspace
      env.ts, supabase.ts, use-repo.ts, draft-rules.ts, consent-rules.ts, page-meta.ts
    styles/tokens.css         design tokens, the only source of colour
  e2e/                        Playwright smoke with axe, CSP embed fixture
  scripts/check-budgets.mjs
  AGENTS.md                   project rules
```

## Design system

The look stays Developer Dark Minimalist, with two fixes from the review: a light theme, and colours chosen by measured contrast. Contrast ratios below were calculated from the hex values and should be re-checked with a contrast tool before launch.

| Token | Dark | Light | Use |
| --- | --- | --- | --- |
| `--dp-bg` | #090D16 | #F8FAFC | Page background |
| `--dp-surface` | #0F172A | #FFFFFF | Cards, modals, menus |
| `--dp-border` | #1E293B | #E2E8F0 | Borders; dark glass uses rgba(255,255,255,0.08) |
| `--dp-accent` | #6366F1 | #4F46E5 | Focus rings, progress bars, icons (non-text) |
| `--dp-accent-text` | #818CF8 | #4F46E5 | Accent-coloured text and links |
| `--dp-accent-fill` | #4F46E5 | #4F46E5 | Filled buttons with white text |
| `--dp-success` | #10B981 | #047857 | Correct answers, valid badges |
| `--dp-danger` | #F87171 | #B91C1C | Incorrect answers, revoked badges |
| `--dp-text` | #F8FAFC | #0F172A | Headings, question text |
| `--dp-muted` | #94A3B8 | #475569 | Secondary text |

**Why the extra accent tokens.** White text on v1's #6366F1 measures about 4.46:1, just under the 4.5:1 AA minimum for normal text, so filled buttons use #4F46E5 (about 6.3:1). #6366F1 as text on the dark background is about 4.4:1, so text uses #818CF8 (about 6.5:1). #6366F1 stays for non-text accents, which need 3:1.

**Typography.** Hosted pages use Inter for the interface and JetBrains Mono for code, self-hosted. The widget downloads no fonts: it uses `ui-sans-serif, system-ui` and `ui-monospace, SFMono-Regular, Menlo, Consolas`, and a host can override with `--dp-font-ui` and `--dp-font-mono`.

**Themes.** `data-theme` takes `auto`, `dark` or `light`; `auto` follows `prefers-color-scheme`. Dark stays the default for developer-facing pages.

**Mobile-first rules kept from v1 (320 to 430 px).** Modals become bottom sheets below 640 px. Every option is at least 52 px tall and full width. Active options scale to 0.98 with CSS only. Multi-line code wraps, with horizontal scroll as a fallback.

**Accessibility target: WCAG 2.2 AA.**

- Questions are a `radiogroup` with labelled options; arrow keys move, Enter submits, and focus moves to the verdict, which is announced through `aria-live="polite"`.
- Correct and incorrect are never colour-only: each carries an icon and text.
- Focus rings are 2 px with a 2 px offset and are never removed.
- `prefers-reduced-motion` turns off scaling and slide animations.
- Bottom sheets trap focus, close on Escape, mark the page behind as inert, and never rely on swipe as the only way to dismiss.
- Scrollable code blocks are keyboard-focusable with an accessible name.
- axe-core runs in CI, and a manual screen-reader pass (VoiceOver and NVDA) happens before launch.

## Key screens

**Admin setup (4 steps)**

| Step | What the tenant does | Rules the screen enforces |
| --- | --- | --- |
| 1. Product | Name, target URL, domain, brand colour, allowed embed origins, quiz title and address | HTTPS origins without paths (localhost allowed for testing); DNS TXT or meta tag proof shown after saving, with a "Check now" button |
| 2. Questions | Upload JSON, CSV or Markdown; fix row-level errors; edit inline | Pool counters per track against the 3x rule (15, 24, 30); duplicates refused; re-uploads update by id |
| 3. Integration | Copy the web component, React, iframe or hosted-link code | Warns when no embed origins are listed |
| 4. Launch | Checklist, publish, request a directory listing | Publish runs `publish_quiz`; listing needs a published quiz and a verified domain |

**Other admin screens**

| Screen | Contents |
| --- | --- |
| Quiz editor | Title, description, address, track sizes, pass mark, timing floor, cooldown; score-band CTA rules (link, command or signup) |
| Leads | Search, track filter, consent version and date, CSV export, delete; owners and admins only |
| Analytics | Start, completion, pass and opt-in rates; funnel; per-question correct rate and median time with needs-review flags; where attempts start |
| Settings | Members (owners add people who have signed in once), API keys (shown once, revocable), webhooks with signing secret and a test button, consent text versions |
| Usage | Attempts this month against the abuse limit, with what happens at 80% and 100% |

**Public screens**

- **Verify page.** Name, product, track, score, number of questions, date, author and code; one of five states (valid, revoked, unknown, private, altered); badge image, README markdown, LinkedIn share and report.
- **Directory.** Search across listed quizzes, then a detail page per quiz with a Start button and what the badge says.
- **Hosted quiz.** A thin server-rendered page that loads the widget in page mode with the page's theme.

**Result screen (rendered by the widget).** Score ring, band headline, CTA card (a command CTA has a copy button), up to three missed questions with explanation and product hook, an opt-in form with an unticked consent checkbox, and a claim-badge form when the attempt passed and is not flagged. The manage link is shown once after claiming.

## SEO and social previews

v2 planned a Worker that rewrote HTML because it assumed a client-only app. The app renders on the server, so each route's `head()` sets title, description, canonical URL, `og:*`, `twitter:*` and robots from its loader data (ADR 0004). Values pass through React's escaping. If the API call fails, the page renders a "not available" state with noindex. Still to add before launch: `/sitemap.xml` and `/robots.txt` generated from public listings and public badges.

## Embed widget

The widget lives in `packages/widget` in the platform repository and is written by hand: one custom element of about 300 lines, with styles that mirror the design tokens. The hosted page, the iframe page and the React wrapper all reuse it, so there is one quiz runner.

| Concern | Decision |
| --- | --- |
| Technology | Vanilla TypeScript custom element, `<devproof-quiz>`, with Shadow DOM and no framework |
| Size budget | Core at or under 12 KB gzipped, enforced in CI (`pnpm size`); about 5.9 KB today with no lazy chunks needed |
| Style isolation | Shadow DOM plus CSS variables; no global CSS |
| Fonts | System stacks by default; override with `--dp-font-ui` and `--dp-font-mono` |
| Theming | `theme="auto"`, `"dark"` or `"light"`, and an `accent` attribute |
| Modes | `inline` in the page, `modal` (bottom sheet below 640 px), and `page` for hosted use |
| Network | Only `api.devproof.dev` (override with the `api` attribute); no cookies; the session token stays in memory; beacons use sendBeacon |
| Failure | If the element cannot load or CSP blocks it, a plain link to the hosted quiz appears |
| Strict-CSP hosts | An iframe at `/embed/{tenant}/{quiz}`; the frame forwards start, answer, complete, CTA and badge events to the parent origin, with completion reduced to score, band and passed |
| Frameworks | Attributes or properties both work: `quiz`, `mode`, `theme`, `accent`, `api`, `web`, `label` (React 19 sets properties) |

```html
<script src="https://cdn.devproof.dev/widget.js" defer></script>
<devproof-quiz quiz="acme/env-mastery" mode="modal" theme="auto"></devproof-quiz>
```

```tsx
import { DevProofQuiz } from "@devproof/react";

<DevProofQuiz quiz="acme/env-mastery" mode="inline" onComplete={(r) => console.log(r.scorePct)} />
```

The element dispatches bubbling events: `devproof:start`, `devproof:answer`, `devproof:complete` (scorePct, band, passed, track), `devproof:cta-click` and `devproof:badge`. Tenants can forward these to their own analytics.

**What a host site must allow (CSP and CORS)**

```text
script-src  https://cdn.devproof.dev
connect-src https://api.devproof.dev
img-src     https://api.devproof.dev        (badge images)
frame-src   https://devproof.dev            (iframe mode only)
```

The API answers CORS for any origin because it uses no cookies; a session started from a site that is not in the product's allowed origins is refused with 403 `origin_not_allowed`. Widget files are versioned: `/v1/widget.<hash>.js` is immutable for a year, and the short `widget.js` loader is cached for 5 minutes so fixes roll out quickly.

**Size plan.** The 12 KB claim means gzipped core only. There is no syntax highlighter yet; code shows in plain monospace. If the budget gets tight, cut animation first, never accessibility.

## Workflow

- Both repositories change only through pull requests; `main` of devproof-web deploys after review.
- The platform's deploy workflow opens a pull request here whenever the API contract changes, regenerating `src/lib/api/schema.d.ts`.
- `src/lib/shared/` is copied from `packages/shared`; change it there first.
- No SQL, migrations or secrets in this repository. Only the Supabase URL and anon key, which RLS makes safe.
- Rules for contributors, people or AI tools, are in `AGENTS.md`.

## Performance budgets and testing

These are targets to measure, not guarantees.

| Surface | Target | Today |
| --- | --- | --- |
| Widget core | 12 KB gzipped or less; first question within 1.5 s of a click on a 4G phone once cached | About 5.9 KB gzipped |
| Public pages | Initial JavaScript at or under 200 KB gzipped; LCP at or under 2.5 s at p75 | Within budget (check-budgets) |
| Admin app | Initial JavaScript at or under 350 KB gzipped; Recharts only on analytics | Within budget |
| API | p95 under 300 ms for session start and answer submission | To measure on staging |

**Testing**

- **Unit and component:** Vitest for routing, scope rules (pools, publishing, listing, review flags, origins) and consent rules: 25 tests. The widget has DOM tests for a full attempt, escaping, property-style configuration from React 19, and the fallback link.
- **End to end:** `e2e/pages_smoke.py` runs every page with Playwright against a locally running API, with axe (WCAG 2.2 AA tags) and overflow checks at 390 and 320 px. A full browser run was also done: attempt, opt-in, badge, verify, manage, private.
- **Cross-site embed:** `e2e/embed-csp.html` loads the widget under a strict CSP from another origin.
- **Performance:** bundle budgets on every build, Lighthouse CI on public pages, size check on the widget in platform CI.
- **Before launch:** the same smoke run against staging, Lighthouse in CI, and a manual VoiceOver and NVDA pass.
