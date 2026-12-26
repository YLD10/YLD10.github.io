# Cloudspire save sync

[Cloud saves](https://yld10.github.io/jiuzhou/#cloud) is an opt-in feature of the web edition. Choose **Enable cloud saves** on the device with your current progress. To retain an older file as a recoverable version during setup, use **Add an older save** before enabling. The current browser save remains the latest. Select **Link a device**, scan with your own phone, then confirm the incoming hero in your usual browser. Each QR code is single use and expires after five minutes. Do not post it or forward it.

When connected, the game checks for changes every 30 seconds while visible and after milestones. It also checks when the tab returns to the foreground or reconnects. Changes made on both devices require a choice. Restoring one of the most recent five versions writes a new revision. On a shared device, use local play instead. Clearing all linked browsers removes your access, so keep a separate exported save.

## Deployment

GitHub Pages serves the assets in `jiuzhou/`. Its worker caches only the public game within this path. This directory is excluded from Pages. Deploy only this directory as a Vercel project, with a separate Turso database provisioned using `schema.sql`. Supply `TURSO_DATABASE_URL` and a database-scoped `TURSO_AUTH_TOKEN` as sensitive production environment variables. Only table access for the operations in `lib/store.js` is required.

Run `npm ci` and `npm test` on Node 24. Tests use an in-memory database. The production origin is allowlisted in `api/sync.js`. Changing the deployment hostname also requires rebuilding the web client and updating its connection policy.

The browser encrypts each save with AES-GCM before sending it. The API stores opaque revisions, device credential digests, encrypted key envelopes for pending links, timestamps and short-lived registration counters. Invites carry a temporary secret in a URL fragment. Redeeming the matching ticket and registering a device are one database transaction. Treat device storage and QR codes as private. Exported JSON files contain the playable character without cloud credentials.
