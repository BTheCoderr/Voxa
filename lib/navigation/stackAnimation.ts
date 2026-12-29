import { Platform } from 'react-native';

import {
  type StackAnimationPreset,
  stackAnimationForPlatform,
} from '@/lib/navigation/stackAnimationCore';

export type { StackAnimationPreset } from '@/lib/navigation/stackAnimationCore';

/**
 * Native stack transitions on web use Reanimated layout animations. Missing DOM snapshots
 * during cleanup can throw (reading 'top' of undefined). Keep motion on iOS/Android only.
 */
export { stackAnimationForPlatform };

/** Use for expo-router / react-native-screens `animation` screen options. */
export function stackAnimation(preset: StackAnimationPreset = 'default'): StackAnimationPreset {
  return stackAnimationForPlatform(Platform.OS, preset);
}