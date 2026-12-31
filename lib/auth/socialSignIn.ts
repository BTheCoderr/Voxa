import * as AppleAuthentication from 'expo-apple-authentication';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import { completeSessionFromUrl } from '@/lib/auth/completeSessionFromUrl';
import { getAuthMagicLinkRedirectUrl } from '@/lib/auth/magicLinkRedirect';
import { NO_SOCIAL_PROVIDERS, socialButtons, type SocialProviders } from '@/lib/auth/providers';
import { env } from '@/lib/env';
import { supabase } from '@/lib/supabase/client';
import { t } from '../i18n/core.ts';

export type SocialResult = { status: 'ok' } | { status: 'cancelled' } | { status: 'error'; message: string };

const FAILED = t('Sign-in didn’t work. Try again, or use your email.');

function isCancelled(error: unknown): boolean {
  return (error as { code?: string } | null)?.code === 'ERR_REQUEST_CANCELED';
}

export async function loadSocialProviders(): Promise<SocialProviders> {
  if (!env.supabaseConfigured) return NO_SOCIAL_PROVIDERS;
  try {
    const [response, appleAvailable] = await Promise.all([
      fetch(`${env.supabaseUrl.replace(/\/$/, '')}/auth/v1/settings`, {
        headers: { apikey: env.supabaseAnonKey },
      }),
      Platform.OS === 'ios' ? AppleAuthentication.isAvailableAsync() : false,
    ]);
    if (!response.ok) return NO_SOCIAL_PROVIDERS;
    return socialButtons(await response.json(), { os: Platform.OS, appleAvailable });
  } catch {
    return NO_SOCIAL_PROVIDERS;
  }
}

export async function signInWithApple(): Promise<SocialResult> {
  try {
    // Voxa has no use for a name, so it only asks Apple for the email address.
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.EMAIL],
    });
    if (!credential.identityToken) return { status: 'error', message: FAILED };
    const { error } = await supabase.auth.signInWithIdToken({
      provider: 'apple',
      token: credential.identityToken,
    });
    return error ? { status: 'error', message: FAILED } : { status: 'ok' };
  } catch (error) {
    return isCancelled(error) ? { status: 'cancelled' } : { status: 'error', message: FAILED };
  }
}

export async function signInWithGoogle(): Promise<SocialResult> {
  try {
    const redirectTo = getAuthMagicLinkRedirectUrl();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
    });
    if (error || !data.url) return { status: 'error', message: FAILED };

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type !== 'success') return { status: 'cancelled' };

    const session = await completeSessionFromUrl(result.url);
    return session.ok ? { status: 'ok' } : { status: 'error', message: FAILED };
  } catch {
    return { status: 'error', message: FAILED };
  }
}

/**
 * A fresh one-time code that lets the server disconnect Voxa from this Apple account.
 * Null when Apple can't give one; deletion still goes ahead. Throws `AppleDeleteCancelled` when
 * the person closes Apple's sheet, because that reads as a change of mind.
 */
export async function getAppleRevocationCode(appleUser: string): Promise<string | null> {
  if (Platform.OS !== 'ios') return null;
  try {
    const credential = await AppleAuthentication.signInAsync();
    // A phone signed in to someone else's Apple account must not disconnect theirs.
    return credential.user === appleUser ? credential.authorizationCode : null;
  } catch (error) {
    if (isCancelled(error)) throw new AppleDeleteCancelled();
    return null;
  }
}

export class AppleDeleteCancelled extends Error {
  constructor() {
    super(t('Your account was not deleted.'));
    this.name = 'AppleDeleteCancelled';
  }
}
