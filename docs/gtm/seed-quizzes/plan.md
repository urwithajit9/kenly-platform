# Seed quiz plan

Eight more topics so the directory is useful before outside tenants arrive. Each needs
69 questions (15 Beginner, 24 Expert, 30 Master). Write them in the Markdown upload format used by
`env-files.md`, one fact per question, with an explanation that teaches. Score-band CTAs point to
neutral references (MDN, official docs), never to a product.

| # | Topic | Beginner covers | Expert covers | Master covers | Neutral CTA |
| --- | --- | --- | --- | --- | --- |
| 1 | .env files and secrets | Done | Done | Done | 12factor.net/config |
| 2 | Git everyday | commit, branch, merge, .gitignore, restore | rebase vs merge, reflog, stash, cherry-pick, bisect | history rewriting, packfiles, worktrees, sparse checkout, signed commits | git-scm.com/book |
| 3 | HTTP caching | Cache-Control basics, 200 vs 304, ETag | max-age vs s-maxage, Vary, revalidation, no-cache vs no-store | stale-while-revalidate, CDN keys, cache poisoning, immutable assets | MDN HTTP caching |
| 4 | SQL indexes | what an index is, primary keys | composite order, covering indexes, EXPLAIN | partial and expression indexes, bloat, lock-free creation | use-the-index-luke.com |
| 5 | Docker images | layers, Dockerfile basics, .dockerignore | multi-stage builds, cache order, BuildKit secrets | image size, distroless, reproducibility, SBOMs | docs.docker.com |
| 6 | TypeScript types | unions, interfaces vs types, any vs unknown | generics, narrowing, utility types | conditional and mapped types, variance, declaration merging | typescriptlang.org/docs |
| 7 | Web security basics | HTTPS, XSS, CSRF in plain terms | CSP, SameSite, CORS, password storage | token handling, SSRF, supply-chain attacks | owasp.org Top 10 |
| 8 | CI pipelines | jobs, steps, triggers | caching, matrices, artifacts, secrets | OIDC, untrusted PRs, pinning actions, provenance | docs.github.com/actions |
| 9 | Rust ownership | move, borrow, clone | lifetimes, Rc/Arc, interior mutability | Send/Sync, Pin, unsafe invariants | doc.rust-lang.org/book |

Order of work: Git and HTTP caching next (broadest search demand), then Docker and TypeScript.
Each pool gets one review pass by someone who did not write it before publishing.
