# Temida

v1.2.0 on every platform (the App Store number leads; it can only go up). A private file for people running their own court case. Web, iPhone and Mac. Public repo.

- `web/` vanilla JS PWA, `ios/` and `macos/` SwiftUI, `kmp/` Android and desktop (not shipped)
- Platform notes: `web/CLAUDE.md`, `ios/CLAUDE.md`, `macos/CLAUDE.md`. Design: `docs/ARCHITECTURE.md`. Brand: `brand/BRAND.md`.

## Case content never enters this repo
Not in code, docs, commits or screenshots. It lives in each owner's `brief_data` rows in jaybulb-api.
Run both checks before every push (`.leakterms` is gitignored):
1. `curl -s https://temida.jaybulb.com/ | grep -ciE "$(paste -sd'|' .leakterms)"` prints 0
2. `./tools/check-no-case-content.sh` exits 0

Never push history from the private repo `temida-private`.

## Testing
- Use the QA account in `.env.qa` for anything that writes. Never write with the owner login in `.env`.
- Never screenshot the owner's signed-in page. Use `tools/demo-brief.json`.

## Deploy
- Web: `web/deploy.sh` uploads to the Cloudflare Pages project `themis`. A push deploys nothing. Bump `?v=` on changed assets and add new files to `PUBLISH`.
- Apps: run the `app store` workflow (`gh workflow run appstore.yml`) to sign and upload both; then create the version and submit with `asc`. App Store id 6787857503. If `asc` hangs, set `ASC_BYPASS_KEYCHAIN=1`; on the iMac leave it unset.

## Keep
- Old names stay: bundle id `com.nulljosh.brief`, URL scheme `litigate://`.
- No promo video on the landing page.
- The root holds README, LICENSE, NOTICE and this file. Other markdown goes in `docs/` or `.github/`. CI checks it.
