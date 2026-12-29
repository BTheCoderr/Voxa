import type { User } from '@supabase/supabase-js';

/** Which social sign-ins Supabase has switched on, from its public `/auth/v1/settings`. */
export type SocialProviders = { apple: boolean; google: boolean };

export const NO_SOCIAL_PROVIDERS: SocialProviders = { apple: false, google: false };

/**
 * Buttons only show for a provider that is set up, so nobody taps one that can't work.
 * On iPhone, Apple's rules want Sign in with Apple wherever Google is offered, so Google waits for it.
 */
export function socialButtons(
  settings: unknown,
  device: { os: string; appleAvailable: boolean },
): SocialProviders {
  const external = (settings as { external?: Record<string, unknown> } | null)?.external;
  const apple = device.os === 'ios' && device.appleAvailable && external?.apple === true;
  const google = external?.google === true && (device.os !== 'ios' || apple);
  return { apple, google };
}

/** The person's Apple ID for this account, or null when the account has no Apple sign-in. */
export function appleUserId(user: Pick<User, 'identities'> | null | undefined): string | null {
  const identity = user?.identities?.find((i) => i.provider === 'apple');
  if (!identity) return null;
  const sub = identity.identity_data?.sub;
  return typeof sub === 'string' && sub ? sub : identity.id || null;
}
