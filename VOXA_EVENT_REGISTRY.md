# Voxa event registry

Ten practice events for the App Store's in-app events. **None is published, submitted or open.** Each has a link, a page in the app, objectives, steps, saved progress, a recap and a website page. The list lives in `constants/events.ts`; this file describes it.

| Event | Name in the App Store | Badge | Steps | Dates |
|---|---|---|---|---|
| The Interview Warmup | The Interview Warmup (20) | Challenge | 3 | none |
| A Seat at the Table | A Seat at the Table (19) | Challenge | 3 | none |
| Small Talk Comeback | Small Talk Comeback (19) | Challenge | 3 | none |
| Your First Day at Work | Your First Day at Work (22) | Special Event | 3 | none |
| The Salary Conversation | The Salary Conversation (23) | Challenge | 3 | none |
| Airport English | Airport English (15) | Special Event | 3 | none |
| Customer Service Under Pressure | Service Under Pressure (22) | Challenge | 3 | none |
| Five Days of Confidence | Five Days of Confidence (23) | Challenge | 5 | none |
| The Networking Room | The Networking Room (19) | Special Event | 3 | none |
| A Difficult Conversation | A Difficult Conversation (24) | Special Event | 3 | none |

## Links

| Event | In the app | Website |
|---|---|---|
| The Interview Warmup | `voxa://event/interview-warmup` | `/events/interview-warmup/` |
| A Seat at the Table | `voxa://event/seat-at-the-table` | `/events/seat-at-the-table/` |
| Small Talk Comeback | `voxa://event/small-talk-comeback` | `/events/small-talk-comeback/` |
| Your First Day at Work | `voxa://event/first-day-at-work` | `/events/first-day-at-work/` |
| The Salary Conversation | `voxa://event/salary-conversation` | `/events/salary-conversation/` |
| Airport English | `voxa://event/airport-english` | `/events/airport-english/` |
| Customer Service Under Pressure | `voxa://event/customer-service-under-pressure` | `/events/customer-service-under-pressure/` |
| Five Days of Confidence | `voxa://event/five-days-of-confidence` | `/events/five-days-of-confidence/` |
| The Networking Room | `voxa://event/networking-room` | `/events/networking-room/` |
| A Difficult Conversation | `voxa://event/difficult-conversation` | `/events/difficult-conversation/` |

Never change a link after its event is published.

## App Store text

| Event | Short (50 at most) | Long (120 at most) |
|---|---|---|
| The Interview Warmup | Three short practices before your interview (43) | Practice your introduction, one strong story and a surprise question with an AI coach. (86) |
| A Seat at the Table | Speak up in your next meeting (29) | Practice joining a discussion, disagreeing politely and closing with a clear next step. (87) |
| Small Talk Comeback | Keep a friendly chat going (26) | Three relaxed practices to start a chat, add one detail and move to a new topic. (80) |
| Your First Day at Work | Meet your new team with less stress (35) | Practice introducing yourself, asking for help and joining your new team at lunch. (82) |
| The Salary Conversation | Practice asking for the pay you want (36) | Rehearse naming your number, giving your reasons and answering a no. Language practice only. (92) |
| Airport English | Be ready for check-in, security and delays (42) | Three short practices in English for check-in, a flight change and a missing bag. (81) |
| Customer Service Under Pressure | Stay calm with an upset customer (32) | Practice listening, saying no kindly and closing a hard call with a clear next step. (84) |
| Five Days of Confidence | Five small practices, at your own pace (38) | One short conversation a day, from an easy hello to a hard question. Miss a day and carry on. (93) |
| The Networking Room | Meet someone new and leave politely (35) | Practice opening with a stranger, asking good follow-ups and ending the conversation well. (90) |
| A Difficult Conversation | Say the hard thing clearly and kindly (37) | Rehearse opening a hard talk, making one clear request and staying calm if it gets tense. (89) |

"Customer Service Under Pressure" is one character over Apple's 30, so it has a shorter store name. The copy is a draft for Baheem's approval. **Event images aren't made yet.** Apple needs one for the event card and one for its details page.

## How each one behaves

| When | What people see |
|---|---|
| No dates | "This event isn't open yet", and a way to normal practice |
| Before the start | When it opens |
| Open | Objectives, steps, progress and the start button |
| After the end | That it has ended. Finished steps and the recap stay |
| Not signed in | The full page. Starting a step asks for an account, then returns to the event |
| Free practice used | Plus, or lessons. An event doesn't give extra free practices |
| Unknown link | "Event not found" and a way home |

**Decide before publishing:** an event has three to five steps, and a free account has one practice. People who come for an event will meet the Plus screen after the first step. The event text should say so, or the free allowance should change.

## Checks

- All ten links opened from closed and while the app was open, as a guest and signed in: **pass in a browser**. On an iPhone: **not done**.
- Name and text lengths, at most 31 days, valid steps: automatic tests.
- To see an event before it has dates, use a test build with `EXPO_PUBLIC_EVENTS_PREVIEW=1`. The release check refuses that switch in production.

## Opening one

1. Version 1.1.0 is live, and the ten links pass on an iPhone.
2. Set `schedule` with a start and end, at most 31 days apart. It ships with an app update, so choose dates early.
3. Publish the website page, if the link should also work for people without the app.
4. Make the images, enter the event in App Store Connect, and let Baheem submit it.

Apple's rules: at most 15 approved and 10 published at once, promoted up to 14 days before. Apple recommends a universal link (`https://`) and accepts an app link like ours. Universal links need a domain file and a new build with "associated domains". That isn't set up, and waits for a decision on the final domain. Source: [Apple, in-app events](https://developer.apple.com/app-store/in-app-events).
