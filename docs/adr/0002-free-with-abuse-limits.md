# 0002 — Free for every tenant, with abuse limits instead of plans

Date: 2026-12-17 · Status: accepted

Pricing tiers, the merchant of record, checkout, payment webhooks and the subscriptions and
payment_events tables are removed. Every tenant gets every feature.

Abuse limits remain: per-client rate limits, Turnstile, and a monthly session ceiling per tenant
(10,000 by default, in `packages/shared/src/limits.ts`; DevProof can raise it per tenant in
`tenants.session_ceiling`). Owners are emailed at 80% and at 100%. Above the ceiling, new sessions get
429 `ceiling_reached` until the month resets, which protects the free tiers the service runs on.
