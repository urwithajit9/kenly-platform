# Hosting a Kenly quiz on your site

The same steps for every tool site. evnx.dev was the first host (Dec 2026); its values are in the examples. Background and decisions: plan document 6.

A **host** runs Kenly quizzes on its own site and adds:
- its own **recommendation card**, shown on the result as "Recommended by <your domain>";
- up to three **next badges**.

The questions stay Kenly's. Badges earned through a host read **"Kenly · taken on <your domain>"**.

## 1. Before you start

| You need | Example |
|---|---|
| A Kenly workspace for the host. Sign up at kenly.dev/app; the first form asks for the name, address and product website. | slug `evnx`, website `https://evnx.dev` |
| The host's domains, as allowed domains on the workspace's product. The signup website is added for you; add the others in Settings. | `https://evnx.dev`, `https://docs.evnx.dev` |
| The quizzes to host: a domain quiz first, then the tool quiz as the next badge | `kenly/env-and-secrets`, then `kenly/evnx-cli` |
| A recommendation: headline, one line, and a link or a command | "Try evnx", "Validate and scan your .env files.", `curl -fsSL https://evnx.dev/install.sh \| bash` |

## 2. Add the placements

Open **kenly.dev/app → Hosting**. For each quiz the host runs, choose the quiz, write the card (headline, one line, a link or a command) and tick up to three next badges. Add **one placement per quiz the host runs**, including each next badge, so the host's card and "taken on" also apply there. The page then shows the link and the embed code to paste into the site, and 30-day numbers.

Only the host's own quizzes, and quizzes listed in the directory, can be hosted (the database refuses others).

The same placements in SQL, for staff (run in the Supabase SQL editor):

```sql
-- Placement 1: the domain quiz, with the tool quiz as the next badge.
insert into host_placements (tenant_id, quiz_id, headline, body, cta_type, cta_label, cta_value, next_quiz_ids)
select h.id, q.id, 'Try evnx', 'Validate, scan and sync your .env files.', 'command', 'Install',
       'curl -fsSL https://evnx.dev/install.sh | bash',
       array[(select q2.id from quizzes q2 join tenants t2 on t2.id = q2.tenant_id where t2.slug = 'kenly' and q2.slug = 'evnx-cli')]
from tenants h, quizzes q join tenants t on t.id = q.tenant_id
where h.slug = 'evnx' and t.slug = 'kenly' and q.slug = 'env-and-secrets';

-- Placement 2: the tool quiz, linking to the docs, with the domain quiz as the next badge.
insert into host_placements (tenant_id, quiz_id, headline, body, cta_type, cta_label, cta_value, next_quiz_ids)
select h.id, q.id, 'Read the evnx docs', 'Every command, with examples.', 'link', 'Open the docs',
       'https://docs.evnx.dev',
       array[(select q2.id from quizzes q2 join tenants t2 on t2.id = q2.tenant_id where t2.slug = 'kenly' and q2.slug = 'env-and-secrets')]
from tenants h, quizzes q join tenants t on t.id = q.tenant_id
where h.slug = 'evnx' and t.slug = 'kenly' and q.slug = 'evnx-cli';
```

**Check the link** (this should answer 200 with the host's name and domain):

```bash
curl -s "https://api.kenly.dev/v1/hosts/evnx?quiz=kenly/env-and-secrets&return=https%3A%2F%2Fevnx.dev"
# {"name":"evnx","domain":"evnx.dev","return_url":"https://evnx.dev"}
```

## 3. Put it on the site

Load the script once per page (or once in the layout):

```html
<script src="https://cdn.kenly.dev/widget.js" defer></script>
```

| Where | Tag |
|---|---|
| A quiz page, inline | `<kenly-quiz quiz="kenly/env-and-secrets" host="evnx" mode="inline"></kenly-quiz>` |
| A button that opens a dialog | `<kenly-quiz quiz="kenly/evnx-cli" host="evnx" mode="modal" label="Test your evnx skills"></kenly-quiz>` |
| A corner card that offers the quiz after a few seconds (landing pages, blog posts) | `<kenly-quiz quiz="kenly/env-and-secrets" host="evnx" mode="nudge" delay="5"></kenly-quiz>` |
| A plain link (README, email, GitBook) | `https://kenly.dev/q/kenly/env-and-secrets?host=evnx&return=https%3A%2F%2Fevnx.dev` |

**Nudge mode.** The card appears `delay` seconds after the page loads (default 5), bottom-right (full width on phones), and opens the quiz in a dialog. Closing it, or taking the quiz, keeps it away for `snooze-days` (default 30); "Don't show again" stops it for good. This is kept in the visitor's browser per quiz; nothing is sent. `teaser` changes the card's question. The quiz view is counted when the card is seen, not when the page loads.

**What `host` does:**
- **Embedded tags** (inline, dialog): the API accepts `host` only when the page is on one of the host's domains.
- **Plain links:** the API accepts `host` only when `return` is on one of them. The hosted page then shows **"Back to evnx.dev"**, and so does the result.
- **Anywhere else**, `host` is ignored and the quiz runs as Kenly's own.

**Framework notes:**
- **Next.js:** load the script with `next/script` (`strategy="afterInteractive"`) and render the tag from a client component, or use `@kenly-dev/react`.
- **MDX:** register a `KenlyQuiz` component once in the shared MDX components.
- **Content-Security-Policy:** if the site sets one, add `script-src https://cdn.kenly.dev`, `connect-src https://api.kenly.dev` and `img-src https://api.kenly.dev`.

## 4. Check it

1. Take each hosted quiz from the host's site, on a phone and on a computer. The result shows:
   - the host's card ("Recommended by …");
   - the next badges;
   - with a plain link, "Back to …".
2. Claim a badge. The image and the verify page say "taken on <domain>".
3. Click the card and a next badge. Each click is recorded as a `host_click` event under the host's workspace.
4. The host's numbers: run `select * from host_stats('<host tenant id>', 30)` as a member of the host workspace. The admin page will show them (phase 1b).

## 5. Afterwards

- **Pause** a placement: `update host_placements set status = 'paused' …`. This stops hosting that quiz:
  - embeds on the host's own pages are refused, because the host's domain is no longer allowed for that quiz;
  - plain links still open the quiz, as Kenly's own, with no card and no "taken on" on the badge.
- **Change the card:** update `headline`, `body`, `cta_*`. This takes effect on the next result.
- **The host takes over its tool quiz later:** plan 6, section 7.
