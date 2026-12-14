#!/usr/bin/env bash
# Fixed deploy for the shared host. One command, always the same steps:
#   1. clean webpack build (scripts/deploy/next-build.mjs)
#   2. split .next into upload parts (scripts/deploy/make-parts.mjs)
#   3. upload parts, delete stale chunks on the host, verify BUILD_ID,
#      then restart (scripts/deploy/deploy-parts.mjs)
# Never run `next build` (Turbopack default) or upload a single route
# file by hand: a mix of builds breaks the home page.
set -euo pipefail
cd "$(dirname "$0")/../.."

rm -rf parts-deploy
node scripts/deploy/next-build.mjs
node scripts/deploy/make-parts.mjs parts-deploy
node scripts/deploy/deploy-parts.mjs ./parts-deploy/p-*.tar.gz
