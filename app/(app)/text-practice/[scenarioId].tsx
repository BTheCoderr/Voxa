import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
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

import { TextCorrectionCards } from '@/components/conversation/TextCorrectionCards';
import { TextMessageList, type TextChatMessage } from '@/components/conversation/TextMessageList';
import { BeforeAndNow } from '@/components/practice/BeforeAndNow';
import { BreakdownSheet } from '@/components/practice/BreakdownSheet';
import { CoachRecap } from '@/components/practice/CoachRecap';
import { NextStepCard } from '@/components/practice/NextStepCard';
import type { PhraseTools } from '@/components/practice/PhraseActions';
import { PlusCard } from '@/components/practice/PlusCard';
import { PracticeComposer } from '@/components/practice/PracticeComposer';
import { PracticeFocusCard } from '@/components/practice/PracticeFocusCard';
import { ScenarioStarterCard } from '@/components/practice/ScenarioStarterCard';
import { useAiConsent } from '@/components/practice/useAiConsent';
import { scenarioIcon } from '@/components/scenario/scenarioIcons';
import { BackButton } from '@/components/ui/BackButton';
import { BetaDisclaimer } from '@/components/ui/BetaDisclaimer';
import { ChoiceSheet } from '@/components/ui/ChoiceSheet';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { TextLink } from '@/components/ui/TextLink';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import type { Scenario, ScenarioId } from '@/constants/scenarios';
import { getScenario } from '@/constants/scenarios';
import { palette, spacing } from '@/constants/theme';
import { CoachRequestError, fetchChatCoachReply, fetchPhraseBreakdown, fetchSessionCoachReview } from '@/lib/ai/chatCoach';
import { buildSessionGoal, SITUATION_CHARS } from '@/lib/ai/coachPayload';
import { AI_CONSENT_NEEDED_MESSAGE } from '@/lib/ai/consent';
import type { ChatCoachCorrection, ChatCoachRequest, SessionCoachReview } from '@/lib/ai/providers/types';
import { fallbackSessionReview, sessionSummaryFromReview } from '@/lib/ai/sessionReview';
import { trackOnce } from '@/lib/analytics/once';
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
import { trackFor } from '@/lib/languages/available';
import { chosenDialect, useCoachingPreferences } from '@/lib/preferences/coaching';
import { getPreferredLanguage, getPreferredLevel, setPreferredLevel } from '@/lib/preferences/storage';
import { savePersonalizedMission } from '@/lib/practice/coachPlan';
import type { RecentPractice } from '@/lib/practice/recentPractice';
import { loadRecent, recordFinished, recordVisit } from '@/lib/practice/recentStorage';
import { recordStep } from '@/lib/practice/steps';
import { getScenarioStarter } from '@/lib/practice/scenarioStarter';
import { useCoachNotes } from '@/lib/practice/useCoachNotes';
import type { UnfinishedPractice } from '@/lib/practice/unfinishedPractice';
import { clearUnfinished, loadUnfinished, saveUnfinished } from '@/lib/practice/unfinishedStorage';
import { claimAfterPracticePaywall } from '@/lib/purchases/afterPractice';
import { hasUsedFreePractice, markFreePracticeUsed, useFreePracticeKind } from '@/lib/purchases/freePractice';
import { FREE_PRACTICE } from '@/lib/purchases/plans';
import { usePaywall, usePlus } from '@/lib/purchases/revenuecat';
import { practiceLevelDescription, practiceLevelLabel } from '@/lib/progress/adaptiveDifficulty';
import { useProgress } from '@/lib/progress/useProgress';
import { fromApiLearningPath, toApiLearningPath } from '@/lib/realtime/learningPath';
import type { UserLevel } from '@/lib/realtime/types';
import { refreshReminders } from '@/lib/reminders/reminders';
import { supabase } from '@/lib/supabase/client';
import { directionStyle } from '@/lib/text/direction';
import { usePhrasePlayback } from '@/lib/tts/usePhrasePlayback';
import { t } from '@/lib/i18n/core';
import { perf, usePracticeInterruptions, useScreenReady } from '@/lib/perf/perf';

const XP_FOR_SESSION = 20;

const LEVEL_CHOICES = (['beginner', 'intermediate', 'advanced'] as const).map((level) => ({
  id: level,
  label: practiceLevelLabel(level),
  hint: practiceLevelDescription(level),
}));

