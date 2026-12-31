# App Store growth plan

Drafts for Baheem to choose from. The approved listing text stays in [APP_STORE_METADATA.md](../APP_STORE_METADATA.md) and nothing in App Store Connect was changed.

## Where it stands

[Voxa is live](https://apps.apple.com/app/voxa-ai-speaking-practice/id6771445659) in an older version with no ratings. Search ranking for our terms isn't known, because App Store Connect's analytics can't be read from here.

## Name, subtitle and keywords

| Field | Now | Recommended test | Length |
|---|---|---|---|
| Name | Voxa AI Speaking Practice | Keep | 25 of 30 |
| Subtitle | AI conversation coach | **Rehearse real conversations** | 27 of 30 |
| Other subtitle | | Practice before it matters | 26 of 30 |

The recommended subtitle says what people do. "AI" is already in the name, so the current one spends space twice.

**Keywords, work version (98 of 100 bytes):**
`interview,job,english,spanish,mandarin,chinese,conversation,business,meeting,rehearse,fluent,learn`

**Keywords, everyday version (99 of 100 bytes):**
`english,spanish,mandarin,chinese,travel,small talk,conversation,learn,language,coach,phrases,dating`

Apple [allows 100 bytes](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information/) and doesn't allow other apps' names, so no "Duolingo" there. Change the subtitle and the keywords in different releases, or we won't know which one helped.

## Screenshots

Use real captures from the release build. Order:

1. **Rehearse the conversation before it happens.** Practice screen
2. **Tell your coach what's coming up.** The own-situation field
3. **See a better way to say it, and why.** A correction
4. **Start easier. Go harder when you're ready.** Coach level
5. **Pick up where you left off.** Home with an unfinished practice
6. **First practice free. No ads.** The recap

Label sample conversations as examples. Don't show stars, awards or user numbers.

## Custom product pages

Apple allows [up to 70, and each can have its own search keywords](https://developer.apple.com/app-store/custom-product-pages/). Start with two:

| Page | First screenshot | Send people from |
|---|---|---|
| Interviews | Job interview practice with "hotel job on Friday" | Interview videos and web page |
| Travel | Airport or restaurant practice | Travel videos |

## In-app events

Apple wants [a timely event, not a daily task or a price offer](https://developer.apple.com/app-store/in-app-events/), up to 31 days long. One idea that fits: **Interview Week**, five interview situations released together. It needs that content first, so it isn't ready.

## Ratings

Voxa doesn't ask for ratings today. Add Apple's own rating prompt after a second finished practice, never after an error or on the Plus screen, and ask everyone, not only happy people. It is small, but it's a new feature, so it's in Baheem's hands.

## Measuring

Once a week: impressions, product page views, installs and where they came from in App Store Connect, next to finished first practices in PostHog. Keep a store change if installs per view rise for two full weeks and finished practices per install don't fall. With few visitors this will be a hint, not proof.
