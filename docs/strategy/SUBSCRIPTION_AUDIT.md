# Subscription audit

Checked 2026-12-31 in the code and in RevenueCat. Nothing live was changed. Prices, limits and the order for going live are in [VOXA_PLUS.md](../VOXA_PLUS.md).

**Result:** the setup is consistent and the wording is honest. **No real or sandbox purchase has ever been made**, so buying, restoring and expiring are unproven.

| Check | Finding | State |
|---|---|---|
| Apps in RevenueCat | App Store app and Test Store. No Google Play app, so Android can't sell Plus | Fine for an iPhone launch |
| Store keys | App Store Connect and In-App Purchase keys are saved | Good |
| Products on the paywall | `plus.weekly`, `plus.monthly`, `plus.annually` in offering `default` | Good |
| Unused product | `plus.annual` exists only in RevenueCat and isn't on the paywall | Harmless. Archive it with Baheem's OK |
| Entitlement | All three plans unlock `voxa_plus`. App and server use the same name | Good |
| Prices | Shown from the store in the person's own currency | Good in code |
| Trial eligibility | A trial or lower first price shows only if Apple says the person can use it | Good in code. Apple allows one per person across the three plans |
| Before buying | Price, period, renewal, trial end date, terms, privacy and restore are visible | Good |
| Failed or cancelled purchase | Cancelling shows no error. Other failures show a message and let the person try again | Good in code |
| Restore | On the Plus screen | Untested |
| Renewing, cancelled, expired | Profile and Plus show the date and whether it renews | New. Untested with a real store |
| Failed payment | Tells the person to update it in their store account | New. Untested |
| Changing accounts | RevenueCat signs in and out with the Voxa account | Good in code |
| Same Apple Account, two Voxa accounts | Follows RevenueCat's restore setting. Its [default](https://www.revenuecat.com/docs/projects/restore-behavior) moves the plan to the account that restores, which RevenueCat recommends for apps with sign-in | **Check in the dashboard** |
| Offline | RevenueCat keeps the last known plan on the phone. Practice still needs a connection | Good |
| Server check | The server asks RevenueCat before giving Plus limits. If it can't answer, it says to try again | Good in code. The key is saved but unused so far |
| Apple's server notifications | Not visible from here | **Check in the dashboard.** Without them, renewals and refunds show up late |
| Webhooks | None | Not needed for access. Needed only to put renewals in PostHog |
| Experiments | None running | Correct. Don't start before there is traffic |
| People who used Voxa before Plus | They get one free practice like anyone new. History and lessons stay | Baheem's choice |

## Is there enough free value before the paywall?

One full practice with 12 coach replies and a recap, plus all lessons and history. The Plus screen never appears before the first practice is done.

This is tighter than the old 20 replies a day, and people do complain about locked features (36 low reviews). It is Baheem's decision and the AI cost reason is sound. Watch two numbers before changing it: how many people finish the free practice, and how many of those start a trial.

## Things to be careful with

- The $0.99 first week becomes $2.99 a week, about $156 a year against $49.99 for yearly. The screen shows both prices clearly. [One vendor's comparison](https://unstar.app/blog/is-speak-elsa-talkpal-loora-learna-ai-english-apps-legit-2026) names weekly billing as the top complaint about AI English apps, so watch refunds from that plan first.
- Don't add countdowns, crossed-out prices or a second offer when someone closes the screen.

## Test on a phone before release

1. Buy each plan with a sandbox account. Check the date in the app against Apple's screen.
2. Start the yearly trial, set the reminder, then cancel. The reminder should go and Profile should say it won't renew.
3. Let a sandbox plan expire. Plus should end and the next practice should offer it again.
4. Delete and reinstall, then restore.
5. Sign in as a second Voxa account on the same phone and restore. Write down which account has Plus.
6. Cancel the purchase sheet. Nothing should look like an error.
7. Turn on airplane mode as a member and open Profile.
