import AsyncStorage from '@react-native-async-storage/async-storage';

import { getAnalyticsPosthog } from '@/lib/analytics/clientRef';
import { keysToClearOnAccountDelete } from '@/lib/auth/localAccountData';
import { appleUserId } from '@/lib/auth/providers';
import { getAppleRevocationCode } from '@/lib/auth/socialSignIn';
import { env } from '@/lib/env';
import { forgetCoachingPreferences } from '@/lib/preferences/coaching';
import { supabase } from '@/lib/supabase/client';
import { t } from '../i18n/core.ts';

/**
 * Permanently deletes the signed-in Voxa account through the protected
 * `delete-account` Supabase Edge Function (supabase/functions/delete-account).
 * The server deletes user-owned rows and the auth user; this client then clears
 * the local session and on-device practice data.
 *
 * `appleStillLinked` is true when the person used Sign in with Apple and Voxa could not
 * disconnect itself, so they need to remove it in their Apple account settings.
 */
export async function deleteCurrentAccount(): Promise<{ appleStillLinked: boolean }> {
  if (!env.supabaseConfigured || !env.deleteAccountUrl) {
    throw new Error(t('Account deletion is not configured for this build.'));
  }

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) throw sessionError;
  if (!session?.access_token) {
    throw new Error(t('You need to be signed in to delete your account.'));
  }

  const appleUser = appleUserId(session.user);
  const appleAuthorizationCode = appleUser ? await getAppleRevocationCode(appleUser) : null;

  let response: Response;
  try {
    response = await fetch(env.deleteAccountUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        apikey: env.supabaseAnonKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        confirmation: 'DELETE',
        ...(appleAuthorizationCode ? { appleAuthorizationCode } : {}),
      }),
    });
  } catch {
    throw new Error(t('Could not reach Voxa. Check your connection and try again.'));
  }

  if (!response.ok) {
    let message = t('We could not delete your account. Please try again.');
    try {
      const payload = (await response.json()) as { error?: string; message?: string };
      message = payload.error ?? payload.message ?? message;
    } catch {
      // Keep the safe fallback message when the server returns no JSON body.
    }
    throw new Error(message);
  }

  const result = (await response.json().catch(() => null)) as { appleRevoked?: boolean } | null;

  // The account is gone server-side; local cleanup below is best-effort and must not
  // surface as a deletion failure. RevenueCat logout follows the session change in AuthContext.
  await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
  await clearLocalAccountData();
  return { appleStillLinked: appleUser !== null && result?.appleRevoked !== true };
}

async function clearLocalAccountData(): Promise<void> {
  try {
    const keys = keysToClearOnAccountDelete(await AsyncStorage.getAllKeys());
    if (keys.length > 0) await AsyncStorage.multiRemove(keys);
    forgetCoachingPreferences();
  } catch {
    // Ignore storage failures; the server-side deletion already succeeded.
  }
  try {
    getAnalyticsPosthog()?.reset();
  } catch {
    // Analytics are optional.
  }
}
