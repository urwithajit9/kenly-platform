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
| **Kenly Skills** | Badges (claim, verify, image, report, manage), `certificate.issued` webhooks. Next: sponsored recommendations, badge wall, integrity options |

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
- **Skills:** `can_claim_badge`, and later `recommendations`.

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
    skills/             result part, POST /v1/sessions/{id}/certificate, verify, badge image,
                        report, manage; names, render/badge
packages/shared/        the core contract: schemas, OpenAPI, limits, upload parser
```

## Roadmap

1. **Merge what is built:** Core plus Leads plus badges. This is the launch.
2. **Core/modules restructure** (`refactor/core-and-modules`): product flags, module folders, gated results and endpoints, module toggles in the quiz editor. No behaviour change with the default settings.
3. **Kenly Skills**:
   - topic tags on questions
   - `sponsors` and `sponsor_offers` (marketplace and workspace-owned, with moderation status)
   - matching by topic, score band and missed topics
   - a click redirect with impression and click counts
   - a "Sponsored" slot on the result screen, verify page and badge image, following the rules above
   - a badge wall
4. **After the beta:** sponsor pricing, if the data supports it.

## Still open

- Integrity options for badges (per-question time limits, sign-in before claiming) and whether badge wording can claim more than "passed the track". Document 1 keeps the honest wording until then.
- Whether workspaces may list their own offers in the marketplace for other workspaces.
