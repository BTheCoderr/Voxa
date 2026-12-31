import AsyncStorage from '@react-native-async-storage/async-storage';

import { trackEvent } from '@/lib/analytics/track';

/** Sends a milestone the first time it happens on this phone. */
export async function trackOnce(
  name: string,
  properties?: Parameters<typeof trackEvent>[1],
): Promise<void> {
  const key = `@voxa/analytics/v1/once/${name}`;
  try {
    if (await AsyncStorage.getItem(key)) return;
    await AsyncStorage.setItem(key, '1');
    trackEvent(name, properties);
  } catch {
    // Analytics never gets in the way of practice.
  }
}
