/** Removes text from error reports. Free of React Native imports for tests. */
type AnalyticsEvent = { event: string; properties?: Record<string, unknown> };

/**
 * An error message can quote what someone wrote, for example when a reply can't be read. Its name and
 * the place in the code are enough to find the problem, so the message never leaves the phone.
 */
export function redactErrors<E extends AnalyticsEvent>(event: E | null): E | null {
  if (!event?.properties) return event;
  const { $exception_list: list, ...properties } = event.properties;
  delete properties.$exception_message;
  if (Array.isArray(list)) {
    properties.$exception_list = list.map((exception: Record<string, unknown>) => ({ ...exception, value: '' }));
  }
  return { ...event, properties };
}

const EMAIL = /[^\s@/:]+@[^\s@/]+\.[a-z]{2,}/i;
const SECRET = /eyJ[\w-]{8,}|\b(?:access|refresh|id)?_?token\b\s*[=:]|\b(?:gsk|sk|phx|sb_secret|appl|goog)_[\w-]{8,}|\bBearer\s/i;
/** Names, ids and versions are short. Anything longer in one of our own events is a mistake. */
const LONGEST_OWN_TEXT = 120;

const isPrivate = (value: string) => EMAIL.test(value) || SECRET.test(value);

function clean(properties: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(properties).flatMap(([name, value]) => {
      // PostHog adds the link that opened the app. A sign-in or password link carries the login itself.
      if (/url|referrer|href/i.test(name)) return [];
      if (typeof value !== 'string') return [[name, value]];
      return isPrivate(value) || (!name.startsWith('$') && value.length > LONGEST_OWN_TEXT) ? [] : [[name, value]];
    }),
  );
}

/** The last check before anything is sent: no links, logins, emails or long texts, whichever code added them. */
export function dropPrivate<
  E extends AnalyticsEvent & { $set?: Record<string, unknown>; $set_once?: Record<string, unknown> },
>(event: E | null): E | null {
  if (!event) return event;
  return {
    ...event,
    ...(event.properties ? { properties: clean(event.properties) } : {}),
    ...(event.$set ? { $set: clean(event.$set) } : {}),
    ...(event.$set_once ? { $set_once: clean(event.$set_once) } : {}),
  };
}

const HOUR_MS = 60 * 60_000;

/** Stops a fault that repeats itself from sending events without end. */
export function limitEvents(perHour: number, now: () => number = Date.now) {
  let hour = now();
  let sent = 0;
  return <E>(event: E | null): E | null => {
    if (!event) return event;
    if (now() - hour >= HOUR_MS) {
      hour = now();
      sent = 0;
    }
    sent += 1;
    return sent > perHour ? null : event;
  };
}
