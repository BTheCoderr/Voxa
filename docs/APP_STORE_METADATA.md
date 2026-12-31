# Voxa: App Store listing

What to enter in App Store Connect for the next version. Live voice is off in this release, so nothing here offers it. The listing copy comes from Baheem's campaign brief; anything new is a draft for Baheem to approve.

## Listing

| Field | Text |
|---|---|
| Name | Voxa AI Speaking Practice |
| Subtitle | AI conversation coach (the current one) |
| Privacy Policy URL | `https://voxxa.netlify.app/privacy/` |
| Support URL | `https://voxxa.netlify.app/support/` |
| Marketing URL | `https://voxxa.netlify.app/` |

Publish the website pages before submitting. The support address is `SUPPORT_EMAIL` in `marketing/lib/site.ts`. The pages say Voxa, not a company name, because no company is set up; the App Store itself shows the developer account's seller name.

**Promotional text**

> Your next conversation starts here. Rehearse an interview, handle a customer question or practice small talk in Business English, Spanish or Mandarin.

**Description**

> What would you say if an interviewer asked you to introduce yourself? Try your answer in Voxa before the real conversation.
>
> Choose a situation, type or dictate your reply, and review your coach’s suggestions. Listen to a response, try another way to phrase your answer and revisit earlier sessions when you want a refresher.
>
> Practice Business English for interviews, meetings and customer support. Switch to Spanish or Mandarin for everyday conversations.
>
> VOXA PLUS
> Your first practice with the coach is free, along with guided lessons and your history. Voxa Plus is a weekly, monthly or yearly subscription that lets you keep practicing, with up to 60 coach replies and 40 voice plays a day.
>
> Payment is charged to your Apple Account when you confirm. A subscription renews automatically unless you cancel at least 24 hours before the period ends. Cancel any time in your Apple Account settings. A free trial or lower first price renews at the regular price.
>
> Voxa is a practice tool, not a certified language test, and AI replies can be wrong.
>
> Terms: https://voxxa.netlify.app/terms/
> Privacy: https://voxxa.netlify.app/privacy/

Apple requires a working terms link for apps with subscriptions, so keep that line.

**What’s New**

> A new look, and Practice what’s coming: tell Voxa about an interview, meeting or trip and get a short plan for it. Speak your answer and check the words before you send them, try a corrected line again, save phrases to review later, and set a weekly goal. Guided lessons, dark mode, and Voxa Plus to keep practicing after your free first practice.

Send this only once the new server functions are live. Don’t mention French, Arabic or dialects: they are switched off.

**Keywords:** keep the current ones unless Baheem chooses the work-focused variant in the campaign brief.

## App Privacy answers

Tracking: **No**. Voxa has no advertising SDK and shares nothing for ads.

| Data type | Linked to the person | Purposes | Why |
|---|---|---|---|
| Email Address | Yes | App Functionality | Supabase account |
| Name | Yes | App Functionality | Google sends it when someone signs in with Google; kept with the Supabase account |
| Other User Content | Yes | App Functionality | Practice messages, corrections and recaps in Supabase; sent to Groq or Google, and ElevenLabs, with permission |
| User ID | Yes | App Functionality | Voxa account ID in Supabase and RevenueCat |
| Purchase History | Yes | App Functionality, Analytics | RevenueCat |
| Product Interaction | Yes | App Functionality, Analytics | Progress in Supabase, Plus screen visits in RevenueCat, app use in PostHog |
| Crash Data | No | App Functionality, Analytics | PostHog, which is never given the account ID |
| Performance Data | No | App Functionality, Analytics | How long startup, screens, replies and voice take, in PostHog. Add this before the version with [performance monitoring](./PERFORMANCE_MONITORING.md) goes out |
| Other Diagnostic Data | No | App Functionality, Analytics | Connection failures in PostHog, without addresses |

- **Name** stays on the label because of Google sign-in. Apple sign-in asks only for the email address.
- **Audio Data** is not collected while live voice is off. Location is not collected: PostHog's IP lookup is off by default in its React Native SDK.
- If live voice is turned on, add Audio Data and OpenAI here, in both privacy policies and in `components/practice/useAiConsent.tsx`, and bump `lib/ai/consent.ts`.

## Review notes

Create the reviewer's account by hand and enter its password only in App Store Connect.

> Voxa is a practice tool: you type or dictate a reply in a scenario and an AI coach answers with corrections. There is no live voice call in this version. The app asks for permission before it sends practice to an AI company.
>
> To see a practice: sign in with the account provided, open any scenario in Library, agree to share practice with AI, send three or more replies and finish the session. That uses the account's one free practice, so the next one shows Voxa Plus.
>
> To see Voxa Plus: open Profile, then Voxa Plus. Restore purchases, Terms and Privacy are at the bottom of that screen.
>
> To delete an account: Profile, then Delete account. An account made with Sign in with Apple shows Apple's sheet once more, so Voxa can revoke its access.

## Subscriptions

The three plans are in [VOXA_PLUS.md](./VOXA_PLUS.md). The first subscriptions must be added to the app version and submitted with it, each with a review screenshot of the Plus screen from a real iPhone.

## Identifiers

- iOS and Android: `com.baheemferrell.voxa`.
- Version: `expo.version` in `app.json`. The iOS build number must be higher than every uploaded build.
