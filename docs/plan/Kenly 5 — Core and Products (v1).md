# Kenly 5 — Core and Products (v1)

Dec 17, 2026 · @Ajit-megaproject

Kenly is one core (quizzes, scoring, embeds, signed records, privacy) with products built on top. Kenly Leads turns a quiz into consented leads and launches first. Kenly Skills turns a quiz into a badge, with sponsored recommendations. Both run on one codebase, one database and one deploy, and are switched on per workspace and per quiz.

## Decisions (recorded Dec 17, 2026)

**Product structure**

- [x] **Structure:** a shared core service with products built on top. Quizzes, verification, setup and management are common; "quiz to lead" and "quiz to badge" are products.
- [x] **How:** modules inside the same API, database and web app, not separate services. A module can be split into its own service later if it needs to scale on its own.
- [x] **Launch focus:** Kenly Leads first. The goals and Gate 2 in document 1 still apply.
- [x] **Skills:** the quiz-to-badge flow may suggest products (recommendations from a sponsor list).

**Sponsored recommendations (Kenly Skills)**

- [x] **Supply:** both a Kenly sponsor marketplace and each workspace's own offers.
- [x] **Payment:** free during the beta. Impressions and clicks are tracked; pricing is decided later. Kenly stays free for workspaces.
- [x] **Revenue share:** none. Workspaces don't get a share of marketplace revenue.
- [x] **Placement:** all four places:
  - the Skills result screen, labelled "Sponsored"
  - Kenly's own seed quizzes
  - Leads quizzes
  - the verify page and badge image
- **Risk to keep in view.** An offer on the verify page or inside the badge image can make a shared badge look like an advert and weaken its credibility. When this is built:
  - keep the offer visually separate from the record, below the verification details;
  - never inside the signed text area of the image;
  - let the workspace owner turn it off per quiz.
  - On Leads quizzes, sponsors show only when the owner turns them on, because another company's offer competes with the tenant's own call to action.

**Kenly Skills v1 (recorded Dec 17, 2026)**

- [x] **Badge integrity:** time limits plus email sign-in to claim.
  - Each question has a limit (`seconds_per_question`, default 90, 0 = off). Answers still count after the limit, but the attempt is flagged `over_time` and cannot earn a badge. The clock runs from the previous answer, as the server measures it.
  - A badge needs a six-digit code emailed to the holder (15 minutes, 3 sends, 5 guesses). The badge keeps an HMAC of the email, never the address. One person holds one valid badge per quiz and track. The manage link is emailed.
  - Badge wording stays "passed the track"; the verify page adds "Holder: Email confirmed".
- [x] **Marketplace listing by workspaces:** not in v1. A workspace's own offers show only on its own quizzes; the marketplace holds only offers Kenly adds and reviews (`pnpm moderate offers`).
- [x] **Sources per quiz:** `quizzes.sponsor_sources` is `own` (default), `marketplace` or `both` (own first).

**Kenly Skills, second pass (recorded Dec 17, 2026)**

- [x] **Extra time:** on a timed quiz, a person can ask for double time before starting (WCAG 2.2.1 requires a way to extend limits). It is stored on the session and counted in the owner's analytics. It is deliberately **not** shown on the badge or verify page, because that would publicly disclose an accessibility need.
- [x] **Skills analytics:** badge codes sent, badges issued, claim rate, over-time and extra-time attempts, sponsor impressions, click rate and opt-ins, on the Analytics page.
- [x] **Sponsor opt-in:** an offer can collect emails only through a separate, unticked box naming the sponsor, on the result screen. Each opt-in stores the exact wording. Opt-ins for own offers go to that workspace (owners and admins); marketplace opt-ins go to Kenly staff (`pnpm moderate sponsor-leads`). The quiz owner's own opt-in is never reused. Privacy export and delete include them.
- [x] **Badge API and webhooks:** `GET /v1/badges` with an API key (scope `badges:read`); `sponsor.click` and `sponsor_lead.created` webhooks.
- [x] **Launch prep:** `scripts/deploy-setup.sh` and `docs/DEPLOY.md`; Kenly's own seed quizzes (`kenly/git-essentials`, `kenly/env-and-secrets`, Skills only, marketplace sponsors) via `pnpm seed:kenly`; badge walls in the sitemap and linked from the verify page and the widget.

