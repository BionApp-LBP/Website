# Bion web app release candidate

Based on BionApp-LBP/Website `main` commit 1fb4ec491de8fb912651a895d8fb8609b2f671c8. The real homepage is the rewrite to `public/bion-colour-city.html`. The separate legacy credit app and unpublished multichain checkout are outside this patch. No Scan to Pay was added.

## Public first phase
- The shopping catalogue can be browsed without a login. The existing shop and Telegram gift card destinations are explicitly labelled external handoffs, not a web checkout or attribution integration.
- Wallet sign-in has no active control until the backend verifies a signature and maps the proven wallet to an existing Bion identity. No email form or account HTTP endpoints are exposed in this phase; earlier adapter code is retained separately in repository history and inactive UI files.

## Original candidate scope
- The Colour City homepage's Launch App opens the new `/app` hub. The homepage no longer links directly to legacy credit or shows its calculator or active eligibility claims. Credit, local ramps, and virtual cards are noninteractive Coming Soon tiles.
- Shopping is a public read-only catalogue. No native tracked purchase link or cashback attribution is claimed. Gift cards use the authenticated read-only catalogue, with no checkout, charge or fulfilment in this patch.
- The account adapter is off by default. It is designed to use Bion email/password sign-in and show only real points balance, eligible earning opportunities, and referral count/code. No points are purchased or awarded here. Telegram-only identity linking and web referral attribution are unverified.

## Release gates
1. Verify the existing Bion backend login gateway in sandbox. Configure canonical HTTPS origin, secret injection and rate limiting as described in BION-REWARDS-INTEGRATION.md. Confirm logout/token revocation, cross-account isolation, balance, eligible web activities, and referral attribution before enabling account routes.
2. Connect the existing multichain checkout, not a second payment flow. Verify wallet/chain/token selection, matching, pending/error states, and idempotent fulfilment with no real funds. Keep payments off until the approved sandbox verifies the full purchase.
3. Verify authenticated shopping click and cashback attribution end to end. Keep unverified store tracking out of the web launch.
4. Inject verified runtime settings into the VPS container outside rsync's deleted application directory. Confirm rollback. Main auto-deploys; this is a review candidate until the launch gates pass.

## Checks
- `npm ci` using the repository lockfile and `npm run build` (including TypeScript).
- `node --test test/bion-web-account.test.mjs tests/bion-catalogue.test.mjs`.
- Check actual `/` and every Launch App link into `/app`; validate guest gating and unavailable states.
- Fixture checks don't verify live accounts, real earning/referral attribution, gift-card fulfilment, tracked cashback, or real multichain settlement.
