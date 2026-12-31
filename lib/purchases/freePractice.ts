import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

import { env } from '@/lib/env';
import { isFreePracticeMarkCurrent, type FreePracticeKind } from '@/lib/purchases/plans';

const USED_KEY = '@voxa/plus/v1/free_practice_used';

/** The server's days start at midnight UTC. */
const serverDay = () => new Date().toISOString().slice(0, 10);

let kindRequest: Promise<FreePracticeKind> | null = null;

/** The server decides which free allowance is on. Without an answer, the app describes the stricter one. */
function fetchFreePracticeKind(accessToken: string): Promise<FreePracticeKind> {
  kindRequest ??= fetch(`${env.aiChatCoachUrl}?health=1`, {
    headers: { Authorization: `Bearer ${accessToken}`, apikey: env.supabaseAnonKey },
  })
    .then(async (res): Promise<FreePracticeKind> => {
      const health = (await res.json()) as { freePractice?: { kind?: string } };
      return health.freePractice?.kind === 'daily' ? 'daily' : 'once';
    })
    .catch(() => {
      kindRequest = null;
      return 'once';
    });
  return kindRequest;
}

export function useFreePracticeKind(accessToken?: string): FreePracticeKind {
  const [kind, setKind] = useState<FreePracticeKind>('once');
  useEffect(() => {
    if (!accessToken || !env.aiChatCoachUrl) return;
    let active = true;
    void fetchFreePracticeKind(accessToken).then((next) => active && setKind(next));
    return () => {
      active = false;
    };
  }, [accessToken]);
  return kind;
}

/**
 * Remembers which account finished its free practice, so the app can offer Voxa Plus before someone
 * types a line. The server decides: on a new phone it says no to the first line instead.
 */
export async function hasUsedFreePractice(userId: string, kind: FreePracticeKind): Promise<boolean> {
  return isFreePracticeMarkCurrent(await AsyncStorage.getItem(USED_KEY), userId, kind, serverDay());
}

export async function markFreePracticeUsed(userId: string): Promise<void> {
  await AsyncStorage.setItem(USED_KEY, `${userId}@${serverDay()}`);
}