**Rules for sponsored offers (apply everywhere)**

- Every placement is labelled "Sponsored".
- Offers never affect scoring, flags or badge eligibility.
- Sponsors receive no personal data. Clicks go through a Kenly redirect and sponsors see only aggregate counts, unless the person ticks a separate consent box naming the sponsor.
- Owners can turn sponsors off per quiz. Kenly staff moderate marketplace offers before they go live.

## Core and modules

| Part | What it contains |
|---|---|
| **Kenly Core** | Workspaces, members and sign-in; question bank, import, near-duplicate warnings, tracks and pool rules; sessions (draw, shuffle, server scoring, flags, rate limits, Turnstile, monthly limits); embeds (`<kenly-quiz>`, iframe, hosted page, React); signed records (HMAC with key ids); events and analytics; webhooks and API keys; privacy export and deletion; moderation; domain proof; directory and sitemap |
| **Kenly Leads** | Score-band calls to action, product hooks on missed questions, consented lead capture, lead export with API keys, `lead.created` webhooks, funnel analytics |
| **Kenly Skills** | Badges (claim with an emailed code, verify, image, report, manage), time limits, `certificate.issued` webhooks, badge wall, sponsored offers (own and marketplace, matched by topic, counted, redirected) |

**Switches**

- `tenants.products`: `leads`, `skills` (both on by default). Owners choose.
- `quizzes.modules`: `{ leads, badges, sponsors }`. The default `{ true, true, false }` keeps current behaviour. Owners and admins choose.
- **Effective modules:**
  - `leads` needs the `leads` product
  - `badges` needs the `skills` product
  - `sponsors` follows the quiz setting (the placement decision above)
- The database function `quiz_effective_modules(quiz)` gives the result, and the API and admin use it.

**How a result is built.** Core scores the attempt and adds up to three missed questions with explanations. Each enabled module then adds its part:
- **Leads:** `cta`, `consent_text`, and missed questions with product hooks.
- **Skills:** `can_claim_badge`.
- **Sponsors:** `recommendations` (at most one offer), on any quiz whose owner turns sponsors on.

The response carries `modules`, so the widget renders only what applies. A product endpoint on a quiz without that module returns 403 `module_disabled`.

**Code layout (kenly-platform)**

```text
apps/api/src/
  core/                 crypto, cert (signed records), scoring, session, modules (contract),
                        http, validate, ratelimit, turnstile, auth, email, webhooks
  routes/               core routes: sessions (start, answer, complete), public (quiz, directory,
                        sitemap, privacy, beacons), admin (domain proof, API keys, webhook test)
  modules/
    leads/              result part, POST /v1/sessions/{id}/lead, GET /v1/leads
    skills/             result part, POST /v1/sessions/{id}/certificate/code and /certificate,
                        verify, badge image, report, manage, GET /v1/wall/{tenant}; names, render/badge
    sponsors/           matching (placement, track, band, topics), result part, impressions,
                        GET /v1/r/{offer} click redirect
packages/shared/        the core contract: schemas, OpenAPI, limits, upload parser
```

## Roadmap

1. **Merge what is built:** Core plus Leads plus badges. This is the launch.
2. **Core/modules restructure** (`refactor/core-and-modules`): product flags, module folders, gated results and endpoints, module toggles in the quiz editor. No behaviour change with the default settings.
3. **Kenly Skills** (`feat/skills`, built Dec 17, 2026):
   - topic tags on questions
   - `sponsors` and `sponsor_offers` (marketplace and workspace-owned, with moderation status)
   - matching by topic, score band and missed topics
   - a click redirect with impression and click counts
   - a "Sponsored" slot on the result screen, verify page and badge image, following the rules above
   - a badge wall
4. **After the beta:** sponsor pricing, if the data supports it.

**How offers are matched.** Eligible offers are active, in date, allow the placement, and fit the track and score band. Topics of missed questions count twice, other served topics once; untagged offers match any quiz at a low weight, and offers on unrelated topics are dropped. Own offers win ties. The verify page matches on the badge track's topics; the badge image keeps the offer chosen at issue, drawn under the card and only while the offer and the quiz still allow it.

## Still open

- Whether badge wording can say more than "passed the track" now that holders confirm an email.
- Sponsor pricing after the beta, from the impression and click counts.
