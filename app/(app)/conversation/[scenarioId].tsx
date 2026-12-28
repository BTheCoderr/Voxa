import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CorrectionChips } from '@/components/conversation/CorrectionChips';
import { LiveTranscriptList } from '@/components/conversation/LiveTranscriptList';
import { VoiceOrb } from '@/components/conversation/VoiceOrb';
import { Waveform } from '@/components/practice/Waveform';
import { CoachRecap } from '@/components/practice/CoachRecap';
import { PracticeFocusCard } from '@/components/practice/PracticeFocusCard';
import { BetaDisclaimer } from '@/components/ui/BetaDisclaimer';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import type { Scenario, ScenarioId } from '@/constants/scenarios';
import { getScenario } from '@/constants/scenarios';
import { palette, spacing } from '@/constants/theme';
import { fetchSessionCoachReview } from '@/lib/ai/chatCoach';
import type { ChatCoachCorrection, SessionCoachReview } from '@/lib/ai/providers/types';
import { fallbackSessionReview, sessionSummaryFromReview } from '@/lib/ai/sessionReview';
import { trackEvent } from '@/lib/analytics/track';
import {
  trackFirstConversationActivation,
  trackPracticeCompletedRetention,
} from '@/lib/retention/analytics';
import { markPracticeCompletedLocal, markPracticeStarted } from '@/lib/retention/practiceSession';
import { useAuth } from '@/lib/auth/AuthContext';
import {
  addConversationMessage,
  addCorrection,
  completeConversation,
  createConversation,
} from '@/lib/db/conversations';
import { env } from '@/lib/env';
import { DEFAULT_LAUNCH_LANGUAGE, parseApiLearningPath } from '@/lib/learningPath/display';
import { getPreferredLanguage, getPreferredLevel } from '@/lib/preferences/storage';
import { savePersonalizedMission } from '@/lib/practice/coachPlan';
import { practiceLevelLabel } from '@/lib/progress/adaptiveDifficulty';
import { useProgress } from '@/lib/progress/useProgress';
import { fromApiLearningPath, toApiLearningPath, type ApiLearningPath } from '@/lib/realtime/learningPath';
import type { UseVoxaVoiceSessionParams } from '@/lib/realtime/useVoxaVoiceSession';
import { useVoxaVoiceSession } from '@/lib/realtime/useVoxaVoiceSession';
import type { TranscriptPersistPayload, VoiceSessionPhase } from '@/lib/realtime/voiceSessionTypes';
import { supabase } from '@/lib/supabase/client';
import { immersiveSurface, useThemeSurface } from '@/lib/ui/surfaces';

const XP_FOR_SESSION = 28;
const TRANSCRIPT_DEBOUNCE_MS = 380;

