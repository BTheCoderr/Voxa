import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TextCorrectionCards } from '@/components/conversation/TextCorrectionCards';
import { TextMessageList, type TextChatMessage } from '@/components/conversation/TextMessageList';
import { CoachRecap } from '@/components/practice/CoachRecap';
import { HearButton } from '@/components/practice/HearButton';
import { NextStepCard } from '@/components/practice/NextStepCard';
import { PlusCard } from '@/components/practice/PlusCard';
import { PracticeFocusCard } from '@/components/practice/PracticeFocusCard';
import { ScenarioStarterCard } from '@/components/practice/ScenarioStarterCard';
import { useAiConsent } from '@/components/practice/useAiConsent';
import { scenarioIcon } from '@/components/scenario/scenarioIcons';
import { BackButton } from '@/components/ui/BackButton';
import { BetaDisclaimer } from '@/components/ui/BetaDisclaimer';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import type { Scenario, ScenarioId } from '@/constants/scenarios';
import { getScenario } from '@/constants/scenarios';
import { palette, spacing } from '@/constants/theme';
import { CoachRequestError, fetchChatCoachReply, fetchSessionCoachReview } from '@/lib/ai/chatCoach';
import { AI_CONSENT_NEEDED_MESSAGE } from '@/lib/ai/consent';
import type { ChatCoachCorrection, SessionCoachReview } from '@/lib/ai/providers/types';
import { fallbackSessionReview, sessionSummaryFromReview } from '@/lib/ai/sessionReview';
import { trackEvent } from '@/lib/analytics/track';
import { useAuth } from '@/lib/auth/AuthContext';
import { hasGuestPracticed, isGuest, markGuestPracticed } from '@/lib/auth/guest';
import {
  addConversationMessage,
  addCorrection,
  completeConversation,
  createConversation,
} from '@/lib/db/conversations';
import { env } from '@/lib/env';
import {
  DEFAULT_LAUNCH_LANGUAGE,
  learningPathLabel,
  parseApiLearningPath,
  textPracticeOverline,
} from '@/lib/learningPath/display';
import { markLessonCompleted } from '@/lib/lessons/progress';
import { syncLessons } from '@/lib/lessons/sync';
import { getPreferredLanguage, getPreferredLevel } from '@/lib/preferences/storage';
import { savePersonalizedMission } from '@/lib/practice/coachPlan';
import { getScenarioStarter } from '@/lib/practice/scenarioStarter';
import { claimAfterPracticePaywall } from '@/lib/purchases/afterPractice';
import { hasUsedFreePractice, markFreePracticeUsed } from '@/lib/purchases/freePractice';
import { FREE_PRACTICE } from '@/lib/purchases/plans';
import { usePaywall, usePlus } from '@/lib/purchases/revenuecat';
import { practiceLevelLabel } from '@/lib/progress/adaptiveDifficulty';
import { useProgress } from '@/lib/progress/useProgress';
import { fromApiLearningPath, toApiLearningPath } from '@/lib/realtime/learningPath';
import type { UserLevel } from '@/lib/realtime/types';
import { refreshReminders } from '@/lib/reminders/reminders';
import { supabase } from '@/lib/supabase/client';
import { usePhrasePlayback } from '@/lib/tts/usePhrasePlayback';

const XP_FOR_SESSION = 20;

