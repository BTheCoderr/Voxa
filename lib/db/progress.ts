import type { SupabaseClient } from '@supabase/supabase-js';

import { localDayKey, nextStreak } from '@/lib/progress/streak';

import type { Database, UserProgressRow } from './database.types';

export async function ensureUserProfileRows(client: SupabaseClient<Database>, userId: string): Promise<void> {
  const { error: pErr } = await client.from('profiles').upsert({ id: userId }, { onConflict: 'id', ignoreDuplicates: true });
  if (pErr) throw pErr;

  const { error: uErr } = await client
    .from('user_progress')
    .upsert({ user_id: userId }, { onConflict: 'user_id', ignoreDuplicates: true });
  if (uErr) throw uErr;
}

export async function updateXp(client: SupabaseClient<Database>, userId: string, delta: number): Promise<void> {
  if (delta <= 0) return;

  await ensureUserProfileRows(client, userId);

  const { error } = await client.rpc('increment_user_xp', { p_user_id: userId, p_delta: delta });
  if (error) throw error;
}

export async function recordStreakEvent(
  client: SupabaseClient<Database>,
  userId: string,
  opts?: { conversationId?: string | null },
): Promise<void> {
  await ensureUserProfileRows(client, userId);

  const today = localDayKey();

  const { data: prog, error: readErr } = await client.from('user_progress').select('*').eq('user_id', userId).single();

  if (readErr) throw readErr;

  const last = prog.last_activity_date;

  if (last === today) {
    const { error: upsertErr } = await client.from('streak_events').upsert(
      {
        user_id: userId,
        event_date: today,
        conversation_id: opts?.conversationId ?? null,
      },
      { onConflict: 'user_id,event_date', ignoreDuplicates: true },
    );
    if (upsertErr) throw upsertErr;
    return;
  }

  const { error: insErr } = await client.from('streak_events').upsert(
    {
      user_id: userId,
      event_date: today,
      conversation_id: opts?.conversationId ?? null,
    },
    { onConflict: 'user_id,event_date', ignoreDuplicates: true },
  );
  if (insErr) throw insErr;

  const { error: updErr } = await client
    .from('user_progress')
    .update({
      current_streak: nextStreak(prog.current_streak, last, today),
      last_activity_date: today,
    })
    .eq('user_id', userId);

  if (updErr) throw updErr;
}

export async function getUserProgress(
  client: SupabaseClient<Database>,
  userId: string,
): Promise<UserProgressRow | null> {
  await ensureUserProfileRows(client, userId);

  const { data, error } = await client.from('user_progress').select('*').eq('user_id', userId).maybeSingle();

  if (error) throw error;
  return data;
}
