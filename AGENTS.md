<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Host deploy (fixed method - do not improvise)

The site runs on a shared cPanel/Passenger host from an uploaded `.next` folder.

- Build ONLY with a clean webpack build: `node scripts/deploy/next-build.mjs`
  (deletes `.next`, runs `next build --webpack`, fails on any Turbopack file).
  Bare `next build` (Turbopack) mixed with webpack files breaks the home page:
  wrong async chunk URLs, `ChunkLoadError`, dead language/theme/buttons.
- Deploy ONLY with `npm run host:deploy` (`bash scripts/deploy/deploy.sh`).
  It builds, splits `.next` into parts, uploads them, deletes stale static
  chunks on the host, verifies the host `BUILD_ID` equals the local one,
  and restarts only after verification passes.
- Never upload a single route file or hand-made tar by hand.
  `.next/server`, `.next/static`, `app-path-routes-manifest.json` and
  `BUILD_ID` must always be from the same build.
- Credentials come from `CPUSER` / `CPPASS` env vars. Never put them in code.
