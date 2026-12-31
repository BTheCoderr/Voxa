# Apple and Google sign-in

The sign-in screen reads Supabase's public `/auth/v1/settings` and only shows a button once its provider is switched on there. On iPhone, Google also waits for Apple, because App Review expects Sign in with Apple (or an equal) beside Google. No app update is needed to turn a button on or off.

| | How it works |
|---|---|
| Apple | Native iPhone sheet (`expo-apple-authentication`), then `signInWithIdToken`. Asks for the email address only. |
| Google | Google's page in the system sign-in browser, then back to `voxa://auth/callback`. No Google package in the app. |

Supabase links accounts that share the same confirmed email. Someone who picks Apple's Hide My Email gets a separate account from an earlier email one.

## Switch on Apple

1. The build needs the Sign in with Apple capability. `ios.usesAppleSignIn` in `app.json` asks for it, and EAS adds it to the app's identifier when the build signs in to Apple.
2. Supabase, Authentication, Sign In / Providers, Apple: turn it on, set **Client IDs** to `com.baheemferrell.voxa` and leave **Secret Key** empty. The secret is only for signing in through a web page. It is never a password.

## Switch on Google

1. In Google Cloud, open Google Auth Platform. Fill in Branding (name Voxa, support email, `https://voxxa.netlify.app` with its privacy and terms pages), choose External under Audience, and publish the app.
2. Under Clients, create a **Web application** client with this redirect address: `https://nsgrmaygwzdiyiijgpvd.supabase.co/auth/v1/callback`
3. Supabase, Google provider: turn it on and paste the Client ID and Client Secret.

Until Google verifies the brand, its page may name the Supabase address instead of Voxa. Changing the address itself needs a Supabase custom domain.

## Disconnect Apple when an account is deleted

Apple asks apps with Sign in with Apple to revoke access on deletion. The app gets a fresh one-time code from Apple's sheet and `delete-account` trades it for a token and revokes it. This needs:

1. In Apple Developer, Keys: a key with Sign in with Apple enabled for Voxa. The `.p8` file downloads once.
2. Supabase Edge Function secrets: `APPLE_TEAM_ID`, `APPLE_KEY_ID` and `APPLE_PRIVATE_KEY` (the whole contents of the `.p8` file).
3. `delete-account` deployed from this version.

Do all three before App Review. If Apple can't be reached, the account is still deleted and the app explains how to remove Voxa in iPhone Settings.

## Check on a real iPhone

- New account with Apple, with and without Hide My Email, and with Google.
- Closing either sheet returns to the sign-in screen with no error.
- An existing email account signs in with Google on the same address and keeps its history.
- Delete an Apple account, then check Voxa is gone from iPhone Settings, your name, Sign in with Apple.
