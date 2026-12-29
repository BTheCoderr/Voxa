import AsyncStorage from '@react-native-async-storage/async-storage';

const USED_KEY = '@voxa/plus/v1/free_practice_used';

/**
 * Remembers which account finished its free practice, so the app can offer Voxa Plus before someone
 * types a line. The server decides: on a new phone it says no to the first line instead.
 */
export async function hasUsedFreePractice(userId: string): Promise<boolean> {
  return (await AsyncStorage.getItem(USED_KEY)) === userId;
}

export async function markFreePracticeUsed(userId: string): Promise<void> {
  await AsyncStorage.setItem(USED_KEY, userId);
}
