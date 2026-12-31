import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CorrectionChips } from '@/components/conversation/CorrectionChips';
import { LiveTranscriptList } from '@/components/conversation/LiveTranscriptList';
import { MicControl } from '@/components/conversation/MicControl';
import { VoiceSessionWave } from '@/components/conversation/VoiceSessionWave';
import { CoachRecap } from '@/components/practice/CoachRecap';
import { PracticeFocusCard } from '@/components/practice/PracticeFocusCard';
import { useAiConsent } from '@/components/practice/useAiConsent';
import { scenarioIcon } from '@/components/scenario/scenarioIcons';
import { BackButton } from '@/components/ui/BackButton';
import { BetaDisclaimer } from '@/components/ui/BetaDisclaimer';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import type { Scenario, ScenarioId } from '@/constants/scenarios';
import { getScenario } from '@/constants/scenarios';
import { palette, plumPalette, spacing } from '@/constants/theme';
import { fetchSessionCoachReview } from '@/lib/ai/chatCoach';
import type { ChatCoachCorrection, SessionCoachReview } from '@/lib/ai/providers/types';
import { fallbackSessionReview, sessionSummaryFromReview } from '@/lib/ai/sessionReview';
import { trackEvent } from '@/lib/analytics/track';
import { useAuth } from '@/lib/auth/AuthContext';
import {
  addConversationMessage,
  addCorrection,
  completeConversation,
  createConversation,
} from '@/lib/db/conversations';
import { env } from '@/lib/env';
import { DEFAULT_LAUNCH_LANGUAGE, learningPathLabel, parseApiLearningPath } from '@/lib/learningPath/display';
import { getPreferredLanguage, getPreferredLevel } from '@/lib/preferences/storage';
import { savePersonalizedMission } from '@/lib/practice/coachPlan';
import { practiceLevelLabel } from '@/lib/progress/adaptiveDifficulty';
import { useProgress } from '@/lib/progress/useProgress';
import { fromApiLearningPath, toApiLearningPath, type ApiLearningPath } from '@/lib/realtime/learningPath';
import type { UseVoxaVoiceSessionParams } from '@/lib/realtime/useVoxaVoiceSession';
import { useVoxaVoiceSession } from '@/lib/realtime/useVoxaVoiceSession';
import type { TranscriptPersistPayload, VoiceSessionPhase } from '@/lib/realtime/voiceSessionTypes';
import { usePhrasePlayback } from '@/lib/tts/usePhrasePlayback';
import { supabase } from '@/lib/supabase/client';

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
      return 'Find a quiet spot and start when you’re ready.';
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
    const timers = messageTimersRef.current;
    return () => {
      for (const t of timers.values()) clearTimeout(t);
      timers.clear();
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

  const { requestAiConsent, consentScreen } = useAiConsent();

  const startWithPersistence = useCallback(async () => {
    if (!(await requestAiConsent())) return;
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
      } catch (e) {
        console.warn('createConversation', e);
        Alert.alert('Could not start', 'We could not create your session record. Check your connection and try again.');
        return;
      }
    }
    await startSession();
  }, [learningPath, requestAiConsent, scenario, startSession, userId, userLevel]);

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
        await savePersonalizedMission(review, learningPath);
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

  const playback = usePhrasePlayback({ accessToken, learningPath, scenarioId: scenario.id, requestAiConsent });
  const showPostSummary = phase === 'ended' && sessionReview && sessionStats;
  const busyStarting =
    phase === 'requesting_permission' || phase === 'minting_session' || phase === 'connecting' || closing;
  const live = phase === 'connected' || phase === 'listening' || phase === 'ai_speaking';

  return (
    <GradientBackground tone={showPostSummary ? 'ivory' : 'plum'}>
      {consentScreen}
      <View style={[styles.container, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.lg }]}>
        <View style={styles.topBar}>
          <BackButton
            icon="close"
            label={live ? 'End session' : 'Close'}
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
          />
        </View>

        {showPostSummary ? null : (
          <View style={styles.header}>
            <VoxaText variant="caption" style={styles.levelHint}>
              Live voice practice · {practiceLevelLabel(userLevel)}
            </VoxaText>
            <View style={styles.scenario}>
              <Ionicons name={scenarioIcon(scenario.id)} size={28} color={plumPalette.textPrimary} />
              <VoxaText variant="title" accessibilityRole="header" style={styles.flex}>
                {scenario.title}
              </VoxaText>
            </View>
            <BetaDisclaimer compact />
          </View>
        )}

        {showPostSummary ? null : (
          <>
            <PracticeFocusCard focus={coachingFocus} mission={coachingMission} />
            <View style={styles.wave}>
              <VoiceSessionWave phase={phase} />
            </View>
          </>
        )}

        {showPostSummary && sessionReview && sessionStats ? (
          <ScrollView showsVerticalScrollIndicator={false}>
            <CoachRecap
              review={sessionReview}
              correction={sessionReviewCorrection}
              playback={playback}
              languageLabel={learningPathLabel(learningPath)}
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
          </ScrollView>
        ) : (
          <>
            <VoxaText variant="lead" style={styles.hint} accessibilityLiveRegion="polite">
              {errorMessage ?? phaseHint(phase)}
            </VoxaText>

            <CorrectionChips items={corrections} />

            {messages.length > 0 ? <LiveTranscriptList messages={messages} /> : null}

            <View style={styles.actions}>
              {phase === 'error' ? null : live ? (
                <>
                  <MicControl
                    label={muted ? 'Tap to unmute' : 'Tap to mute'}
                    muted={muted}
                    onPress={toggleMute}
                  />
                  <VoxaButton title="End session" variant="ghost" onPress={onEnd} loading={closing} />
                </>
              ) : (
                <MicControl
                  label={busyStarting ? 'Getting ready' : 'Tap to speak'}
                  busy={busyStarting}
                  onPress={startWithPersistence}
                />
              )}

              {phase === 'error' ? (
                <>
                  <VoxaButton title="Try again" onPress={startWithPersistence} containerStyle={styles.gap} />
                  <VoxaButton title="Leave" variant="ghost" onPress={() => router.back()} />
                </>
              ) : null}

              {live || busyStarting ? null : (
                <VoxaButton
                  title="Type instead"
                  variant="plain"
                  textStyle={styles.typeInstead}
                  onPress={() =>
                    router.replace({
                      pathname: '/(app)/text-practice/[scenarioId]',
                      params: {
                        scenarioId: scenario.id,
                        path: learningPath,
                        ...(coachingFocus ? { focus: coachingFocus } : {}),
                        ...(coachingMission ? { mission: coachingMission } : {}),
                      },
                    })
                  }
                />
              )}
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
      <GradientBackground>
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
      <GradientBackground>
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
      <GradientBackground>
        <View style={[styles.center, { padding: spacing.xl }]}>
          <ActivityIndicator color={palette.accent} />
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
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  scenario: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  hint: {
    textAlign: 'center',
  },
  typeInstead: {
    textDecorationLine: 'underline',
  },
  header: {
    gap: spacing.xs,
  },
  levelHint: {
    fontWeight: '700',
  },
  wave: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  actions: {
    marginTop: 'auto',
    gap: spacing.sm,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
  },
  centerText: {
    textAlign: 'center',
    marginVertical: spacing.md,
  },
  flex: {
    flex: 1,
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
