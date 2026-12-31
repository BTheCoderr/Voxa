import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PolishedEmptyState } from '@/components/marketing/PolishedEmptyState';
import { BetaDisclaimer } from '@/components/ui/BetaDisclaimer';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { palette, spacing, TRANSPARENT_HEADER_HEIGHT } from '@/constants/theme';
import { useAuth } from '@/lib/auth/AuthContext';
import type { ConversationHistoryItem } from '@/lib/db/conversations';
import { getConversationHistory } from '@/lib/db/conversations';
import { env } from '@/lib/env';
import { supabase } from '@/lib/supabase/client';
import { dateLocale, t } from '@/lib/i18n/core';

function formatSessionWhen(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString(dateLocale(), { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  } catch {
    return iso;
  }
}

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { user, initialized } = useAuth();
  const [items, setItems] = useState<ConversationHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSync = Boolean(env.supabaseConfigured && user?.id);

  const load = useCallback(async () => {
    if (!canSync || !user?.id) {
      setItems([]);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const rows = await getConversationHistory(supabase, user.id);
      setItems(rows);
    } catch (e) {
      setError(e instanceof Error ? e.message : t('Could not load history'));
    } finally {
      setLoading(false);
    }
  }, [canSync, user?.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    if (!canSync) return;
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  }, [canSync, load]);

  if (!initialized) {
    return (
      <GradientBackground>
        <View style={[styles.container, { paddingTop: insets.top + TRANSPARENT_HEADER_HEIGHT }]}>
          <ActivityIndicator />
        </View>
      </GradientBackground>
    );
  }

  if (!user || !canSync) {
    return (
      <GradientBackground>
        <View style={[styles.container, { paddingTop: insets.top + TRANSPARENT_HEADER_HEIGHT, paddingBottom: insets.bottom + spacing.lg }]}>
          <VoxaText variant="caption" style={styles.overline}>{t('Practice journal')}</VoxaText>
          <VoxaText variant="hero" style={styles.title}>{t('Your conversations.')}</VoxaText>
          {!user ? (
            <VoxaText variant="body">{t('Sign in to sync transcripts, summaries, and session history to your account. Your XP can still stay local until then.')}</VoxaText>
          ) : (
            <VoxaText variant="body">{t('Cloud history is unavailable in this build because Supabase is not configured.')}</VoxaText>
          )}

          {!user ? (
            <PolishedEmptyState
              title={t('Sign in to keep your journal')}
              body={t('Create an account when you want your practice history to stay consistent across installs and devices.')}
              footnote={t('You can sign in from the Profile tab.')}
              compact
            />
          ) : (
            <PolishedEmptyState
              title={t('Cloud history unavailable')}
              body={t('This install is missing the Supabase environment keys required for synced session history.')}
              footnote={t('Builders: set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.')}
              compact
            />
          )}

          <VoxaButton
            title={!user ? t('Go to profile') : t('Practice')}
            onPress={() => router.replace(!user ? '/(app)/(tabs)/profile' : '/(app)/(tabs)')}
          />
        </View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <View style={[styles.container, { paddingTop: insets.top + TRANSPARENT_HEADER_HEIGHT, paddingBottom: insets.bottom + spacing.lg }]}>
        <VoxaText variant="caption" style={styles.overline}>{t('Practice journal')}</VoxaText>
        <VoxaText variant="hero" style={styles.title}>{t('Your conversations.')}</VoxaText>
        <VoxaText variant="body">{t('Recent practice sessions, newest first.')}</VoxaText>

        {error ? (
          <GlassPanel style={styles.empty}>
            <VoxaText variant="body">{error}</VoxaText>
            <VoxaButton title={t('Retry')} onPress={() => void load()} containerStyle={styles.retry} />
          </GlassPanel>
        ) : null}

        {loading && !refreshing ? (
          <View style={styles.loader}>
            <ActivityIndicator />
          </View>
        ) : null}

        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} />}
          contentContainerStyle={items.length === 0 ? styles.listEmpty : styles.list}
          ListEmptyComponent={
            !loading ? (
              <PolishedEmptyState
                title={t('Your practice journal starts here')}
                body={t('After a completed session, summaries and session notes appear here so you can see what you practiced.')}
                footnote={t('Finish one scenario in the Library, then come back for your first entry.')}
                compact
              />
            ) : undefined
          }
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('Open coaching journal entry for {scenario_title}', { scenario_title: t(item.scenario_title) })}
              onPress={() =>
                router.push({
                  pathname: '/(app)/history/[conversationId]',
                  params: { conversationId: item.id },
                })
              }
              style={({ pressed }) => pressed && styles.cardPressed}>
              <GlassPanel style={styles.card}>
                <View style={styles.cardTop}>
                  <VoxaText variant="caption" style={styles.cardMeta}>
                    {formatSessionWhen(item.started_at)} · {item.status === 'completed' ? t('Completed') : t('Ended')}
                    {item.xp_awarded > 0 ? ` · ${t('+{xp} XP', { xp: item.xp_awarded })}` : ''}
                  </VoxaText>
                  <VoxaText variant="caption" style={styles.openLabel}>{t('Open')}</VoxaText>
                </View>
                <VoxaText variant="lead" style={styles.cardTitle}>
                  {t(item.scenario_title)}
                </VoxaText>
                {item.summary ? <VoxaText variant="muted">{item.summary}</VoxaText> : null}
                <View style={styles.cardFoot}>
                  <VoxaText variant="caption" style={styles.recapBadge}>
                    {item.coach_review ? t('Coach recap saved') : t('Session summary')}
                  </VoxaText>
                  <VoxaText variant="caption">{t('Review & practice again')}</VoxaText>
                </View>
              </GlassPanel>
            </Pressable>
          )}
        />

        <BetaDisclaimer compact />

        <VoxaButton title={t('Practice')} onPress={() => router.replace('/(app)/(tabs)')} />
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  title: {
    marginTop: spacing.xs,
  },
  overline: {
    color: palette.accent,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  empty: {
    marginTop: spacing.md,
  },
  list: {
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  listEmpty: {
    flexGrow: 1,
    paddingBottom: spacing.md,
  },
  card: {
    marginBottom: spacing.sm,
  },
  cardPressed: {
    opacity: 0.82,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  cardMeta: {
    marginBottom: spacing.xs,
  },
  cardTitle: {
    color: palette.textPrimary,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  openLabel: {
    color: palette.accent,
    fontWeight: '700',
  },
  cardFoot: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.line,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  recapBadge: {
    color: palette.accent,
    fontWeight: '700',
  },
  loader: {
    paddingVertical: spacing.lg,
  },
  retry: {
    marginTop: spacing.md,
  },
});
