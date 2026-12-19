# Bion web storefront release checks

Start from the public homepage's **Launch App** button and run every journey at desktop and narrow phone widths. Use an approved provider sandbox and a seeded wallet-linked account. The live Bion website, legacy checkout, and STAO are not test fixtures. A passing unit test, built page, or merchant redirect does not demonstrate provider fulfillment or cashback.

| Journey | Customer-visible pass condition | Release proof |
| --- | --- | --- |
| Browse shopping | Find a real brand using search and a category; open its Bion offer page and see the current cashback rate and available terms. | Live read-only catalogue; mobile and desktop browser |
| Activate cashback | Sign in and activate the correct offer; see the correct merchant after Bion starts the tracked trip. Never give a no-tracking URL from the activation button. | Provider test callback or approved test transaction credited to that same account |
| Buy a gift card | Choose market, brand and denomination, then pay in Bion's web app. See the correct pending/completed state. Retrieve the fulfilled sandbox voucher from order history after reload. | A no-funds provider sandbox, plus owner isolation checks under two seeded accounts |
| See points and referrals | Connect a wallet for an existing Bion account. Compare its real balance, ways to earn and referral link and activity with the Mini App. No points purchases. | Known wallet-linked test account; another account cannot read those records |
| Credit and regression | Credit displays Coming soon without an application. No web scan-to-pay. Confirm the existing `/pay` path still loads without placing an order. | Public read-only smoke before and after cutover |

Use separate staging configuration for Bion's API and provider sandbox. If a gate can't be verified, keep the dependent production path disabled and name the unverified journey in the release notes. Never log signed session material, voucher/PIN details, or payment credentials. Cover pending, cancellation, expired authorization, and double-submission with non-production tests.
