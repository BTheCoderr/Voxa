import AsyncStorage from '@react-native-async-storage/async-storage';

const SHOWN_KEY = '@voxa/plus/v1/after_practice_shown';

/** True the first time only, so the Plus screen opens by itself at most once on a device. */
export async function claimAfterPracticePaywall(): Promise<boolean> {
  if ((await AsyncStorage.getItem(SHOWN_KEY)) === 'true') return false;
  await AsyncStorage.setItem(SHOWN_KEY, 'true');
  return true;
}
