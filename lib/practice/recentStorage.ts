import AsyncStorage from '@react-native-async-storage/async-storage';

import { noteFinished, noteVisit, readRecent, type RecentPractice } from '@/lib/practice/recentPractice';

const KEY = '@voxa/practice/v1/recent';

export async function loadRecent(): Promise<RecentPractice> {
  return readRecent(await AsyncStorage.getItem(KEY).catch(() => null));
}

async function update(change: (recent: RecentPractice) => RecentPractice): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(change(await loadRecent())));
  } catch (e) {
    console.warn('recentPractice', e);
  }
}

export const recordVisit = (key: string) => update((recent) => noteVisit(recent, key));
export const recordFinished = (key: string, replies: string[]) => update((recent) => noteFinished(recent, key, replies));

export async function clearRecent(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}
