# Kenly 1 — Overview, Flow, Business & Execution (v3)

Dec 17, 2026 · @Ajit-megaproject

Kenly turns a dev tool's docs traffic into qualified leads through short quizzes scored on the server. v3 makes Kenly free for every product, drops Lovable from development, records the open decisions, and tracks what is built.

## What changed from v2

| Area | v2 | v3 |
| --- | --- | --- |
| Pricing | Free, Pro $19, Team $49 through a merchant of record | Free for every product; abuse limits only (ADR 0002) |
| Payments | Paddle or Lemon Squeezy, checkout, payment webhooks | Removed, with the subscriptions and payment_events tables |
| Lovable | Generated the web app; Pro plan while building | Not part of development; the web app is hand-maintained (ADR 0003) |
| Widget | Hand-built, 12 KB budget | Unchanged: hand-built, about 6 KB gzipped today |
| Region | Open question | US East |
| Name | DevProof | Kenly, so the product is not limited to developer docs |
| Social previews | A Worker rewrote HTML for a client-only app | The web app renders on the server and sets tags per route (ADR 0004) |
| Worker to database | supabase-js over HTTPS | Hyperdrive with postgres.js (ADR 0001) |

## Goal

Kenly's goal is to give a dev-tool team a measured path from docs visitor to qualified lead in under three minutes, and to prove that path works for tenants other than the founder's own product by week 14.

