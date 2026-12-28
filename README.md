# Christmas Reset Polls

[Open the polls](https://yld10.github.io/christmas-reset/)

Three independent community polls share one page. Visitors can select Good, SoSo or Fuck for each product. On narrow screens, tap or swipe between polls. Use the arrow keys, Home and End while a poll tab has focus. The page follows the system theme until a visitor chooses a theme. Motion can be paused and respects the reduced-motion setting.

| Poll | Results | Direct link |
| --- | --- | --- |
| OpenAI Codex | Stardust | [OpenAI Codex](https://yld10.github.io/christmas-reset/?poll=openai) |
| Google Antigravity | Glass towers | [Google Antigravity](https://yld10.github.io/christmas-reset/?poll=antigravity) |
| Anthropic Claude | Orbit | [Anthropic Claude](https://yld10.github.io/christmas-reset/?poll=anthropic) |

## Holiday announcements

The cards summarize the Christmas 2026 announcements. The voting figures update automatically. The policy text records the announced terms and dates.

- OpenAI Codex — Tibo’s updates on the [first reset](https://x.com/thsottiaux/status/2136547424890200433), [second reset](https://x.com/thsottiaux/status/2136595292728484104) and [third reset](https://x.com/thsottiaux/status/2137338978378641753). The third reset went live at 4 PM PST on December 27 (December 28 at 00:00 UTC).
- Google Antigravity — [Varun Mohan on the extra Gemini reset and the weekly schedule](https://x.com/_mohansolo/status/2136233307503525904).
- Anthropic Claude — [Boris Cherny on the holiday boost](https://x.com/bcherny/status/2135104183485501802), [Lydia Hallie on the reset deadline](https://x.com/lydiahallie/status/2136144788642513305) and [Claude’s official eligibility and expiration terms](https://support.claude.com/en/articles/19096155-holiday-2026-usage-promotion).

## Hosting and setup

GitHub Pages serves `christmas-reset/` and redirects the root there. The `_service` directory contains the Vercel function, database schema and tests. Jekyll excludes this directory from the public site.

Use Node.js 24. From `_service`, run `npm ci` followed by `npm test`. Tests run on disposable local databases. Each product uses its own Turso libSQL database with the same `schema.sql`. Apply the schema to a new database before connecting it.

Deploy only `_service` to Vercel with no framework preset. Configure the production secrets below. Use one token per database with permissions to read, insert and update votes, and to read and update totals. Keep all credentials out of the repository and browser code.

| Product | Database address | Database token |
| --- | --- | --- |
| OpenAI Codex | `TURSO_DATABASE_URL` | `TURSO_AUTH_TOKEN` |
| Google Antigravity | `ANTIGRAVITY_DATABASE_URL` | `ANTIGRAVITY_AUTH_TOKEN` |
| Anthropic Claude | `CLAUDE_CODE_DATABASE_URL` | `CLAUDE_CODE_AUTH_TOKEN` |
| Site visits | `TURSO_DATABASE_URL` | `VISITS_AUTH_TOKEN` |

## Voting

`GET /api/poll?poll=all` returns the three anonymous tallies. The site requests a single snapshot every 15 seconds while visible. Each entry has an independent revision. An unavailable poll returns a null entry so the other polls can keep updating. The public results never include individual ballots.

`POST /api/poll?poll=PRODUCT` with an ID and choice records one vote in the named product. The supported keys are `openai`, `antigravity` and `claude-code`. The public Anthropic Claude link uses `?poll=anthropic`. Its stable API key remains `claude-code`, preserving existing votes and old links. The original URL without a poll parameter addresses OpenAI. An ID without a choice restores the browser's selections. A write to `all` is rejected.

Each browser keeps a random ID. The server stores a digest and the current choice per product. Votes and their counters change atomically. Repeating a choice leaves the total unchanged. Clearing site storage or changing browsers creates another identity. In-memory burst limits apply per active server instance. This is an informal poll. Platform request logs follow the providers’ retention policies.

## Visit counter

The footer reports total page loads across all three polls from December 26, 2026. Each new document counts once on its first visible load, including a reload or opening a direct poll link. Changing tabs, voting, automatic result updates and restoring an existing document from browser history do not create a visit. The count measures views rather than unique people. It excludes visits before the counter was added. A blocked request or a burst limit can cause undercounting.

Apply `_service/visits.sql` to the database addressed by `TURSO_DATABASE_URL`. Its two tables are independent of ballot records. Use a separate token limited to read and update on `site_traffic` and read, insert and delete on `recent_visits`. The only values kept for visit counting are the running total and up to 2,048 random page receipts with their sequence numbers. Receipts are generated anew on each load and are independent of voter identity.

The first visible results request carries a `visit` UUID in its POST body. The response to an all-polls request includes the current count in `X-Page-Views` when available. A read-only GET never increments the counter.

## Assets

Geist is distributed under the [SIL Open Font License](christmas-reset/geist-license.txt). Product icons come from [Lobe Icons](https://github.com/lobehub/lobe-icons), package `@lobehub/icons-static-svg` version 1.107.0, under its [MIT license](christmas-reset/icons-license.txt). The X symbol comes from [Simple Icons](https://simpleicons.org/). Product names and marks belong to their respective owners.
