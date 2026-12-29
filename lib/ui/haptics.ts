import { Platform } from 'react-native';

/** Light tap feedback. No-ops when the native module is unavailable. */
export async function tapHaptic(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const Haptics = await import('expo-haptics');
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    /* optional native module */
  }
}
