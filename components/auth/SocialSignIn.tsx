import * as AppleAuthentication from 'expo-apple-authentication';
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { useDarkSurface } from '@/components/ui/surfaceTone';
import { VoxaText } from '@/components/ui/VoxaText';
import { palette, spacing } from '@/constants/theme';
import { trackEvent } from '@/lib/analytics/track';
import { NO_SOCIAL_PROVIDERS } from '@/lib/auth/providers';
import {
  loadSocialProviders,
  signInWithApple,
  signInWithGoogle,
  type SocialResult,
} from '@/lib/auth/socialSignIn';
import { t } from '@/lib/i18n/core';

type Props = {
  disabled: boolean;
  onBusy: (busy: boolean) => void;
  onDone: () => void;
  onError: (message: string | null) => void;
};

/** Apple and Google buttons, in each company's required style. Empty until one is switched on. */
export function SocialSignIn({ disabled, onBusy, onDone, onError }: Props) {
  const dark = useDarkSurface();
  const [providers, setProviders] = useState(NO_SOCIAL_PROVIDERS);

  useEffect(() => {
    let active = true;
    void loadSocialProviders().then((next) => {
      if (active) setProviders(next);
    });
    return () => {
      active = false;
    };
  }, []);

  const run = async (method: 'apple' | 'google', signIn: () => Promise<SocialResult>) => {
    if (disabled) return;
    onError(null);
    onBusy(true);
    trackEvent('sign_in_started', { method });
    try {
      const result = await signIn();
      if (result.status === 'ok') {
        trackEvent('sign_in_completed', { method });
        onDone();
      } else if (result.status === 'error') {
        onError(result.message);
      }
    } finally {
      onBusy(false);
    }
  };

  if (!providers.apple && !providers.google) return null;

  return (
    <View style={styles.block}>
      {providers.apple ? (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={
            dark
              ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
              : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
          }
          cornerRadius={25}
          style={styles.apple}
          onPress={() => void run('apple', signInWithApple)}
        />
      ) : null}
      {providers.google ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Continue with Google')}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={() => void run('google', signInWithGoogle)}
          style={({ pressed }) => [styles.google, pressed && styles.pressed]}>
          <Image source={require('@/assets/images/google-g.png')} style={styles.googleMark} />
          <Text style={styles.googleLabel}>{t('Continue with Google')}</Text>
        </Pressable>
      ) : null}
      <View style={styles.orRow}>
        <View style={styles.orLine} />
        <VoxaText variant="caption" style={styles.or}>{t('or use your email')}</VoxaText>
        <View style={styles.orLine} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: spacing.sm,
  },
  apple: {
    width: '100%',
    height: 50,
  },
  /** Google's own light button colors, which its branding rules fix. */
  google: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#747775',
    backgroundColor: '#FFFFFF',
  },
  googleMark: {
    width: 20,
    height: 20,
  },
  googleLabel: {
    color: '#1F1F1F',
    fontSize: 19,
    fontWeight: '500',
  },
  pressed: {
    opacity: 0.7,
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  orLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: palette.line,
  },
  or: {
    color: palette.textMuted,
  },
});
