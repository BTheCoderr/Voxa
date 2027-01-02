import { useCallback, useMemo } from 'react';

import { trackEvent } from '@/lib/analytics/track';
import {
  addPhrase,
  phraseId,
  readPhrases,
  removePhrase,
  reviewPhrase,
  type NewPhrase,
  type SavedPhrase,
} from '@/lib/phrases/phrasebook';
import { createOwnedStore } from '@/lib/storage/ownedStore';

export const phraseStore = createOwnedStore<SavedPhrase[]>('phrases', [], readPhrases);

async function toggle(phrase: NewPhrase): Promise<void> {
  const id = phraseId(phrase.path, phrase.text);
  const saving = !phraseStore.current().some((saved) => saved.id === id);
  trackEvent('phrase_saved_changed', { saved: saving, kind: phrase.kind, learning_path: phrase.path });
  await phraseStore.update((list) => (saving ? addPhrase(list, phrase) : removePhrase(list, id)));
}

/** Keeps several phrases at once. Ones that were already saved keep their review history. */
async function saveAll(phrases: NewPhrase[]): Promise<void> {
  trackEvent('phrases_saved_together', { count: phrases.length, learning_path: phrases[0]?.path ?? '' });
  await phraseStore.update((list) => phrases.reduceRight((all, phrase) => addPhrase(all, phrase), list));
}

async function review(id: string, remembered: boolean): Promise<void> {
  trackEvent('phrase_reviewed', { remembered });
  await phraseStore.update((list) => reviewPhrase(list, id, remembered));
}

const remove = (id: string) => phraseStore.update((list) => removePhrase(list, id));

/** Works without a connection. The phrases stay on this phone. */
export function usePhrasebook() {
  const phrases = phraseStore.use();
  const ids = useMemo(() => new Set(phrases.map(({ id }) => id)), [phrases]);
  const isSaved = useCallback((path: string, text: string) => ids.has(phraseId(path, text)), [ids]);
  return { phrases, isSaved, toggle, saveAll, review, remove };
}
