import { Platform } from 'react-native';

import { env } from '@/lib/env';

/** Practice screens require a native build (not Expo Go web). */
export function isNativePracticeClient(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

/**
 * The app can open the live voice UI and call `realtime-session`.
 * Minting still requires `VOXA_REALTIME_ENABLED=true` on the Edge Function.
 */
export function isLiveVoicePracticeReachable(): boolean {
  return isNativePracticeClient() && env.realtimeSessionConfigured;
}

export const LIVE_VOICE_SERVER_NOTE =
  'Live voice also requires server enablement for this release. If it is off, you will see a clear message — text practice still works.';

export const LIVE_VOICE_UNAVAILABLE_ON_DEVICE =
  'Live voice practice needs the iOS or Android app with realtime configured. Text practice works here.';