function formatDuration(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  if (m <= 0) return t('{seconds}s', { seconds: s });
  return t('{minutes}m {seconds}s', { minutes: m, seconds: String(s).padStart(2, '0') });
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
  onLevelChange: (level: UserLevel) => void;
  coachingFocus?: string;
  coachingMission?: string;
  /** Guided lesson to complete when this session is finished. */
  lessonId?: string;
  initialSituation?: string;
  /** Step of a preparation or an event to mark as done. */
  step?: string;
};

function TextSessionActive({
  scenario,
  guest,
  userId,
  accessToken,
  learningPath,
  pathOverline,
  userLevel,
  onLevelChange,
  coachingFocus,
  coachingMission,
  lessonId,
  initialSituation = '',
  step,
}: TextSessionActiveProps) {
  const insets = useSafeAreaInsets();
  const { addXpFromSession } = useProgress();
  const listRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [situation, setSituation] = useState(initialSituation.slice(0, SITUATION_CHARS));
  const sessionGoal = buildSessionGoal(situation, coachingMission?.trim() || coachingFocus);
  const [levelSheet, setLevelSheet] = useState(false);
  const [unfinished, setUnfinished] = useState<UnfinishedPractice | null>(null);
  useEffect(() => {
    void loadUnfinished(userId, learningPath).then((saved) => {
      if (saved?.scenarioId === scenario.id) setUnfinished(saved);
    });
  }, [learningPath, scenario.id, userId]);

  const language = fromApiLearningPath(learningPath);
  const track = trackFor(language);
  const coaching = useCoachingPreferences();
  const dialect = chosenDialect(coaching, language);
  const recentKey = `${scenario.id}:${learningPath}`;
  const [recent, setRecent] = useState<RecentPractice[string] | null>(null);
  useEffect(() => {
    void loadRecent().then((all) => setRecent(all[recentKey] ?? null));
  }, [recentKey]);
  const notes = useCoachNotes(guest ? undefined : userId, learningPath);

  const starter = useMemo(
    () => getScenarioStarter(scenario.id, language, {
        dialect,
        visit: recent?.visits,
        style: coaching.style,
        help: coaching.coachingLanguage,
      }),
    [coaching.coachingLanguage, coaching.style, dialect, language, recent, scenario.id],
  );

  /** Everything the coach needs besides the conversation. */
  const coachRequest = useMemo<Omit<ChatCoachRequest, 'mode' | 'messages'>>(
    () => ({
      scenarioId: scenario.id,
      learningPath,
      userLevel,
      sessionGoal,
      dialect,
      coachMode: coaching.coachMode ?? undefined,
      style: coaching.style ?? undefined,
      coachingLanguage: coaching.coachingLanguage,
      includeTranslation: track.code !== coaching.coachingLanguage,
      includeRomanization: Boolean(track.romanization) && coaching.romanization,
      suggestReplies: coaching.suggestReplies,
      vowelMarks: coaching.vowelMarks,
      remember: coaching.remember && notes ? notes : undefined,
      avoid: recent?.questions,
    }),
    [coaching, dialect, learningPath, notes, recent, scenario.id, sessionGoal, track, userLevel],
  );

  const { requestAiConsent, consentScreen } = useAiConsent();
  const playback = usePhrasePlayback({ accessToken, learningPath, dialect, scenarioId: scenario.id, requestAiConsent });

  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<TextChatMessage[]>([]);
  const [latestCorrections, setLatestCorrections] = useState<ChatCoachCorrection[]>([]);
  const [latestEncouragement, setLatestEncouragement] = useState('');
  const [latestAssistantText, setLatestAssistantText] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [breakdownText, setBreakdownText] = useState<string | null>(null);
  /** The learner's earlier line while they try it another way. */
  const [retrying, setRetrying] = useState<string | null>(null);
  const [comparison, setComparison] = useState<{ before: string; now: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [sessionActive, setSessionActive] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  const plus = usePlus();
  const paywall = usePaywall();
  const [freeUsed, setFreeUsed] = useState(false);
  const freeKind = useFreePracticeKind(accessToken);
  useEffect(() => {
    void hasUsedFreePractice(userId, freeKind).then(setFreeUsed);
  }, [freeKind, userId]);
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
  const lessonIdRef = useRef(lessonId);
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
      Alert.alert(t('Could not start'), t('We could not create your session record. Check your connection.'));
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
    setSuggestions([]);
    setRetrying(null);
    setComparison(null);
    setLatestCorrections([]);
    setLatestEncouragement('');
    setLatestAssistantText('');
    correctionCountRef.current = 0;
    sessionCorrectionsRef.current = [];
    conversationIdRef.current = null;
    sessionEndedRef.current = false;
    lastAiMetaRef.current = {};
    lessonIdRef.current = lessonId;
    setReviewing(false);

    if (!env.aiChatCoachConfigured) {
      setErrorMessage(
        'Text coach is not configured. Set EXPO_PUBLIC_AI_CHAT_COACH_URL and deploy the ai-chat-coach Edge Function.',
      );
      return;
    }

    if (!(await requestAiConsent())) {
      setErrorMessage(t(AI_CONSENT_NEEDED_MESSAGE));
      return;
    }

    const ok = await ensureConversation();
    if (!ok) return;

    setUnfinished(null);
    void clearUnfinished(learningPath);
    const opener = starter.firstAssistantMessage;
    const openerId = nextId('assistant');
    setMessages([
      { id: openerId, role: 'assistant', text: opener, translation: starter.openerEnglish, translationLanguage: starter.helpLanguage, romanized: starter.openerPinyin },
    ]);
    setLatestAssistantText(opener);
    void persistMessage('assistant', opener, openerId);

    perf.startPractice();
    setSessionActive(true);
    setStartedAt(Date.now());
    void recordVisit(recentKey);
    trackEvent('text_session_started', {
      scenario_id: scenario.id,
      learning_path: learningPath,
      level: userLevel,
      // Whether they described their own situation, never what they wrote.
      own_situation: Boolean(situation.trim()),
      lesson: Boolean(lessonId),
    });
  }, [
    ensureConversation,
    learningPath,
    lessonId,
    persistMessage,
    recentKey,
    requestAiConsent,
    scenario.id,
    situation,
    starter,
    userLevel,
  ]);

  const resumeSession = useCallback(async () => {
    if (!unfinished) return;
    setErrorMessage(null);
    if (!(await requestAiConsent())) {
      setErrorMessage(t(AI_CONSENT_NEEDED_MESSAGE));
      return;
    }
    conversationIdRef.current = unfinished.conversationId;
    lessonIdRef.current = unfinished.lessonId;
    correctionCountRef.current = unfinished.correctionCount;
    sessionCorrectionsRef.current = unfinished.corrections;
    sessionEndedRef.current = false;
    lastAiMetaRef.current = {};
    perf.startPractice();
    setSituation(unfinished.situation);
    setMessages(unfinished.messages);
    setDraft(unfinished.unsent ?? '');
    setLatestCorrections([]);
    setLatestEncouragement('');
    setLatestAssistantText(unfinished.messages.findLast((m) => m.role === 'assistant')?.text ?? '');
    setStartedAt(Date.now() - unfinished.elapsedSeconds * 1000);
    setSessionActive(true);
    setUnfinished(null);
    trackEvent('practice_resumed', { scenario_id: scenario.id, message_count: unfinished.messages.length });
  }, [requestAiConsent, scenario.id, unfinished]);

  const sendMessage = useCallback(async () => {
    const text = draft.trim();
    if (!text || busy || !sessionActive) return;

    setDraft('');
    setErrorMessage(null);
    setLimitReached(false);
    setLatestCorrections([]);
    setLatestEncouragement('');
    setSuggestions([]);
    setComparison(null);
    setBusy(true);

    const userIdMsg = nextId('user');
    const userMsg: TextChatMessage = { id: userIdMsg, role: 'user', text };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);

    const keepForLater = (kept: TextChatMessage[], unsent?: string) =>
      void saveUnfinished({
        userId,
        scenarioId: scenario.id,
        learningPath,
        conversationId: conversationIdRef.current,
        situation,
        lessonId: lessonIdRef.current,
        messages: kept,
        unsent,
        corrections: sessionCorrectionsRef.current,
        correctionCount: correctionCountRef.current,
        elapsedSeconds: startedAt ? Math.round((Date.now() - startedAt) / 1000) : 0,
        savedAt: Date.now(),
      });
    // The phone may close the app before the reply arrives. The line then waits in the text box.
    keepForLater(messages, text);

    try {
      const result = await fetchChatCoachReply(
        {
          ...coachRequest,
          messages: [...coachMessages, { role: 'user', content: text }],
        },
        accessToken,
      );

      void persistMessage('user', text, userIdMsg);
      const assistantId = nextId('assistant');
      const assistantMsg: TextChatMessage = {
        id: assistantId,
        role: 'assistant',
        text: result.reply,
        translation: result.replyTranslation,
        translationLanguage: result.coachingLanguage,
        romanized: result.replyRomanized,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setLatestCorrections(result.corrections);
      setLatestEncouragement(result.encouragement);
      setLatestAssistantText(result.reply);
      setSuggestions(result.suggestedReplies ?? []);
      if (retrying) {
        setComparison({ before: retrying, now: text });
        setRetrying(null);
        trackEvent('correction_retried', { scenario_id: scenario.id, learning_path: learningPath });
      }
      correctionCountRef.current += result.corrections.length;
      sessionCorrectionsRef.current = [...sessionCorrectionsRef.current, ...result.corrections].slice(-12);
      lastAiMetaRef.current = {
        providerUsed: result.providerUsed,
        usedFallback: result.usedFallback,
      };

      keepForLater([...nextMessages, assistantMsg]);
      void persistMessage('assistant', result.reply, assistantId);
      for (const c of result.corrections) {
        void persistCorrection(c);
        trackEvent('correction_received', { scenario_id: scenario.id, mode: 'text' });
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : t('Could not reach the AI coach.');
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
    coachRequest,
    retrying,
    situation,
    startedAt,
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
        summary: t('Session ended before any messages.'),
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
            ...coachRequest,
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

    void clearUnfinished(learningPath);
    const summary = sessionSummaryFromReview(review);
    setSessionSummary(summary);
    setSessionReview(review);
    setSessionReviewCorrection(recapCorrections[0] ?? null);
    setSessionStats({ durationSeconds, xpEarned, correctionCount });
    setSessionActive(false);
    setStartedAt(null);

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
          aiProviderUsed: lastAiMetaRef.current.providerUsed ?? null,
          aiUsedFallback: lastAiMetaRef.current.usedFallback ?? null,
          coachReview: review,
        });
      } catch (e) {
        console.warn('completeConversation', e);
      }
    }

    if (hadMessages) {
      void recordFinished(recentKey, messages.filter((m) => m.role === 'assistant').map((m) => m.text));
      void trackOnce('first_practice_completed', { scenario_id: scenario.id, learning_path: learningPath, ...perf.summary() });
      if (guest) await markGuestPracticed();
      if (step) await recordStep(step, learningPath).catch((e: unknown) => console.warn('recordStep', e));
      try {
        await addXpFromSession(xpEarned, { conversationId: cid ?? undefined, source: 'text_session' });
      } catch (e) {
        console.warn('addXpFromSession', e);
      }

      const finishedLesson = lessonIdRef.current;
      if (finishedLesson) {
        try {
          await markLessonCompleted(finishedLesson);
          await syncLessons(supabase, userId);
          trackEvent('guided_lesson_completed', { lesson_id: finishedLesson, source: 'text_session' });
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
      learning_path: learningPath,
      level: userLevel,
      plus,
      user_line_count: messages.filter((m) => m.role === 'user').length,
      duration_seconds: durationSeconds,
      correction_count: correctionCount,
      message_count: messages.length,
      xp_earned: xpEarned,
      coach_review: Boolean(review),
      ...perf.summary(),
    });
    setReviewing(false);
  }, [accessToken, addXpFromSession, coachRequest, guest, hasUserMessages, learningPath, messages, paywall, plus, recentKey, scenario, startedAt, step, userId, userLevel]);

  // Leaving a practice before its recap. Only the number of lines is counted, never what they said.
  const openLines = useRef<number | null>(null);
  const waitingForCoach = useRef(false);
  useEffect(() => {
    openLines.current = sessionActive ? messages.filter((m) => m.role === 'user').length : null;
    waitingForCoach.current = busy;
  }, [busy, messages, sessionActive]);
  usePracticeInterruptions(sessionActive, busy);
  useEffect(
    () => () => {
      if (openLines.current === null || sessionEndedRef.current) return;
      trackEvent('practice_abandoned', {
        scenario_id: scenario.id,
        user_line_count: openLines.current,
        waiting_for_coach: waitingForCoach.current,
        ...perf.summary(),
      });
    },
    [scenario.id],
  );

  const phraseTools: PhraseTools = {
    path: learningPath,
    // A dialect the phone can't listen for has no locale. Another dialect's would write down wrong words.
    locale: (track.dialects.find(({ id }) => id === dialect) ?? track).speechLocale,
    pauseSeconds: coaching.listenPause,
  };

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
              label={sessionActive ? t('End session') : t('Close')}
              onPress={() => {
                if (sessionActive && hasUserMessages) {
                  Alert.alert(t('End session?'), t('Your progress will be saved.'), [
                    { text: t('Cancel'), style: 'cancel' },
                    { text: t('End'), style: 'destructive', onPress: () => void endSession() },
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
                  {t(scenario.title)}
                </VoxaText>
              </View>
              {sessionActive ? null : <VoxaText variant="muted">{t(scenario.subtitle)}</VoxaText>}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('Coach level: {level}. Change', { level: practiceLevelLabel(userLevel) })}
                onPress={() => setLevelSheet(true)}
                style={styles.levelButton}>
                <VoxaText variant="caption" style={styles.levelHint}>{t('Coach level: {level}', { level: practiceLevelLabel(userLevel) })}</VoxaText>
                <Ionicons name="chevron-down" size={16} color={palette.accent} />
              </Pressable>
              {sessionActive ? null : <BetaDisclaimer compact />}
            </View>
          )}

          <BreakdownSheet
            text={breakdownText}
            path={learningPath}
            load={(line) => fetchPhraseBreakdown(coachRequest, line, accessToken)}
            onClose={() => setBreakdownText(null)}
          />
          <ChoiceSheet
            visible={levelSheet}
            title={t('Coach level')}
            choices={LEVEL_CHOICES}
            value={userLevel}
            onSelect={(level) => {
              trackEvent('practice_level_changed', { from: userLevel, to: level, during_practice: sessionActive });
              onLevelChange(level);
            }}
            onClose={() => setLevelSheet(false)}
          />

          {showRecap ? null : <PracticeFocusCard focus={coachingFocus} mission={coachingMission} />}

          {showRecap && sessionReview && sessionStats ? (
            <ScrollView showsVerticalScrollIndicator={false}>
              <NextStepCard guest={guest} />
              <CoachRecap
                review={sessionReview}
                correction={sessionReviewCorrection}
                playback={playback}
                tools={phraseTools}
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
                <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                  <GlassPanel style={styles.panel}>
                    <VoxaText variant="body">{t('Type or dictate your line. Voxa will reply, correct you gently, and help you sound more natural.')}</VoxaText>
                    <VoxaText variant="caption" style={styles.helperMuted}>{t('This is written practice, not a live voice call. You can hear any reply aloud.')}</VoxaText>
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
                            {freeKind === 'daily'
                              ? t('You get one free practice a day. Voxa Plus gives you more.')
                              : t('Your first practice is free. More practice needs Voxa Plus.')}
                          </VoxaText>
                        ) : null}
                        {unfinished ? (
                          <>
                            <VoxaText variant="body" style={styles.gap}>{t('You have an unfinished practice here. Everything you wrote is still on this phone.')}</VoxaText>
                            <VoxaButton
                              title={t('Continue where I left off')}
                              onPress={() => void resumeSession()}
                              containerStyle={styles.gap}
                            />
                          </>
                        ) : null}
                        <VoxaText variant="body" style={[styles.gap, styles.situationLabel]}>{t('What are you preparing for? (optional)')}</VoxaText>
                        <TextInput
                          accessibilityLabel={t('What are you preparing for? Optional')}
                          accessibilityHint={t('Shared with the AI coach for this practice only')}
                          value={situation}
                          onChangeText={setSituation}
                          maxLength={SITUATION_CHARS}
                          placeholder={t('My interview for a hotel job on Friday')}
                          placeholderTextColor={palette.textMuted}
                          multiline
                          style={[styles.input, styles.situation, directionStyle(situation)]}
                        />
                        <VoxaText variant="caption" style={styles.situationHint}>{t('Voxa uses this for this practice only. Leave out names and private details.')}</VoxaText>
                        <TextLink
                          icon="options-outline"
                          label={t('Coach settings')}
                          onPress={() => router.push('/(app)/coaching')}
                        />
                        <VoxaButton
                          title={unfinished ? t('Start over') : t('Start text practice')}
                          variant={unfinished ? 'ghost' : 'primary'}
                          onPress={() => void startSession()}
                          containerStyle={styles.gap}
                        />
                      </>
                    )}
                  </GlassPanel>
                </ScrollView>
              ) : (
                <View style={styles.sessionBody}>
                  <TextMessageList
                    messages={messages}
                    listRef={listRef}
                    playback={playback}
                    onBreakDown={busy ? undefined : setBreakdownText}
                    footer={
                      <>
                        {hasUserMessages ? null : (
                          <ScenarioStarterCard starter={starter} onUseSuggestedReply={setDraft} />
                        )}
                        <TextCorrectionCards
                          items={latestCorrections}
                          encouragement={latestEncouragement}
                          playback={playback}
                          tools={{
                            ...phraseTools,
                            onRetry: ({ original }) => {
                              setRetrying(original);
                              setDraft('');
                            },
                          }}
                        />
                        {comparison ? <BeforeAndNow {...comparison} /> : null}
                        {suggestions.length > 0 && !busy ? (
                          <View>
                            <VoxaText variant="caption">{t('Ideas for your next line')}</VoxaText>
                            {suggestions.map((line) => (
                              <TextLink
                                key={line}
                                label={line}
                                accessibilityLabel={t('Use this line: {line}', { line })}
                                onPress={() => setDraft(line)}
                              />
                            ))}
                          </View>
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
                        <VoxaText variant="body">{t('Voxa is thinking…')}</VoxaText>
                      </View>
                    ) : null}
                    <PracticeComposer
                      value={draft}
                      onChange={setDraft}
                      onSend={() => void sendMessage()}
                      busy={busy}
                      locale={phraseTools.locale}
                      pauseSeconds={coaching.listenPause}
                      retrying={retrying ?? undefined}
                      onCancelRetry={() => setRetrying(null)}
                    />
                    <VoxaButton
                      title={reviewing ? t('Building your recap…') : t('Finish session')}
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
        <VoxaText variant="title">{guestDone ? t('Keep practicing') : t('Start your first practice')}</VoxaText>
        <VoxaText variant="body" style={styles.centerText}>
          {guestDone
            ? t('Create a free account to keep going. Your first practice comes with you.')
            : t('Create a free account to practice with the coach and keep your progress.')}
        </VoxaText>
        <VoxaButton
          title={guestDone ? t('Create account') : t('Sign in or create account')}
          onPress={openSignUp}
        />
        <VoxaButton title={t('Back')} variant="plain" onPress={() => router.back()} />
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
    situation?: string;
    step?: string;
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

  useScreenReady('practice', Boolean(learningPath && userLevel));

  // Read once on arrival, so finishing the free practice doesn't replace its recap.
  const [guestDone, setGuestDone] = useState(false);
  const plus = usePlus();
  const guest = isGuest(user);
  useEffect(() => {
    if (guest) void hasGuestPracticed().then(setGuestDone);
    else setGuestDone(false);
  }, [guest]);

  const pathOverline = learningPath ? textPracticeOverline(learningPath) : t('Text Practice');

  if (!scenario) {
    return (
      <GradientBackground>
        <View style={[styles.center, { padding: spacing.xl }]}>
          <VoxaText variant="title">{t('Scenario not found')}</VoxaText>
          <VoxaButton title={t('Go back')} onPress={() => router.back()} containerStyle={{ marginTop: spacing.lg }} />
        </View>
      </GradientBackground>
    );
  }

  if (reconnecting) {
    return (
      <GradientBackground>
        <View style={[styles.center, { padding: spacing.xl }]}>
          <VoxaText variant="title">{t('Reconnecting to your account')}</VoxaText>
          <VoxaText variant="body" style={styles.centerText}>{t('Practice needs an internet connection. This screen opens as soon as you are back online.')}</VoxaText>
          <VoxaButton title={t('Go back')} onPress={() => router.back()} />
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
      onLevelChange={(level) => {
        setUserLevel(level);
        void setPreferredLevel(fromApiLearningPath(learningPath), level);
      }}
      coachingFocus={typeof params.focus === 'string' ? params.focus : undefined}
      coachingMission={typeof params.mission === 'string' ? params.mission : undefined}
      lessonId={typeof params.lessonId === 'string' ? params.lessonId : undefined}
      initialSituation={typeof params.situation === 'string' ? params.situation : undefined}
      step={typeof params.step === 'string' ? params.step : undefined}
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
  levelButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
  },
  situation: {
    flex: 0,
    marginTop: spacing.xs,
  },
  situationLabel: {
    fontWeight: '700',
  },
  situationHint: {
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