| Metric | Target by week 14 | What it proves |
| --- | --- | --- |
| External tenants live | 3 | Demand exists beyond dotenv.space (Tenant #1) |
| Completed sessions, all tenants | 500 | Enough data for funnels and per-question stats |
| Quiz start rate (widget views to starts) | 10% or more | The prompt is compelling |
| Completion rate (starts to finishes) | 70% or more | Length and difficulty are right |
| CTA click-through on the result screen | 8% or more | The conversion tenants pay for |
| Email opt-in rate among finishers | 15% or more | Developers see value in the exchange |
| Operations effort | 2 hours per month or less | One person can run it |

These are hypotheses to test, not forecasts. If fewer than 2 external tenants are active, or CTA click-through is under 4% at week 14, stop adding features and revisit positioning before spending more.

Non-goals: proctored or employer-grade testing, a general-purpose quiz builder, LMS features, a mobile app, and paid plans.

## The idea

Developers read dev-tool docs but rarely learn what they misunderstood, and maintainers cannot see where readers get stuck. Kenly embeds a short quiz in the docs; the result screen diagnoses gaps, links to the right documentation, and recommends the product only where the score shows a relevant need.

Three loops make it grow:

- **Tenant loop:** quiz, diagnostic, call to action, then lead and per-question data for the tenant.
- **Developer loop:** completion, a shareable badge on LinkedIn or a GitHub README, then new visitors.
- **Directory loop:** a public listing earns search traffic, which brings more sessions.

### What the badge claims, and what it does not

v1 called a five-question, vendor-written quiz "verified technical competence." That overstates it and invites backlash, so Kenly describes only what happened.

| Badge says | Badge never says |
| --- | --- |
| "Passed the Expert track, 88%" with product, question count, date and tenant | "Certified", "Master Level certified", "verified competence" |
| "Assessment authored by \[tenant name\]" | Anything implying an independent exam |
| "Scored on the Kenly server" | Anything about proctoring |

### Tracks and pass marks

The developer chooses a track at the start: Beginner (5 questions), Expert (8) or Master (10). The server draws questions from that track's pool. Each pool must hold at least three times the questions served (15, 24 and 30), so two attempts differ and answers cannot be memorised from one run. A score of 80% or more (configurable per quiz) passes the track and unlocks the badge for that track. Score bands (below 60%, 60 to 79%, 80% or more) drive the result-screen recommendations on any track.

## User flows

Developer journey: choose a track, answer questions one at a time with a verdict and explanation after each, see the result screen (score band, call to action, missed questions), then optionally opt in with email and claim a badge if the attempt passed.

The result screen also lists up to three missed questions, each with its explanation and product hook, so recommendations land where the visitor was wrong.

**Tenant setup**

1. Sign in with GitHub or an email link, create the workspace and product, and prove domain ownership (needed only for the directory).
2. Upload questions as JSON, CSV or Markdown (re-uploads update by id), and set track sizes and pass marks.
3. Map each score band to a call to action: a docs link, a command or a signup.
4. Copy the embed code or hosted link and publish; the quiz joins the directory once the domain is verified.

## Business model: free, with abuse limits

Kenly is free for every product. There are no plans, prices, checkout or invoices. It exists to grow evnx and dotenv.space's reach and to prove the quiz-to-lead path; revenue is not a goal for now.

| What every tenant gets | Limit | Why the limit exists |
| --- | --- | --- |
| Unlimited quizzes, leads, exports, webhooks, API keys, analytics | None | |
| Quiz attempts | 10,000 per calendar month by default; Kenly can raise it per tenant | Protects the free tiers the service runs on |
| Session starts | 6 per minute per visitor (hashed IP and user agent) | Stops scripts |
| Workspaces | 5 owned per person | Stops spam sign-ups |
| Directory listing | After domain proof and moderation | Stops impersonation |

Owners are emailed at 80% and 100% of the monthly limit. At the limit, new attempts get a "monthly limit reached" message until the month resets; existing attempts finish normally. The limit is an abuse guard, and genuine traffic gets it raised on request.

**Cost to run.** About $31 per month once the first outside tenant is live: Supabase Pro $25, Cloudflare Workers Paid $5 (it includes Hyperdrive) and the domain at about $1 (document 4). During the build, Supabase and Workers free tiers bring it close to the domain cost alone. The founder pays it; there is no break-even target.

**Go-to-market** (drafts in `kenly-platform/docs/gtm/`)

1. **Tenant #1 case study.** Publish real numbers from dotenv.space and evnx, stating plainly that it is the founder's product.
2. **Seed the directory.** 8 to 10 generic-topic quizzes published under Kenly's own name, with neutral documentation links and no product CTAs. The first, ".env files and secrets", is written (69 questions, every pool at the 3x minimum).
3. **Outbound to 30 targets.** Small dev-tool teams and open-source maintainers; the founder drafts their first questions in exchange for a short case study.
4. **Badge loop.** Badges link back to the verify page, which says "scored on the Kenly server".
5. **Launch posts.** Show HN, dev.to and relevant communities once three tenants have live data.

**Directory trust rule.** A product is listed under its own name only after the tenant proves domain ownership with a DNS TXT record or meta tag, which blocks impersonation. Listings also pass a moderation check.

## Execution and status

Phases, each ending at a gate:

| Phase | Scope | Gate | Status |
| --- | --- | --- | --- |
| 1. Foundation | Plan documents, mockup, design system | Plan reviewed | Done |
| 2. Build | Database and RLS, public API, widget, web app wired to the API, CI | All tests green locally and in CI | Done in code (see below) |
| 3. Launch | Accounts, deploys, Tenant #1 live, seed quizzes, outreach | Gate 2 at week 14: the goal table above | Next |
| 4. Grow | AI-assisted question drafting with human approval, badge walls, PDF badges, EU region if asked | Only after Gate 2 passes | Later |

**Built (Dec 17, 2026)**

- `kenly-platform`: 4 migrations with RLS on every table, seed data, 29 pgTAP isolation tests; Hono API with 22 integration tests against the real schema plus 13 unit tests; widget at about 6 KB gzipped with DOM tests; React wrapper; CI, deploy and backup workflows; decision records.
- `kenly-web`: every public and admin screen wired to the API and Supabase, server-rendered social tags, demo mode without Supabase, pricing and billing removed, Lovable removed from the toolchain; route, rule and smoke tests pass, with axe and 320/390 px checks against a locally running API.

**Next (needs accounts or people, not code)**

1. Create Supabase production (Pro, US East) and staging projects; enable GitHub and email sign-in.
2. Create the Cloudflare Hyperdrive config, Worker secrets, Pages projects for the web app and `cdn.kenly.dev`, and DNS.
3. Add GitHub secrets and the `production` environment with a required reviewer; push both repositories.
4. Tag `v0.1.0`, run the smoke test on production, then set up Tenant #1 (dotenv.space) and publish the .env seed quiz.
5. Review the seed quiz, write the next two (Git, HTTP caching), and start outreach.
6. Have the privacy policy, tenant terms and data processing agreement reviewed; check the Kenly name and domain.

**Top risks**

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Weak demand beyond the founder's own product | High | High | Gate 2, seeded directory, free product, drafted questions for early tenants |
| Low completion from quiz fatigue | Medium | High | 5, 8 and 10 question tracks, feedback after each answer, drop-off analytics |
| Farmed or cheated badges | Medium | Medium | Server scoring, rate limits, cooldown and timing flags, honest badge wording |
| GDPR and consent exposure | Medium | High | Consent flows, controller and processor split, retention limits, deletion portal |
| Directory spam or impersonation | Medium | Medium | Domain proof and moderation before listing |
| One-person operating load | High | Medium | Managed services only, 2 hours per month ops target |
| Free usage outgrows the free tiers | Low | Medium | Monthly ceiling per tenant, alerts at 80%, scaling triggers in document 4 |
| Contract drift between the two repositories | Medium | Medium | Generated client, OpenAPI diff check in CI, automatic client pull request |

## Project structure

Two repositories, joined by one typed API contract.

| Document | Covers |
| --- | --- |
| 1. Overview (this one) | Goal, idea, flows, business model, execution and status |
| 2. Backend | Stack, schema, RLS, API, scoring, privacy, jobs, tests |
| 3. Frontend | Web app, design system, embed widget, SEO, tests |
| 4. Infrastructure | Services, cost, deploys, backups, runbook |
| 5. Core and products | Kenly Core, Kenly Leads, Kenly Skills, module switches, sponsor decisions |

```text
kenly-platform/          hand-written, pnpm monorepo
  apps/api/                 Hono API on Cloudflare Workers (Hyperdrive to Postgres)
  packages/widget/          <kenly-quiz> web component, 12 KB gzip budget
  packages/react/           @kenly/react wrapper
  packages/shared/          zod schemas, OpenAPI file, limits, question upload parser
  supabase/                 migrations, seed data, pgTAP tests
  scripts/                  db-test, validate-questions, backup
  .github/workflows/        ci, deploy, backup
  docs/adr/                 decision records
  docs/gtm/                 seed quizzes, outreach, case study, launch

kenly-web/               hand-maintained (started in Lovable)
  src/routes/               TanStack file routes, server-rendered
  src/components/           admin, directory, quiz, verify, privacy, layout, brand, ui
  src/lib/                  api (generated client), repo (live and demo), auth, supabase
```

**Ownership rules.** The platform repository owns the database and the API; the web repository never changes the schema. The web app uses a TypeScript client generated from the platform's OpenAPI file, refreshed by a CI pull request. Every change goes through a pull request, and decisions are recorded in `docs/adr/`.

## Decisions (recorded Dec 17, 2026)

- [x] **Pricing:** removed. Kenly is free; abuse limits only.
- [x] **Payments:** none, so no Paddle or Lemon Squeezy.
- [x] **Region:** one primary Supabase region in US East; an EU option can follow if tenants require it.
- [x] **Widget:** hand-built in `kenly-platform`. Lovable is no longer used for anything.
- [x] **Name:** Kenly (decided Dec 17, 2026), replacing DevProof so the product can grow beyond developer docs. Code abbreviations follow it: `kn_` badge codes, `kns_`/`knk_`/`knm_`/`knr_` tokens, `--kn-*` CSS variables, `<kenly-quiz>`.
- [x] **Domain:** kenly.dev registered Dec 18, 2026 for one year ($8.28 first year, renews at $12.42). Turn on auto-renew, or renew before Dec 18, 2027. Compared on renewal price: cheap-promo TLDs such as .site and .online renew at about $15 a year, and kenly.io, .tech, .xyz and .me were taken.
- [ ] **Trademark:** check Kenly in the USPTO, WIPO and KIPRIS databases (education and software classes) before launch.
- [ ] **Seed quizzes under Kenly's name:** assumed yes, since the first one is drafted; confirm before publishing.

## v1 review fixes

Every issue from the v1 review is resolved, plus two found while writing v2. Rows changed in v3 are marked.

| Issue in v1 | v2 decision | Where |
| --- | --- | --- |
| No RLS policies; tenant\_id missing on most tables | tenant\_id on every table, RLS everywhere, public traffic only through the API | Doc 2: data model, RLS |
| Unneeded uuid-ossp extension | Dropped; gen\_random\_uuid() is built in | Doc 2: data model |
| Slugs unique across all tenants | Unique per tenant; directory slug kept separate | Doc 2: data model |
| correct\_index vs correct\_option\_index, no bounds check | One name, correct\_index, with CHECK constraints | Doc 2: data model |
| Deleting a quiz erased issued certificates | Snapshot fields, SET NULL, archive instead of delete, revoke status | Doc 2: data model, certificates |
| Missing tables | sessions, answers, leads, events, API keys, webhooks, plans added | Doc 2: data model |
| Correct answers could reach the browser | Server-side scoring; an answer is revealed only after it is submitted | Doc 2: scoring; Doc 3: widget |
| Client-drawn certificates were forgeable | Authoritative image rendered at the edge from the database | Doc 2: certificates |
| "Verified competence" overstated a short vendor quiz | Honest wording, pass mark, pool minimums | Doc 1: the idea |
| No privacy or consent model | Consent, roles, retention, deletion, badge visibility | Doc 2: privacy |
| No business model | v3: free for every product, abuse limits, go-to-market | Doc 1: business model |
| Directory cold start and impersonation | Seed quizzes, domain proof, moderation | Doc 1: business |
| No analytics model | Events table, funnels, per-question stats | Doc 2: analytics |
| product\_hook vs score rules unclear | Score band picks the CTA; hooks show only on missed questions | Doc 2: API; Doc 3: screens |
| Level vs earned level ambiguous | Developer picks a track; score decides the pass | Doc 1: the idea |
| No question quality tooling | Duplicate checks, difficulty flags, reviewed AI drafting later | Doc 2: analytics |
| No accessibility or light mode | WCAG 2.2 AA; light, dark and auto themes | Doc 3: design system |
| Embedding on third-party sites | Shadow DOM, iframe fallback, origin allowlist, CSP notes | Doc 3: widget |
| 12 KB claim unqualified | Gzip budget with lazy chunks | Doc 3: widget |
| 100 ms claim | Stated as targets, not guarantees | Doc 3: budgets |
| OG text injection and offensive names | Sanitised names, moderation, report and revoke | Doc 2: certificates |
| cli\_install\_cmd was CLI-only | Generic cta config: command, link or signup | Doc 2: data model |
| Font choices left open | Inter and JetBrains Mono on hosted pages; system fonts in the widget | Doc 3: design system |
| New: white text on #6366F1 measures about 4.46:1 | #4F46E5 for filled buttons | Doc 3: design system |
| New: a client-only app cannot serve social preview tags | v3: server rendering sets tags per route | Doc 3: SEO |