function formatDuration(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  if (m <= 0) return `${s}s`;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

function nextId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function trackCoachFailure(stage: 'reply' | 'recap', scenarioId: ScenarioId, error: unknown): void {
  trackEvent('ai_coach_failed', {
    stage,
    scenario_id: scenarioId,
    reason: error instanceof CoachRequestError ? error.reason : 'unknown',
  });
}

type TextSessionActiveProps = {
  scenario: Scenario;
  guest: boolean;
  userId: string;
  accessToken: string;
  learningPath: ReturnType<typeof toApiLearningPath>;
  pathOverline: string;
  userLevel: UserLevel;
  coachingFocus?: string;
  coachingMission?: string;
  /** Guided lesson to complete when this session is finished. */
  lessonId?: string;
};

function TextSessionActive({
  scenario,
  guest,
  userId,
  accessToken,
  learningPath,
  pathOverline,
  userLevel,
  coachingFocus,
  coachingMission,
  lessonId,
}: TextSessionActiveProps) {
  const insets = useSafeAreaInsets();
  const { addXpFromSession } = useProgress();
  const listRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const sessionGoal = coachingMission?.trim() || coachingFocus?.trim() || undefined;

  const starter = useMemo(
    () => getScenarioStarter(scenario.id, fromApiLearningPath(learningPath)),
    [learningPath, scenario.id],
  );

  const { requestAiConsent, consentScreen } = useAiConsent();
  const playback = usePhrasePlayback({ accessToken, learningPath, scenarioId: scenario.id, requestAiConsent });

  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<TextChatMessage[]>([]);
  const [latestCorrections, setLatestCorrections] = useState<ChatCoachCorrection[]>([]);
  const [latestEncouragement, setLatestEncouragement] = useState('');
  const [latestAssistantText, setLatestAssistantText] = useState('');
  const [busy, setBusy] = useState(false);
  const [sessionActive, setSessionActive] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  const plus = usePlus();
  const paywall = usePaywall();
  const [freeUsed, setFreeUsed] = useState(false);
  useEffect(() => {
    void hasUsedFreePractice(userId).then(setFreeUsed);
  }, [userId]);
  const [sessionSummary, setSessionSummary] = useState<string | null>(null);
  const [sessionReview, setSessionReview] = useState<SessionCoachReview | null>(null);
  const [sessionReviewCorrection, setSessionReviewCorrection] = useState<ChatCoachCorrection | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [sessionStats, setSessionStats] = useState<{
    durationSeconds: number;
    xpEarned: number;
    correctionCount: number;
  } | null>(null);

  useEffect(() => {
    if (__DEV__) {
      console.log('[tts] configured', env.elevenLabsTtsConfigured);
    }
  }, []);

  const scrollTranscriptToEnd = useCallback(() => {
    requestAnimationFrame(() => {
      listRef.current?.scrollToEnd({ animated: true });
    });
  }, []);

  const conversationIdRef = useRef<string | null>(null);
  const correctionCountRef = useRef(0);
  const sessionCorrectionsRef = useRef<ChatCoachCorrection[]>([]);
  const sessionEndedRef = useRef(false);
  const lastAiMetaRef = useRef<{ providerUsed?: string; usedFallback?: boolean }>({});

  const coachMessages = useMemo(
    () => messages.map((m) => ({ role: m.role, content: m.text })),
    [messages],
  );

  /** The opening question alone is not practice: it earns no XP, recap or lesson credit. */
  const hasUserMessages = messages.some((m) => m.role === 'user');

  const ensureConversation = useCallback(async (): Promise<boolean> => {
    if (conversationIdRef.current) return true;
    if (!env.supabaseConfigured) return true;

    try {
      const row = await createConversation(supabase, {
        userId,
        scenarioId: scenario.id,
        scenarioTitle: scenario.title,
        learningPath,
        userLevel,
      });
      conversationIdRef.current = row.id;
      return true;
    } catch (e) {
      console.warn('createConversation', e);
      Alert.alert('Could not start', 'We could not create your session record. Check your connection.');
      return false;
    }
  }, [userId, scenario, learningPath, userLevel]);

  const persistMessage = useCallback(
    async (role: 'user' | 'assistant', text: string, clientMessageId: string) => {
      const cid = conversationIdRef.current;
      if (!cid || !env.supabaseConfigured) return;
      try {
        await addConversationMessage(supabase, {
          conversationId: cid,
          userId,
          role,
          body: text,
          clientMessageId,
          isFinal: true,
        });
      } catch (e) {
        console.warn('addConversationMessage', e);
      }
    },
    [userId],
  );

  const persistCorrection = useCallback(
    async (c: ChatCoachCorrection) => {
      const cid = conversationIdRef.current;
      if (!cid || !env.supabaseConfigured) return;
      const body = [c.original, c.improved, c.explanation].filter(Boolean).join(' · ');
      try {
        await addCorrection(supabase, {
          conversationId: cid,
          userId,
          body,
          original: c.original,
          improved: c.improved,
          explanation: c.explanation,
        });
      } catch (e) {
        console.warn('addCorrection', e);
      }
    },
    [userId],
  );

  const startSession = useCallback(async () => {
    setErrorMessage(null);
    setSessionSummary(null);
    setSessionReview(null);
    setSessionReviewCorrection(null);
    setSessionStats(null);
    setMessages([]);
    setLatestCorrections([]);
    setLatestEncouragement('');
    setLatestAssistantText('');
    correctionCountRef.current = 0;
    sessionCorrectionsRef.current = [];
    conversationIdRef.current = null;
    sessionEndedRef.current = false;
    lastAiMetaRef.current = {};
    setReviewing(false);

    if (!env.aiChatCoachConfigured) {
      setErrorMessage(
        'Text coach is not configured. Set EXPO_PUBLIC_AI_CHAT_COACH_URL and deploy the ai-chat-coach Edge Function.',
      );
      return;
    }

    if (!(await requestAiConsent())) {
      setErrorMessage(AI_CONSENT_NEEDED_MESSAGE);
      return;
    }

    const ok = await ensureConversation();
    if (!ok) return;

    const opener = starter.firstAssistantMessage;
    const openerId = nextId('assistant');
    setMessages([{ id: openerId, role: 'assistant', text: opener }]);
    setLatestAssistantText(opener);
    void persistMessage('assistant', opener, openerId);

    setSessionActive(true);
    setStartedAt(Date.now());
    trackEvent('text_session_started', { scenario_id: scenario.id });
  }, [ensureConversation, persistMessage, requestAiConsent, scenario.id, starter.firstAssistantMessage]);

  const sendMessage = useCallback(async () => {
    const text = draft.trim();
    if (!text || busy || !sessionActive) return;

    setDraft('');
    setErrorMessage(null);
    setLimitReached(false);
    setLatestCorrections([]);
    setLatestEncouragement('');
    setBusy(true);

    const userIdMsg = nextId('user');
    const userMsg: TextChatMessage = { id: userIdMsg, role: 'user', text };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);

    try {
      const result = await fetchChatCoachReply(
        {
          scenarioId: scenario.id,
          learningPath,
          userLevel,
          sessionGoal,
          messages: [...coachMessages, { role: 'user', content: text }],
        },
        accessToken,
      );

      void persistMessage('user', text, userIdMsg);
      const assistantId = nextId('assistant');
      const assistantMsg: TextChatMessage = { id: assistantId, role: 'assistant', text: result.reply };
      setMessages((prev) => [...prev, assistantMsg]);
      setLatestCorrections(result.corrections);
      setLatestEncouragement(result.encouragement);
      setLatestAssistantText(result.reply);
      correctionCountRef.current += result.corrections.length;
      sessionCorrectionsRef.current = [...sessionCorrectionsRef.current, ...result.corrections].slice(-12);
      lastAiMetaRef.current = {
        providerUsed: result.providerUsed,
        usedFallback: result.usedFallback,
      };

      void persistMessage('assistant', result.reply, assistantId);
      for (const c of result.corrections) {
        void persistCorrection(c);
        trackEvent('correction_received', { scenario_id: scenario.id, mode: 'text' });
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Could not reach the AI coach.';
      setErrorMessage(msg);
      const limited = e instanceof CoachRequestError && e.reason === 'ai_daily_limit';
      setLimitReached(limited);
      if (limited && !plus) void markFreePracticeUsed(userId);
      // Put the line back so the person can send it again without retyping.
      setMessages(messages);
      setDraft(text);
      trackCoachFailure('reply', scenario.id, e);
    } finally {
      setBusy(false);
    }
  }, [
    draft,
    busy,
    sessionActive,
    messages,
    coachMessages,
    persistMessage,
    persistCorrection,
    scenario.id,
    learningPath,
    accessToken,
    sessionGoal,
    userLevel,
    plus,
    userId,
  ]);

  // They came back from the Plus screen as a member, so the line they typed can go through now.
  useEffect(() => {
    if (!plus || !limitReached) return;
    setLimitReached(false);
    setErrorMessage(null);
  }, [limitReached, plus]);

  useEffect(() => {
    scrollTranscriptToEnd();
  }, [messages, latestCorrections, latestAssistantText, busy, scrollTranscriptToEnd]);

  const abandonEmptySession = useCallback(async () => {
    const cid = conversationIdRef.current;
    if (!cid || !env.supabaseConfigured) return;
    try {
      await completeConversation(supabase, {
        conversationId: cid,
        userId,
        summary: 'Session ended before any messages.',
        xpAwarded: 0,
        status: 'aborted',
      });
    } catch (e) {
      console.warn('completeConversation (aborted)', e);
    }
  }, [userId]);

  const endSession = useCallback(async () => {
    if (sessionEndedRef.current) return;
    sessionEndedRef.current = true;
    setReviewing(true);

    const hadMessages = hasUserMessages;
    const durationSeconds = startedAt ? Math.max(0, Math.round((Date.now() - startedAt) / 1000)) : 0;
    const xpEarned = hadMessages ? XP_FOR_SESSION : 0;
    const correctionCount = correctionCountRef.current;
    const cid = conversationIdRef.current;
    let review = fallbackSessionReview(scenario, sessionCorrectionsRef.current);
    let recapCorrections = sessionCorrectionsRef.current;

    if (hadMessages) {
      try {
        const aiReview = await fetchSessionCoachReview(
          {
            scenarioId: scenario.id,
            learningPath,
            userLevel,
            sessionGoal,
            messages: messages.map((message) => ({
              role: message.role,
              content: message.text,
            })),
          },
          accessToken,
        );
        review = aiReview.review;
        // The same rule the server uses to count the free practice as finished.
        if (!plus && messages.filter((m) => m.role === 'user').length >= FREE_PRACTICE.minLines) {
          setFreeUsed(true);
          await markFreePracticeUsed(userId);
        }
        if (aiReview.corrections.length > 0) recapCorrections = aiReview.corrections;
        lastAiMetaRef.current = {
          providerUsed: aiReview.providerUsed,
          usedFallback: aiReview.usedFallback,
        };
      } catch (e) {
        console.warn('fetchSessionCoachReview', e);
        trackCoachFailure('recap', scenario.id, e);
      }
    }

    const summary = sessionSummaryFromReview(review);
    setSessionSummary(summary);
    setSessionReview(review);
    setSessionReviewCorrection(recapCorrections[0] ?? null);
    setSessionStats({ durationSeconds, xpEarned, correctionCount });
    setSessionActive(false);
    setStartedAt(null);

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
          aiProviderUsed: lastAiMetaRef.current.providerUsed ?? null,
          aiUsedFallback: lastAiMetaRef.current.usedFallback ?? null,
          coachReview: review,
        });
      } catch (e) {
        console.warn('completeConversation', e);
      }
    }

    if (hadMessages) {
      if (guest) await markGuestPracticed();
      try {
        await addXpFromSession(xpEarned, { conversationId: cid ?? undefined, source: 'text_session' });
      } catch (e) {
        console.warn('addXpFromSession', e);
      }

      if (lessonId) {
        try {
          await markLessonCompleted(lessonId);
          await syncLessons(supabase, userId);
          trackEvent('guided_lesson_completed', { lesson_id: lessonId, source: 'text_session' });
        } catch (e) {
          console.warn('markLessonCompleted', e);
        }
      }
    }

    void refreshReminders();
    trackEvent('text_session_completed', {
      // Which A/B test version this person has, including people who never see the Plus screen.
      offering: paywall?.offering.identifier ?? null,
      guest,
      scenario_id: scenario.id,
      duration_seconds: durationSeconds,
      correction_count: correctionCount,
      message_count: messages.length,
      xp_earned: xpEarned,
      coach_review: Boolean(review),
    });
    setReviewing(false);
  }, [accessToken, addXpFromSession, guest, hasUserMessages, learningPath, lessonId, messages, paywall, plus, scenario, sessionGoal, startedAt, userId, userLevel]);

  const leaveRecap = async () => {
    if (!guest && !plus && paywall?.config.openAfterFirstPractice && (await claimAfterPracticePaywall())) {
      router.replace({ pathname: '/(app)/plus', params: { placement: 'after_first_practice' } });
    } else {
      router.back();
    }
  };

  const showRecap = sessionSummary !== null && sessionReview !== null;

  return (
    <GradientBackground>
      {consentScreen}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}>
        <View
          style={[
            styles.container,
            { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.md },
          ]}>
          <View style={styles.topBar}>
            <BackButton
              icon="close"
              label={sessionActive ? 'End session' : 'Close'}
              onPress={() => {
                if (sessionActive && hasUserMessages) {
                  Alert.alert('End session?', 'Your progress will be saved.', [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'End', style: 'destructive', onPress: () => void endSession() },
                  ]);
                } else if (sessionActive) {
                  void abandonEmptySession();
                  setSessionActive(false);
                  setStartedAt(null);
                  conversationIdRef.current = null;
                } else {
                  router.back();
                }
              }}
            />
          </View>

          {showRecap ? null : (
            <View style={styles.header}>
              <VoxaText variant="caption" style={styles.overline}>
                {pathOverline}
              </VoxaText>
              <View style={styles.scenario}>
                <Ionicons name={scenarioIcon(scenario.id)} size={28} color={palette.textPrimary} />
                <VoxaText variant="title" accessibilityRole="header" style={styles.flex}>
                  {scenario.title}
                </VoxaText>
              </View>
              {sessionActive ? null : (
                <>
                  <VoxaText variant="muted">{scenario.subtitle}</VoxaText>
                  <VoxaText variant="caption" style={styles.levelHint}>
                    {practiceLevelLabel(userLevel)} · adaptive coaching
                  </VoxaText>
                  <BetaDisclaimer compact />
                </>
              )}
            </View>
          )}

          {showRecap ? null : <PracticeFocusCard focus={coachingFocus} mission={coachingMission} />}

          {showRecap && sessionReview && sessionStats ? (
            <ScrollView showsVerticalScrollIndicator={false}>
              <NextStepCard guest={guest} />
              <CoachRecap
                review={sessionReview}
                correction={sessionReviewCorrection}
                playback={playback}
                languageLabel={learningPathLabel(learningPath)}
                durationLabel={formatDuration(sessionStats.durationSeconds)}
                xpEarned={sessionStats.xpEarned}
                onPracticeNext={() => {
                  if (guest) {
                    router.push({ pathname: '/(auth)/sign-in', params: { mode: 'sign_up' } });
                    return;
                  }
                  const next = getScenario(sessionReview.suggestedScenarioId as ScenarioId) ?? scenario;
                  router.replace({
                    pathname: '/(app)/text-practice/[scenarioId]',
                    params: {
                      scenarioId: next.id,
                      path: learningPath,
                      focus: sessionReview.focus,
                      mission: sessionReview.nextMission,
                    },
                  });
                }}
                onHistory={() => router.push('/(app)/history')}
                onDone={() => void leaveRecap()}
              />
              {guest ? null : <PlusCard placement="recap" />}
            </ScrollView>
          ) : (
            <>
              {!sessionActive ? (
                <GlassPanel style={styles.panel}>
                  <VoxaText variant="body">
                    Type or dictate your line. Voxa will reply, correct you gently, and help you sound more
                    natural.
                  </VoxaText>
                  <VoxaText variant="caption" style={styles.helperMuted}>
                    Text practice — not full voice conversation. Tap &quot;Hear this response&quot; after a reply
                    for optional playback.
                  </VoxaText>
                  {errorMessage ? (
                    <VoxaText variant="body" style={styles.error}>
                      {errorMessage}
                    </VoxaText>
                  ) : null}
                  {freeUsed && !plus && paywall ? (
                    <PlusCard placement="free_practice_used" />
                  ) : (
                    <>
                      {paywall && !plus ? (
                        <VoxaText variant="body" style={styles.gap}>
                          Your first practice is free. More practice needs Voxa Plus.
                        </VoxaText>
                      ) : null}
                      <VoxaButton
                        title="Start text practice"
                        onPress={() => void startSession()}
                        containerStyle={styles.gap}
                      />
                    </>
                  )}
                </GlassPanel>
              ) : (
                <View style={styles.sessionBody}>
                  <TextMessageList
                    messages={messages}
                    listRef={listRef}
                    footer={
                      <>
                        {hasUserMessages ? null : (
                          <ScenarioStarterCard starter={starter} onUseSuggestedReply={setDraft} />
                        )}
                        <TextCorrectionCards items={latestCorrections} encouragement={latestEncouragement} playback={playback} />
                        {latestAssistantText && !busy ? (
                          <HearButton
                            text={latestAssistantText}
                            label="Hear this response"
                            playback={playback}
                          />
                        ) : null}
                        {playback.error ? (
                          <VoxaText variant="body" style={styles.ttsError}>
                            {playback.error}
                          </VoxaText>
                        ) : null}
                      </>
                    }
                  />
                  <View style={styles.bottomDock}>
                    {errorMessage ? (
                      <VoxaText variant="body" style={styles.error}>
                        {errorMessage}
                      </VoxaText>
                    ) : null}
                    {limitReached && !guest ? <PlusCard placement="free_practice_used" /> : null}
                    {busy ? (
                      <View style={styles.rowCenter}>
                        <ActivityIndicator color={palette.accent} />
                        <VoxaText variant="body">Voxa is thinking…</VoxaText>
                      </View>
                    ) : null}
                    <View style={styles.composer}>
                      <TextInput
                        value={draft}
                        onChangeText={setDraft}
                        placeholder="Type or dictate your line…"
                        placeholderTextColor={palette.textMuted}
                        multiline
                        style={styles.input}
                        editable={!busy}
                      />
                      <VoxaButton
                        title="Send"
                        disabled={busy || !draft.trim()}
                        onPress={() => void sendMessage()}
                        containerStyle={styles.sendBtn}
                      />
                    </View>
                    <VoxaButton
                      title={reviewing ? 'Building your recap…' : 'Finish session'}
                      variant="plain"
                      loading={reviewing}
                      onPress={() => void endSession()}
                    />
                  </View>
                </View>
              )}
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </GradientBackground>
  );
}

