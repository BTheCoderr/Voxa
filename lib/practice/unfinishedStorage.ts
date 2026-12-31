import AsyncStorage from '@react-native-async-storage/async-storage';

import { readUnfinished, type UnfinishedPractice } from '@/lib/practice/unfinishedPractice';

const UNFINISHED_KEY = '@voxa/practice/v1/unfinished';

export async function loadUnfinished(userId: string): Promise<UnfinishedPractice | null> {
  try {
    return readUnfinished(await AsyncStorage.getItem(UNFINISHED_KEY), userId);
  } catch {
    return null;
  }
}

/** Losing this copy must never interrupt a practice, so failures are only logged. */
export async function saveUnfinished(practice: UnfinishedPractice): Promise<void> {
  try {
    await AsyncStorage.setItem(UNFINISHED_KEY, JSON.stringify(practice));
  } catch (e) {
    console.warn('saveUnfinished', e);
  }
}

export async function clearUnfinished(): Promise<void> {
  try {
    await AsyncStorage.removeItem(UNFINISHED_KEY);
  } catch (e) {
    console.warn('clearUnfinished', e);
  }
}
