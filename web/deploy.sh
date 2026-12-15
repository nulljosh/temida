#!/usr/bin/env bash
# Publish the Temida web app to Cloudflare Pages (project `temida`).
#
# This script used to copy files into `nulljosh.github.io/brief` — a GitHub Pages
# mirror from the old monorepo layout that no longer exists on disk, so every run
# died at `cd`. The real host is the direct-upload Pages project `themis`, which
# is NOT git-connected: `git push` deploys nothing.
#
# It used to scrape an API token out of ~/.wrangler/config/default.toml and pass it as
# CLOUDFLARE_API_TOKEN. That grep picked up the wrong value and every deploy died on
# "Invalid access token [9109]" — plain wrangler with the stored OAuth creds works fine
# (`npx wrangler whoami` confirms), so the scrape is gone. Re-auth with `wrangler login`.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

# _headers must stay in this list. It carries the CSP and HSTS; Pages only applies it if
# it is actually uploaded, and for months it was not, so the site shipped with no CSP at all.
PUBLISH=(boot.js auth.js i18n.js i18n.json spark-client.js script.js style.css sw.js manifest.json _headers
         icon.svg favicon.svg apple-touch-icon.png privacy.html tokens.css og.png engrave.js webmcp.js author.js law.js law.json calls.js files.js casefile.js hero.css hero.js shot-case.webp shot-tasks.webp shot-money.webp clip-case.mp4 clip-tasks.mp4 clip-money.mp4)

STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

cp "${PUBLISH[@]}" "$STAGE/"
cp -R brand "$STAGE/brand"
cp -R vendor "$STAGE/vendor"

cp index.html "$STAGE/index.html"

# Syntax gate — never ship JS that won't parse.
node --check "$STAGE/script.js"
node --check "$STAGE/auth.js"
node --check "$STAGE/boot.js"
# _headers refuses inline scripts, so one slipped back into the page would silently not run.
if grep -nE "<script>| on[a-z]+=\"" "$STAGE/index.html"; then echo "inline script in index.html"; exit 1; fi
node --check "$STAGE/spark-client.js"
node --check "$STAGE/law.js"
node --check "$STAGE/calls.js"
node --check "$STAGE/files.js"
node --check "$STAGE/casefile.js"
node --check "$STAGE/engrave.js"
node --check "$STAGE/hero.js"
node --check "$STAGE/i18n.js"

npx wrangler pages deploy "$STAGE" --project-name themis --branch main