function formatDuration(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  if (m <= 0) return `${s}s`;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

function phaseHint(phase: VoiceSessionPhase): string {
  switch (phase) {
    case 'idle':
      return 'Tap Start when you are ready. Find a quiet spot — you’ve got this.';
    case 'requesting_permission':
      return 'We need microphone access for realtime speaking.';
    case 'minting_session':
      return 'Securing a private voice session…';
    case 'connecting':
      return 'Connecting to your practice partner…';
    case 'connected':
      return 'Speak naturally. Small mistakes are part of practice.';
    case 'listening':
      return 'Listening…';
    case 'ai_speaking':
      return 'Voxa is speaking.';
    case 'error':
      return 'Something went wrong. You can try again in a moment.';
    case 'ended':
      return 'Session complete.';
    default:
      return '';
  }
}

type ConversationSessionActiveProps = {
  scenario: Scenario;
  userId: string;
  accessToken: string;
  learningPath: ApiLearningPath;
  userLevel: import('@/lib/realtime/types').UserLevel;
  coachingFocus?: string;
  coachingMission?: string;
};

function ConversationSessionActive({
  scenario,
  userId,
  accessToken,
  learningPath,
  userLevel,
  coachingFocus,
  coachingMission,
}: ConversationSessionActiveProps) {
  const insets = useSafeAreaInsets();
  const surface = useThemeSurface();
  const { addXpFromSession } = useProgress();
  const sessionGoal = coachingMission?.trim() || coachingFocus?.trim() || undefined;

  const conversationIdRef = useRef<string | null>(null);
  const messageTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const [sessionStats, setSessionStats] = useState<{
    durationSeconds: number;
    xpEarned: number;
    correctionCount: number;
  } | null>(null);
  const [sessionReview, setSessionReview] = useState<SessionCoachReview | null>(null);
  const [sessionReviewCorrection, setSessionReviewCorrection] = useState<ChatCoachCorrection | null>(null);

  useEffect(() => {
    return () => {
      for (const t of messageTimersRef.current.values()) clearTimeout(t);
      messageTimersRef.current.clear();
    };
  }, []);

  const flushPersistMessage = useCallback(
    async (payload: TranscriptPersistPayload) => {
      const cid = conversationIdRef.current;
      if (!cid || !env.supabaseConfigured) return;
      try {
        await addConversationMessage(supabase, {
          conversationId: cid,
          userId,
          role: payload.role,
          body: payload.text,
          clientMessageId: payload.clientMessageId,
          isFinal: !payload.partial,
        });
      } catch (e) {
        console.warn('addConversationMessage', e);
      }
    },
    [userId],
  );

  const onTranscriptPersist = useCallback(
    (payload: TranscriptPersistPayload) => {
      if (!env.supabaseConfigured || !conversationIdRef.current) return;

      if (!payload.partial) {
        const t = messageTimersRef.current.get(payload.clientMessageId);
        if (t) clearTimeout(t);
        messageTimersRef.current.delete(payload.clientMessageId);
        void flushPersistMessage(payload);
        return;
      }

      const prev = messageTimersRef.current.get(payload.clientMessageId);
      if (prev) clearTimeout(prev);

      const timer = setTimeout(() => {
        messageTimersRef.current.delete(payload.clientMessageId);
        void flushPersistMessage(payload);
      }, TRANSCRIPT_DEBOUNCE_MS);

      messageTimersRef.current.set(payload.clientMessageId, timer);
    },
    [flushPersistMessage],
  );

  const onCorrectionPersist = useCallback(
    (snippet: string) => {
      trackEvent('correction_received', { scenario_id: scenario.id, length: snippet.length });
      const cid = conversationIdRef.current;
      if (!cid || !env.supabaseConfigured) return;
      void addCorrection(supabase, {
        conversationId: cid,
        userId,
        body: snippet,
        original: snippet,
        improved: '',
      }).catch((e) => console.warn('addCorrection', e));
    },
    [userId, scenario.id],
  );

  const voiceParams = useMemo((): UseVoxaVoiceSessionParams => {
    return {
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      learningPath,
      userLevel,
      authToken: accessToken,
      coachingGoal: sessionGoal,
      onTranscriptPersist,
      onCorrectionPersist,
    };
  }, [scenario, accessToken, learningPath, onTranscriptPersist, onCorrectionPersist, sessionGoal, userLevel]);

  const { phase, errorMessage, messages, corrections, muted, startSession, endSession, toggleMute } =
    useVoxaVoiceSession(voiceParams);

  const [closing, setClosing] = useState(false);

  const startWithPersistence = useCallback(async () => {
    setSessionStats(null);
    setSessionReview(null);
    setSessionReviewCorrection(null);
    conversationIdRef.current = null;
    if (env.supabaseConfigured) {
      try {
        const row = await createConversation(supabase, {
          userId,
          scenarioId: scenario.id,
          scenarioTitle: scenario.title,
          learningPath,
          userLevel,
        });
        conversationIdRef.current = row.id;
        void markPracticeStarted({
          scenarioId: scenario.id,
          scenarioTitle: scenario.title,
          conversationId: row.id,
          mode: 'voice',
          learningPath: fromApiLearningPath(learningPath),
        });
      } catch (e) {
        console.warn('createConversation', e);
        Alert.alert('Could not start', 'We could not create your session record. Check your connection and try again.');
        return;
      }
    }
    await startSession();
  }, [learningPath, scenario, startSession, userId, userLevel]);

  const onEnd = useCallback(async () => {
    setClosing(true);
    const hadTranscript = messages.length > 0;
    const correctionCount = corrections.length;
    const cid = conversationIdRef.current;

    for (const t of messageTimersRef.current.values()) clearTimeout(t);
    messageTimersRef.current.clear();

    try {
      const summaryResult = await endSession();
      const xpEarned = hadTranscript ? XP_FOR_SESSION : 0;
      let review = fallbackSessionReview(scenario);
      let reviewCorrections: ChatCoachCorrection[] = [];
      let reviewProviderUsed: string | null = null;
      let reviewUsedFallback: boolean | null = null;

      if (hadTranscript) {
        try {
          const aiReview = await fetchSessionCoachReview(
            {
              scenarioId: scenario.id,
              learningPath,
              userLevel,
              sessionGoal,
              messages: messages
                .filter((message) => message.text.trim())
                .map((message) => ({
                  role: message.role,
                  content: message.text,
                })),
            },
            accessToken,
          );
          review = aiReview.review;
          reviewCorrections = aiReview.corrections;
          reviewProviderUsed = aiReview.providerUsed ?? null;
          reviewUsedFallback = aiReview.usedFallback ?? null;
        } catch (e) {
          console.warn('fetchSessionCoachReview', e);
        }
      }

      const summary = sessionSummaryFromReview(review);
      setSessionReview(review);
      setSessionReviewCorrection(reviewCorrections[0] ?? null);
      setSessionStats({
        durationSeconds: summaryResult.durationSeconds,
        xpEarned,
        correctionCount,
      });

      try {
        await savePersonalizedMission(review);
      } catch (e) {
        console.warn('savePersonalizedMission', e);
      }

      if (env.supabaseConfigured && cid) {
        try {
          await completeConversation(supabase, {
            conversationId: cid,
            userId,
            summary,
            xpAwarded: xpEarned,
            status: 'completed',
            aiProviderUsed: reviewProviderUsed,
            aiUsedFallback: reviewUsedFallback,
            coachReview: review,
          });
        } catch (e) {
          console.warn('completeConversation', e);
        }
      }
      if (hadTranscript) {
        await addXpFromSession(XP_FOR_SESSION, { conversationId: cid ?? undefined, source: 'voice_session' });
      }

      trackEvent('practice_completed', { mode: 'voice', scenario_id: scenario.id });
      void markPracticeCompletedLocal();
      void trackFirstConversationActivation({ scenarioId: scenario.id, mode: 'voice' });
      trackPracticeCompletedRetention({ scenarioId: scenario.id, mode: 'voice', source: 'voice_session' });
      trackEvent('voice_session_completed', {
        scenario_id: scenario.id,
        duration_seconds: summaryResult.durationSeconds,
        correction_count: correctionCount,
        had_transcript: hadTranscript,
        xp_earned: xpEarned,
        coach_review: Boolean(review),
      });
    } finally {
      setClosing(false);
    }
  }, [accessToken, addXpFromSession, corrections.length, endSession, learningPath, messages, scenario, sessionGoal, userId, userLevel]);

  const showPostSummary = phase === 'ended' && sessionReview && sessionStats;
  const busyStarting =
    phase === 'requesting_permission' || phase === 'minting_session' || phase === 'connecting' || closing;
  const live = phase === 'connected' || phase === 'listening' || phase === 'ai_speaking';

  return (
    <GradientBackground appearance="immersive">
      <View style={[styles.container, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.lg }]}>
        <View style={styles.topBar}>
          <Pressable
            onPress={() => {
              if (live) {
                Alert.alert('End session?', 'This will stop the voice conversation.', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'End', style: 'destructive', onPress: () => void onEnd() },
                ]);
              } else {
                router.back();
              }
            }}
            hitSlop={12}>
            <VoxaText variant="caption" style={styles.close}>
              {live ? 'End' : 'Close'}
            </VoxaText>
          </Pressable>
        </View>

        <View style={styles.header}>
          <VoxaText variant="caption" style={styles.overline}>
            Live voice practice
          </VoxaText>
          <VoxaText variant="title">{scenario.title}</VoxaText>
          <VoxaText variant="muted">{scenario.subtitle}</VoxaText>
            <VoxaText variant="caption" style={[styles.levelHint, { color: surface.accent }]}>
            {practiceLevelLabel(userLevel)} · adaptive coaching
          </VoxaText>
          <BetaDisclaimer compact />
        </View>

        <PracticeFocusCard focus={coachingFocus} mission={coachingMission} />

        <Waveform active={live} height={96} />
        <View style={styles.orb}>
          <VoiceOrb phase={phase} />
        </View>

        {showPostSummary && sessionReview && sessionStats ? (
          <CoachRecap
            review={sessionReview}
            correction={sessionReviewCorrection}
            durationLabel={formatDuration(sessionStats.durationSeconds)}
            xpEarned={sessionStats.xpEarned}
            onPracticeNext={() => {
              const next = getScenario(sessionReview.suggestedScenarioId as ScenarioId) ?? scenario;
              router.replace({
                pathname: '/(app)/conversation/[scenarioId]',
                params: { scenarioId: next.id, path: learningPath },
              });
            }}
            onHistory={() => router.push('/(app)/history')}
            onDone={() => router.back()}
          />
        ) : (
          <>
            <GlassPanel style={styles.panel}>
              {busyStarting ? (
                <View style={styles.rowCenter}>
                  <ActivityIndicator color={surface.spinner} />
                  <VoxaText variant="body" style={styles.statusPad}>
                    {phaseHint(phase)}
                  </VoxaText>
                </View>
              ) : (
                <VoxaText variant="body">{errorMessage ?? phaseHint(phase)}</VoxaText>
              )}
            </GlassPanel>

            <CorrectionChips items={corrections} />

            <LiveTranscriptList messages={messages} />

            <View style={styles.actions}>
              {!live && phase !== 'error' ? (
                <VoxaButton title="Start session" disabled={busyStarting} onPress={startWithPersistence} />
              ) : null}

              {live ? (
                <View style={styles.row}>
                  <Pressable
                    onPress={toggleMute}
                    style={({ pressed }) => [
                      styles.iconBtn,
                      {
                        backgroundColor: surface.chipActiveBg,
                        borderColor: surface.inputBorder,
                      },
                      pressed && styles.iconPressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={muted ? 'Unmute microphone' : 'Mute microphone'}>
                    <Ionicons name={muted ? 'mic-off' : 'mic'} size={22} color={surface.accent} />
                  </Pressable>
                  <VoxaButton
                    title="End session"
                    variant="ghost"
                    onPress={onEnd}
                    disabled={closing}
                    containerStyle={styles.flex}
                  />
                </View>
              ) : null}

              {phase === 'error' ? (
                <>
                  <VoxaButton title="Try again" onPress={startWithPersistence} containerStyle={styles.gap} />
                  <VoxaButton title="Leave" variant="subtle" onPress={() => router.back()} />
                </>
              ) : null}
            </View>
          </>
        )}
      </View>
    </GradientBackground>
  );
}

