import type { AuthError } from '@supabase/supabase-js';
import { t } from '../i18n/core.ts';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return t('Enter your email address.');
  if (!EMAIL_RE.test(trimmed)) return t('That email address doesn’t look valid.');
  return null;
}

/** Supabase minimum is typically 6 characters. */
export function validatePassword(password: string, forSignUp: boolean): string | null {
  if (!password) return t('Enter your password.');
  if (forSignUp && password.length < 6) return t('Use at least 6 characters for your password.');
  return null;
}

export function formatAuthError(error: AuthError, mode: 'sign_in' | 'sign_up'): string {
  const code = error.code ?? '';
  const msg = error.message.toLowerCase();

  if (code === 'invalid_credentials' || msg.includes('invalid login credentials')) {
    return t('Incorrect email or password. Try again or create an account.');
  }

  if (
    code === 'user_already_exists' ||
    code === 'email_exists' ||
    code === 'user_already_registered' ||
    msg.includes('user already registered')
  ) {
    return t('An account with this email already exists. Sign in instead.');
  }

  if (code === 'weak_password' || msg.includes('password') && msg.includes('weak')) {
    return t('Choose a stronger password (at least 6 characters).');
  }

  if (code === 'invalid_email' || msg.includes('invalid email')) {
    return t('That email address doesn’t look valid.');
  }

  if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) {
    return t('Confirm your email first — check your inbox for the confirmation link.');
  }

  if (code === 'signup_disabled') {
    return t('New accounts can’t be created right now. Please try again later.');
  }

  if (mode === 'sign_up' && msg.includes('already')) {
    return t('An account with this email already exists. Sign in instead.');
  }

  return error.message || (mode === 'sign_up' ? t('Could not create account.') : t('Could not sign in.'));
}
