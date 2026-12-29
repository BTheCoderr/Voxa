import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@supabase/supabase-js';

import { trackEvent } from '@/lib/analytics/track';
import { supabase } from '@/lib/supabase/client';

const GUEST_PRACTICED_KEY = '@voxa/guest/v1/practiced';

/** A guest has a temporary account, which becomes a real one when they add an email. */
export function isGuest(user: User | null): boolean {
  return user?.is_anonymous === true;
}

/** Guests get one practice, so the shared AI allowance goes to people with accounts. */
export async function hasGuestPracticed(): Promise<boolean> {
  return (await AsyncStorage.getItem(GUEST_PRACTICED_KEY)) === 'true';
}

export async function markGuestPracticed(): Promise<void> {
  await AsyncStorage.setItem(GUEST_PRACTICED_KEY, 'true');
}

/** False when guests can't be let in, for example while anonymous sign-ins are off in Supabase. */
export async function startAsGuest(): Promise<boolean> {
  const { error } = await supabase.auth.signInAnonymously();
  trackEvent('guest_started', { ok: !error, reason: error?.code ?? null });
  return !error;
}
