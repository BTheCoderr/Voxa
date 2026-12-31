import { readEventProgress, type EventProgress } from '@/lib/events/progress';
import { createOwnedStore } from '@/lib/storage/ownedStore';

export const eventProgressStore = createOwnedStore<EventProgress>('events', {}, readEventProgress);
