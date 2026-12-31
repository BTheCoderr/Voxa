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
