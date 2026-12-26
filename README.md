# OpenAI’s Christmas Reset

An independent community poll. Choose Good, SoSo or Fuck. The interface follows the system color scheme and remembers a manual theme choice.

## Site and API

GitHub Pages serves `christmas-reset/` and redirects the root there. The `_service` directory contains the Vercel function, database schema and tests. Jekyll excludes this directory from the public site.

Use Node.js 24. From `_service`, run `npm ci` followed by `npm test`. The tests use disposable local libSQL databases. Apply `schema.sql` once to a dedicated Turso libSQL database. It can be applied again without resetting the votes.

Deploy only `_service` as a Vercel project with no framework preset. Set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in the production environment. Use a token for the one database. Keep credentials out of the repository and client code. Verify the deployed HTTPS URL before promoting the static site. The public tally is available at `GET /api/poll`.

## Counting and privacy

Each browser keeps a random ID. The server stores a digest of the ID and the current choice in a single row. A vote and its counter changes are atomic. Sending the same choice again leaves the totals unchanged. The browser asks the server to restore the selection after a reload and checks for updates every 15 seconds while visible.

No login is required. Clearing browser storage or using a different browser creates a new identity. In-memory burst limits apply per active server instance. The poll is intended for informal community feedback. Platform request logs follow the providers’ retention policies.
