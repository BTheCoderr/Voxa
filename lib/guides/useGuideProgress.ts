import { trackEvent } from '@/lib/analytics/track';
import { readGuideProgress, type GuideProgress } from '@/lib/guides/guides';
import { createOwnedStore } from '@/lib/storage/ownedStore';

const guideStore = createOwnedStore<GuideProgress>('guides', {}, readGuideProgress);

/** Finished guides, kept on this phone. Works without a connection. */
export const useGuideProgress = () => guideStore.use();

export async function finishGuide(id: string): Promise<void> {
  if (id in guideStore.current()) return;
  trackEvent('guide_finished', { guide_id: id });
  await guideStore.update((done) => (id in done ? done : { ...done, [id]: Date.now() }));
}
