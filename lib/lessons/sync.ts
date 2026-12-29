import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '@/lib/db/database.types';
import { ensureUserProfileRows } from '@/lib/db/progress';
import { mergeLessons } from '@/lib/lessons/merge';
import {
  getCompletedLessonIds,
  getLessonOwner,
  saveLessonsForOwner,
} from '@/lib/lessons/progress';

/**
 * Keeps finished lessons in the account as well as on the phone. Safe to call often. If the server
 * can't be reached, the phone's copy is left alone and the next call catches up.
 */
export async function syncLessons(client: SupabaseClient<Database>, userId: string): Promise<void> {
  const { data, error } = await client
    .from('lesson_completions')
    .select('lesson_id')
    .eq('user_id', userId);
  if (error) {
    console.warn('syncLessons', error.message);
    return;
  }

  const { all, toUpload } = mergeLessons({
    local: await getCompletedLessonIds(),
    remote: data.map((row) => row.lesson_id),
    owner: await getLessonOwner(),
    userId,
  });
  await saveLessonsForOwner(all, userId);
  if (toUpload.length === 0) return;

  await ensureUserProfileRows(client, userId);
  const { error: uploadError } = await client.from('lesson_completions').upsert(
    toUpload.map((lesson_id) => ({ user_id: userId, lesson_id })),
    { onConflict: 'user_id,lesson_id', ignoreDuplicates: true },
  );
  if (uploadError) console.warn('syncLessons upload', uploadError.message);
}
