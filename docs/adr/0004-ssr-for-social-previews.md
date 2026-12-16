# 0004 — Social preview tags come from server rendering, not an HTML-rewriting Worker

Date: 2026-12-17 · Status: accepted

v2 assumed a client-only single-page app and added a Worker that injected meta tags with
HTMLRewriter. The web app is built on TanStack Start, which renders on the server and runs on
Cloudflare Workers, so each route sets its own title, description, `og:*`, `twitter:*` and robots
tags from loader data. No separate meta-injection Worker is needed.
