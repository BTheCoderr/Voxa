import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@supabase/supabase-js';

const GUEST_PRACTICED_KEY = '@voxa/guest/v1/practiced';

/**
 * The app no longer starts guest accounts: Baheem chose sign-up first (2026-12-29). These checks
 * stay so a guest account made in an earlier test build still works.
 */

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