function PracticeSignInGate({ guestDone }: { guestDone: boolean }) {
  const openSignUp = () =>
    router.push({ pathname: '/(auth)/sign-in', params: { mode: 'sign_up' } });

  return (
    <GradientBackground>
      <View style={[styles.center, { padding: spacing.xl }]}>
        <VoxaText variant="title">{guestDone ? 'Keep practicing' : 'Start your first practice'}</VoxaText>
        <VoxaText variant="body" style={styles.centerText}>
          {guestDone
            ? 'Create a free account to keep going. Your first practice comes with you.'
            : 'Create a free account to practice with the coach and keep your progress.'}
        </VoxaText>
        <VoxaButton
          title={guestDone ? 'Create account' : 'Sign in or create account'}
          onPress={openSignUp}
        />
        <VoxaButton title="Back" variant="plain" onPress={() => router.back()} />
      </View>
    </GradientBackground>
  );
}

export default function TextPracticeScreen() {
  const params = useLocalSearchParams<{
    scenarioId: string;
    path?: string;
    focus?: string;
    mission?: string;
    lessonId?: string;
  }>();
  const scenario = useMemo(() => getScenario(params.scenarioId as ScenarioId), [params.scenarioId]);
  const { reconnecting, session, user } = useAuth();
  const [learningPath, setLearningPath] = useState<ReturnType<typeof toApiLearningPath> | null>(null);
  const [userLevel, setUserLevel] = useState<UserLevel | null>(null);

  useEffect(() => {
    void (async () => {
      const fromRoute = parseApiLearningPath(params.path);
      const lang = await getPreferredLanguage();
      const resolvedPath = fromRoute ?? toApiLearningPath(lang ?? DEFAULT_LAUNCH_LANGUAGE);
      setLearningPath(resolvedPath);
      setUserLevel(await getPreferredLevel(fromApiLearningPath(resolvedPath)));
    })();
  }, [params.path]);

  // Read once on arrival, so finishing the free practice doesn't replace its recap.
  const [guestDone, setGuestDone] = useState(false);
  const plus = usePlus();
  const guest = isGuest(user);
  useEffect(() => {
    if (guest) void hasGuestPracticed().then(setGuestDone);
    else setGuestDone(false);
  }, [guest]);

  const pathOverline = learningPath ? textPracticeOverline(learningPath) : 'Text Practice';

  if (!scenario) {
    return (
      <GradientBackground>
        <View style={[styles.center, { padding: spacing.xl }]}>
          <VoxaText variant="title">Scenario not found</VoxaText>
          <VoxaButton title="Go back" onPress={() => router.back()} containerStyle={{ marginTop: spacing.lg }} />
        </View>
      </GradientBackground>
    );
  }

  if (reconnecting) {
    return (
      <GradientBackground>
        <View style={[styles.center, { padding: spacing.xl }]}>
          <VoxaText variant="title">Reconnecting to your account</VoxaText>
          <VoxaText variant="body" style={styles.centerText}>
            Practice needs an internet connection. This screen opens as soon as you are back online.
          </VoxaText>
          <VoxaButton title="Go back" onPress={() => router.back()} />
        </View>
      </GradientBackground>
    );
  }

  if (!user || !session?.access_token || (guestDone && !plus)) {
    return <PracticeSignInGate guestDone={guestDone} />;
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
    <TextSessionActive
      scenario={scenario}
      guest={isGuest(user)}
      userId={user.id}
      accessToken={session.access_token}
      learningPath={learningPath}
      pathOverline={pathOverline}
      userLevel={userLevel}
      coachingFocus={typeof params.focus === 'string' ? params.focus : undefined}
      coachingMission={typeof params.mission === 'string' ? params.mission : undefined}
      lessonId={typeof params.lessonId === 'string' ? params.lessonId : undefined}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  topBar: {
    flexDirection: 'row',
  },
  scenario: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  header: {
    gap: spacing.xs,
  },
  overline: {
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  panel: {
    marginTop: spacing.xs,
  },
  levelHint: {
    color: palette.accent,
    fontWeight: '700',
  },
  helperMuted: {
    marginTop: spacing.sm,
  },
  gap: {
    marginTop: spacing.md,
  },
  sessionBody: {
    flex: 1,
    minHeight: 0,
    gap: spacing.sm,
  },
  bottomDock: {
    flexShrink: 0,
    gap: spacing.sm,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    minHeight: 56,
    maxHeight: 120,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: palette.controlLine,
    backgroundColor: palette.fill,
    color: palette.textPrimary,
    fontSize: 16,
  },
  sendBtn: {},
  rowCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  error: {
    color: palette.danger,
  },
  ttsError: {
    color: palette.textMuted,
    fontStyle: 'italic',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
  },
  centerText: {
    textAlign: 'center',
    marginVertical: spacing.md,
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
});