export default function ConversationScreen() {
  const params = useLocalSearchParams<{
    scenarioId: string;
    path?: string;
    focus?: string;
    mission?: string;
  }>();
  const scenario = useMemo(() => getScenario(params.scenarioId as ScenarioId), [params.scenarioId]);
  const { session, user } = useAuth();
  const [learningPath, setLearningPath] = useState<ApiLearningPath | null>(null);
  const [userLevel, setUserLevel] = useState<import('@/lib/realtime/types').UserLevel | null>(null);

  useEffect(() => {
    void (async () => {
      const fromRoute = parseApiLearningPath(params.path);
      const lang = await getPreferredLanguage();
      const resolvedPath = fromRoute ?? toApiLearningPath(lang ?? DEFAULT_LAUNCH_LANGUAGE);
      setLearningPath(resolvedPath);
      setUserLevel(await getPreferredLevel(fromApiLearningPath(resolvedPath)));
    })();
  }, [params.path]);

  if (!scenario) {
    return (
      <GradientBackground appearance="immersive">
        <View style={[styles.center, { padding: spacing.xl }]}>
          <VoxaText variant="title">Scenario not found</VoxaText>
          <VoxaText variant="body" style={styles.centerText}>
            The link may be out of date. Head back and pick a scenario from the list.
          </VoxaText>
          <BetaDisclaimer compact />
          <VoxaButton title="Go back" onPress={() => router.back()} containerStyle={{ marginTop: spacing.lg }} />
        </View>
      </GradientBackground>
    );
  }

  if (!user || !session?.access_token) {
    return (
      <GradientBackground appearance="immersive">
        <View style={[styles.center, { padding: spacing.xl }]}>
          <VoxaText variant="title">Sign in to practice</VoxaText>
          <VoxaText variant="body" style={styles.centerText}>
            Voice sessions use a secure server — sign in on the Profile tab first.
          </VoxaText>
          <BetaDisclaimer compact />
          <VoxaButton title="Go to profile" onPress={() => router.replace('/(app)/(tabs)/profile')} />
        </View>
      </GradientBackground>
    );
  }

  if (!learningPath || !userLevel) {
    return (
      <GradientBackground appearance="immersive">
        <View style={[styles.center, { padding: spacing.xl }]}>
          <ActivityIndicator color={immersiveSurface.spinner} />
        </View>
      </GradientBackground>
    );
  }

  return (
    <ConversationSessionActive
      scenario={scenario}
      userId={user.id}
      accessToken={session.access_token}
      learningPath={learningPath}
      userLevel={userLevel}
      coachingFocus={typeof params.focus === 'string' ? params.focus : undefined}
      coachingMission={typeof params.mission === 'string' ? params.mission : undefined}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  close: {
    color: '#FFAB72',
    fontWeight: '600',
  },
  header: {
    gap: spacing.xs,
  },
  overline: {
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  levelHint: {
    fontWeight: '700',
  },
  orb: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  panel: {
    marginTop: spacing.xs,
  },
  actions: {
    marginTop: 'auto',
    gap: spacing.sm,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  centerText: {
    textAlign: 'center',
    marginVertical: spacing.md,
    maxWidth: 320,
    width: '100%',
  },
  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  statusPad: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  flex: {
    flex: 1,
  },
  iconBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  iconPressed: {
    opacity: 0.85,
  },
  gap: {
    marginBottom: spacing.xs,
  },
  primaryBtn: {
    marginTop: spacing.md,
  },
  recapLabel: {
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    opacity: 0.8,
    marginBottom: spacing.xs,
  },
  recapStats: {
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  historyBtn: {
    marginTop: spacing.md,
  },
});
