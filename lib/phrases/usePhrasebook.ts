import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';

import { trackEvent } from '@/lib/analytics/track';
import { useAuth } from '@/lib/auth/AuthContext';
import {
  addPhrase,
  phraseId,
  readPhrases,
  removePhrase,
  reviewPhrase,
  type NewPhrase,
  type SavedPhrase,
} from '@/lib/phrases/phrasebook';

/** Each account has its own list on this phone. Deleting the account clears every key like this. */
const keyFor = (owner: string) => `@voxa/phrases/v1/${owner}`;

const EMPTY: SavedPhrase[] = [];
let owner: string | null = null;
let phrases = EMPTY;
let loaded: Promise<void> = Promise.resolve();
const listeners = new Set<() => void>();

function publish(next: SavedPhrase[]) {
  phrases = next;
  listeners.forEach((listener) => listener());
}

function load(nextOwner: string): Promise<void> {
  if (owner === nextOwner) return loaded;
  owner = nextOwner;
  publish(EMPTY);
  loaded = AsyncStorage.getItem(keyFor(nextOwner))
    .then((raw) => {
      if (owner === nextOwner) publish(readPhrases(raw));
    })
    .catch((e: unknown) => console.warn('loadPhrases', e));
  return loaded;
}

async function change(update: (current: SavedPhrase[]) => SavedPhrase[]): Promise<void> {
  await loaded;
  const savedFor = owner;
  if (!savedFor) return;
  publish(update(phrases));
  await AsyncStorage.setItem(keyFor(savedFor), JSON.stringify(phrases));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Works without a connection. The phrases stay on this phone. */
export function usePhrasebook() {
  const { user } = useAuth();
  const nextOwner = user?.id ?? 'this-phone';
  useEffect(() => {
    void load(nextOwner);
  }, [nextOwner]);

  const list = useSyncExternalStore(subscribe, () => phrases, () => EMPTY);
  const ids = useMemo(() => new Set(list.map(({ id }) => id)), [list]);

  const isSaved = useCallback((path: string, text: string) => ids.has(phraseId(path, text)), [ids]);
  const toggle = useCallback(async (phrase: NewPhrase) => {
    const id = phraseId(phrase.path, phrase.text);
    const saving = !phrases.some((saved) => saved.id === id);
    trackEvent('phrase_saved_changed', { saved: saving, kind: phrase.kind, learning_path: phrase.path });
    await change((current) => (saving ? addPhrase(current, phrase) : removePhrase(current, id)));
  }, []);
  const review = useCallback(async (id: string, remembered: boolean) => {
    trackEvent('phrase_reviewed', { remembered });
    await change((current) => reviewPhrase(current, id, remembered));
  }, []);
  const remove = useCallback((id: string) => change((current) => removePhrase(current, id)), []);

  return { phrases: list, isSaved, toggle, review, remove };
}
