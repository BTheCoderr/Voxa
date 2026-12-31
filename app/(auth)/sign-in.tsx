import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SocialSignIn } from '@/components/auth/SocialSignIn';
import { BetaDisclaimer } from '@/components/ui/BetaDisclaimer';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { TRANSPARENT_HEADER_HEIGHT, palette, radii, spacing } from '@/constants/theme';
import { formatAuthError, validateEmail, validatePassword } from '@/lib/auth/authErrors';
import {
  getAuthMagicLinkRedirectUrl,
  getPasswordRecoveryRedirectUrl,
} from '@/lib/auth/magicLinkRedirect';
import { useAuth } from '@/lib/auth/AuthContext';
import { isGuest } from '@/lib/auth/guest';
import { trackEvent } from '@/lib/analytics/track';
import { env } from '@/lib/env';
import { supabase } from '@/lib/supabase/client';

type AuthMode = 'sign_in' | 'sign_up';

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ mode?: string; next?: string }>();
  // Only our own event pages, because anyone can write a link that opens this screen.
  const home = /^\/event\/[a-z0-9-]+$/.test(params.next ?? '') ? (params.next as `/event/${string}`) : '/';
  const { user } = useAuth();
  const [mode, setMode] = useState<AuthMode>(params.mode === 'sign_up' ? 'sign_up' : 'sign_in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [showAltSignIn, setShowAltSignIn] = useState(false);

  const isSignIn = mode === 'sign_in';
  const handleSocialDone = useCallback(() => router.replace(home), [home]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setFieldError(null);
    setPassword('');
  };

  const handlePasswordAuth = async () => {
    if (!env.supabaseConfigured) {
      Alert.alert('Supabase not configured', 'Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.');
      return;
    }

    const emailErr = validateEmail(email);
    if (emailErr) {
      setFieldError(emailErr);
      return;
    }

    const passwordErr = validatePassword(password, !isSignIn);
    if (passwordErr) {
      setFieldError(passwordErr);
      return;
    }

    setFieldError(null);
    setBusy(true);
    const trimmedEmail = email.trim();

    try {
      if (isSignIn) {
        trackEvent('sign_in_started', { method: 'password' });
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setFieldError(formatAuthError(error, 'sign_in'));
          return;
        }
        trackEvent('sign_in_completed', { method: 'password' });
        router.replace(home);
        return;
      }

      const guest = isGuest(user);
      trackEvent('sign_up_started', { method: 'password', guest });
      if (guest) {
        // Adds a login to the temporary account, so the first practice is kept.
        const { data: updated, error: updateError } = await supabase.auth.updateUser(
          { email: trimmedEmail, password },
          { emailRedirectTo: getAuthMagicLinkRedirectUrl() },
        );
        if (updateError) {
          setFieldError(formatAuthError(updateError, 'sign_up'));
          return;
        }
        const confirmed = !isGuest(updated.user);
        trackEvent('sign_up_completed', { method: 'password', confirmed, guest });
        if (confirmed) {
          await supabase.auth.refreshSession();
          router.replace(home);
        } else {
          Alert.alert('Check your email', 'Open the confirmation link on this phone to finish your account.');
        }
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
      });
      if (error) {
        setFieldError(formatAuthError(error, 'sign_up'));
        return;
      }

      if (data.session) {
        trackEvent('sign_up_completed', { method: 'password', confirmed: true });
        router.replace(home);
        return;
      }

      trackEvent('sign_up_completed', { method: 'password', confirmed: false });
      Alert.alert(
        'Check your email',
        'We sent a confirmation link. After confirming, sign in with your password here.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!env.supabaseConfigured) {
      Alert.alert('Supabase not configured', 'Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.');
      return;
    }

    const emailErr = validateEmail(email);
    if (emailErr) {
      setFieldError(emailErr);
      return;
    }

    setFieldError(null);
    setBusy(true);
    trackEvent('password_recovery_requested');

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: getPasswordRecoveryRedirectUrl(),
      });

      if (error) {
        setFieldError('Could not send the reset email right now. Try again.');
        return;
      }

      Alert.alert(
        'Check your email',
        'If an account exists for that address, Voxa sent a password reset link.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleMagicLink = async () => {
    if (!env.supabaseConfigured) {
      Alert.alert('Supabase not configured', 'Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.');
      return;
    }

    const emailErr = validateEmail(email);
    if (emailErr) {
      setFieldError(emailErr);
      return;
    }

    setFieldError(null);
    setBusy(true);
    trackEvent('sign_in_started', { method: 'magic_link' });

    const redirectTo = getAuthMagicLinkRedirectUrl();
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.log('[auth] signInWithOtp emailRedirectTo →', redirectTo);
    }

    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: redirectTo },
    });
    setBusy(false);

    if (error) {
      setFieldError(error.message);
      return;
    }

    trackEvent('sign_in_completed', { method: 'magic_link' });
    Alert.alert('Check your email', 'We sent a sign-in link. Open it on this device to finish signing in.');
  };

  const primaryLabel = busy
    ? isSignIn
      ? 'Signing in…'
      : 'Creating account…'
    : isSignIn
      ? 'Sign in'
      : 'Create account';

  return (
    <GradientBackground>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.select({ ios: 'padding', android: undefined })}
        keyboardVerticalOffset={insets.top + 8}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.wrap,
            { paddingTop: insets.top + TRANSPARENT_HEADER_HEIGHT, paddingBottom: insets.bottom + spacing.lg },
          ]}>
          <VoxaText variant="title">{isSignIn ? 'Sign in' : 'Create account'}</VoxaText>
          <VoxaText variant="body">
            {isSignIn
              ? 'Welcome back. Your practice and progress are saved to your account.'
              : 'Your account saves your progress and comes with one free practice.'}
          </VoxaText>

          {!env.supabaseConfigured ? (
            <VoxaText variant="body" style={styles.warn}>
              Supabase is not configured in this build. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.
            </VoxaText>
          ) : null}

          <SocialSignIn disabled={busy} onBusy={setBusy} onDone={handleSocialDone} onError={setFieldError} />

          <View style={styles.modeRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: isSignIn }}
              onPress={() => switchMode('sign_in')}
              style={[styles.modeChip, isSignIn && styles.modeChipActive]}>
              <VoxaText variant="caption" style={[styles.modeLabel, isSignIn && styles.modeLabelActive]}>
                Sign in
              </VoxaText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: !isSignIn }}
              onPress={() => switchMode('sign_up')}
              style={[styles.modeChip, !isSignIn && styles.modeChipActive]}>
              <VoxaText variant="caption" style={[styles.modeLabel, !isSignIn && styles.modeLabelActive]}>
                Create account
              </VoxaText>
            </Pressable>
          </View>

          <TextInput
            value={email}
            onChangeText={(v) => {
              setEmail(v);
              if (fieldError) setFieldError(null);
            }}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            placeholderTextColor={palette.textMuted}
            placeholder="you@domain.com"
            style={styles.input}
          />

          <TextInput
            value={password}
            onChangeText={(v) => {
              setPassword(v);
              if (fieldError) setFieldError(null);
            }}
            autoCapitalize="none"
            autoComplete={isSignIn ? 'password' : 'password-new'}
            secureTextEntry
            placeholderTextColor={palette.textMuted}
            placeholder={isSignIn ? 'Password' : 'Password (6+ characters)'}
            style={styles.input}
            onSubmitEditing={() => void handlePasswordAuth()}
          />

          {isSignIn ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => void handleForgotPassword()}
              disabled={busy || !email.trim() || !env.supabaseConfigured}
              style={styles.forgotPassword}>
              <VoxaText variant="caption" style={styles.forgotPasswordLabel}>
                Forgot password?
              </VoxaText>
            </Pressable>
          ) : null}

          {fieldError ? (
            <VoxaText variant="body" style={styles.error}>
              {fieldError}
            </VoxaText>
          ) : null}

          <VoxaButton
            title={primaryLabel}
            loading={busy}
            disabled={ !email.trim() || !password || !env.supabaseConfigured}
            onPress={() => void handlePasswordAuth()}
          />

          <Pressable
            accessibilityRole="button"
            onPress={() => setShowAltSignIn((v) => !v)}
            style={styles.altToggle}>
            <VoxaText variant="caption" style={styles.altToggleLabel}>
              {showAltSignIn ? 'Hide other sign-in options' : 'Other sign-in options'}
            </VoxaText>
          </Pressable>

          {showAltSignIn ? (
            <VoxaButton
              variant="ghost"
              title={busy ? 'Sending…' : 'Email me a magic link (optional)'}
              disabled={busy || !email.trim() || !env.supabaseConfigured}
              onPress={() => void handleMagicLink()}
            />
          ) : null}

          <BetaDisclaimer compact />

          <VoxaButton variant="ghost" title="Back" onPress={() => router.back()} containerStyle={styles.back} />
        </ScrollView>
      </KeyboardAvoidingView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  wrap: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  warn: {
    color: palette.accent,
  },
  modeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  modeChip: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    minHeight: 48,
    justifyContent: 'center',
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: palette.controlLine,
    backgroundColor: palette.fill,
    alignItems: 'center',
  },
  modeChipActive: {
    borderColor: palette.selectedAccent,
    backgroundColor: palette.selected,
  },
  modeLabel: {
    color: palette.textMuted,
  },
  modeLabelActive: {
    color: palette.onSelected,
  },
  input: {
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: palette.controlLine,
    backgroundColor: palette.fill,
    color: palette.textPrimary,
    fontSize: 16,
  },
  error: {
    color: palette.danger,
    fontSize: 14,
    lineHeight: 20,
  },
  back: {
    marginTop: spacing.md,
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    paddingVertical: spacing.xs,
    paddingHorizontal: 2,
  },
  forgotPasswordLabel: {
    color: palette.accent,
    fontWeight: '700',
  },
  altToggle: {
    alignSelf: 'center',
    paddingVertical: spacing.xs,
  },
  altToggleLabel: {
    color: palette.textMuted,
    textDecorationLine: 'underline',
  },
});
