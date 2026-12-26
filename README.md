# Christmas Reset Polls

[Open the polls](https://yld10.github.io/christmas-reset/)

Three independent community polls share one page. Visitors can select Good, SoSo or Fuck for each product. On narrow screens, tap or swipe between polls. Use the arrow keys, Home and End while a poll tab has focus. The page follows the system theme until a visitor chooses a theme. Motion can be paused and respects the reduced-motion setting.

| Poll | Results | Direct link |
| --- | --- | --- |
| OpenAI | Stardust | [OpenAI](https://yld10.github.io/christmas-reset/?poll=openai) |
| Google Antigravity | Glass towers | [Google Antigravity](https://yld10.github.io/christmas-reset/?poll=antigravity) |
| Anthropic | Orbit | [Anthropic](https://yld10.github.io/christmas-reset/?poll=anthropic) |

## Hosting and setup

GitHub Pages serves `christmas-reset/` and redirects the root there. The `_service` directory contains the Vercel function, database schema and tests. Jekyll excludes this directory from the public site.

Use Node.js 24. From `_service`, run `npm ci` followed by `npm test`. Tests run on disposable local databases. Each product uses its own Turso libSQL database with the same `schema.sql`. Apply the schema to a new database before connecting it.

Deploy only `_service` to Vercel with no framework preset. Configure the six production secrets below. Use one token per database with permissions to read, insert and update votes, and to read and update totals. Keep all credentials out of the repository and browser code.

| Product | Database address | Database token |
| --- | --- | --- |
| OpenAI | `TURSO_DATABASE_URL` | `TURSO_AUTH_TOKEN` |
| Google Antigravity | `ANTIGRAVITY_DATABASE_URL` | `ANTIGRAVITY_AUTH_TOKEN` |
| Anthropic | `CLAUDE_CODE_DATABASE_URL` | `CLAUDE_CODE_AUTH_TOKEN` |

## Voting

`GET /api/poll?poll=all` returns the three anonymous tallies. The site requests a single snapshot every 15 seconds while visible. Each entry has an independent revision. An unavailable poll returns a null entry so the other polls can keep updating. The public results never include individual ballots.

`POST /api/poll?poll=PRODUCT` with an ID and choice records one vote in the named product. The supported keys are `openai`, `antigravity` and `claude-code`. The public Anthropic link uses `?poll=anthropic`. Its stable API key remains `claude-code`, preserving existing votes and old links. The original URL without a poll parameter addresses OpenAI. An ID without a choice restores the browser's selections. A write to `all` is rejected.

Each browser keeps a random ID. The server stores a digest and the current choice per product. Votes and their counters change atomically. Repeating a choice leaves the total unchanged. Clearing site storage or changing browsers creates another identity. In-memory burst limits apply per active server instance. This is an informal poll. Platform request logs follow the providers’ retention policies.

## Assets

Geist is distributed under the [SIL Open Font License](christmas-reset/geist-license.txt). Product icons come from [Lobe Icons](https://github.com/lobehub/lobe-icons), package `@lobehub/icons-static-svg` version 1.107.0, under its [MIT license](christmas-reset/icons-license.txt). Product names and marks belong to their respective owners.
