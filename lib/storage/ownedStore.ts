import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

import { useAuth } from '@/lib/auth/AuthContext';

/**
 * Something kept on this phone for one account. Another account on the same phone never sees it, and
 * deleting the account removes it with every other `@voxa/` key.
 */
export function createOwnedStore<T>(name: string, empty: T, read: (raw: string | null) => T) {
  const keyFor = (owner: string) => `@voxa/${name}/v1/${owner}`;
  const listeners = new Set<() => void>();
  let owner: string | null = null;
  let value = empty;
  let loaded: Promise<void> = Promise.resolve();

  const publish = (next: T) => {
    value = next;
    listeners.forEach((listener) => listener());
  };

  const load = (nextOwner: string) => {
    if (owner === nextOwner) return;
    owner = nextOwner;
    publish(empty);
    loaded = AsyncStorage.getItem(keyFor(nextOwner))
      .then((raw) => {
        if (owner === nextOwner) publish(read(raw));
      })
      .catch((e: unknown) => console.warn(`load ${name}`, e));
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  return {
    use(): T {
      const { user } = useAuth();
      const nextOwner = user?.id ?? 'this-phone';
      useEffect(() => load(nextOwner), [nextOwner]);
      return useSyncExternalStore(subscribe, () => value, () => empty);
    },
    current: () => value,
    async update(change: (current: T) => T): Promise<void> {
      await loaded;
      if (!owner) return;
      publish(change(value));
      await AsyncStorage.setItem(keyFor(owner), JSON.stringify(value));
    },
  };
}
