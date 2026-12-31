import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { GlassPanel } from '@/components/ui/GlassPanel';
import { ScrollScreen } from '@/components/ui/ScrollScreen';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { getEventStatus, getPracticeEvent, type PracticeEvent } from '@/constants/events';
import { palette, spacing } from '@/constants/theme';
import { openScenarioPractice } from '@/lib/ai/openPractice';
import { trackEvent } from '@/lib/analytics/track';
import { useAuth } from '@/lib/auth/AuthContext';
import { isGuest } from '@/lib/auth/guest';
import { eventProgressStore } from '@/lib/events/useEventProgress';
import { DEFAULT_LAUNCH_LANGUAGE } from '@/lib/learningPath/display';
import { eventStepRef } from '@/lib/practice/steps';
import { getPreferredLanguage } from '@/lib/preferences/storage';
import { fromApiLearningPath } from '@/lib/realtime/learningPath';

/** Lets reviewers and testers use events that have no dates yet. Never set it for the App Store build. */
const PREVIEW = process.env.EXPO_PUBLIC_EVENTS_PREVIEW === '1';

const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'long', day: 'numeric' });

function leave() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/** Opens from `voxa://event/<slug>`, also before someone has an account or has finished onboarding. */
export default function EventScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const event = getPracticeEvent(slug);
  if (!event) {
    return (
      <ScrollScreen title="Event not found" intro="This link doesn’t match an event in Voxa." onBack={leave}>
        <VoxaButton title="Open Voxa" onPress={() => router.replace('/')} />
      </ScrollScreen>
    );
  }
  return <EventPage key={event.slug} event={event} />;
}

function EventPage({ event }: { event: PracticeEvent }) {
  const { user } = useAuth();
  const signedIn = Boolean(user) && !isGuest(user);
  const done = eventProgressStore.use()[event.slug] ?? [];
  const status = PREVIEW && !event.schedule ? 'open' : getEventStatus(event);
  const finished = event.steps.every((_, index) => done.includes(index));
  const next = event.steps.findIndex((_, index) => !done.includes(index));

  useEffect(() => {
    trackEvent('event_viewed', { event: event.slug, status, signed_in: signedIn });
  }, [event.slug, signedIn, status]);

  const start = async (index: number) => {
    if (!signedIn) {
      router.push({ pathname: '/(auth)/sign-in', params: { mode: 'sign_up', next: `/event/${event.slug}` } });
      return;
    }
    const step = event.steps[index]!;
    trackEvent('event_step_started', { event: event.slug, step: index });
    const language = event.path
      ? fromApiLearningPath(event.path)
      : ((await getPreferredLanguage()) ?? DEFAULT_LAUNCH_LANGUAGE);
    openScenarioPractice(step.scenarioId, language, {
      focus: step.focus,
      mission: step.mission,
      step: eventStepRef(event.slug, index),
    });
  };

  return (
    <ScrollScreen title={event.name} intro={event.long} onBack={leave}>
      <VoxaText variant="caption">{statusLine(event, status)}</VoxaText>

      {finished ? (
        <GlassPanel style={styles.panel}>
          <VoxaText variant="title">You finished it</VoxaText>
          <VoxaText variant="body">{event.recap}</VoxaText>
          <VoxaButton title="See what you practiced" onPress={() => router.push('/(app)/(tabs)/progress')} />
        </GlassPanel>
      ) : null}

      <GlassPanel style={styles.panel}>
        <VoxaText variant="lead">What you’ll practice</VoxaText>
        {event.objectives.map((objective) => (
          <VoxaText key={objective} variant="body">
            • {objective}
          </VoxaText>
        ))}
      </GlassPanel>

      <VoxaText variant="caption">
        {Math.min(done.length, event.steps.length)} of {event.steps.length} done
      </VoxaText>
      {event.steps.map((step, index) => {
        const stepDone = done.includes(index);
        return (
          <View
            key={step.title}
            accessible
            accessibilityLabel={`${step.title}, ${stepDone ? 'done' : 'not done yet'}`}
            style={styles.step}>
            <Ionicons
              name={stepDone ? 'checkmark-circle' : 'ellipse-outline'}
              size={24}
              color={palette.textPrimary}
            />
            <VoxaText variant="lead" style={styles.stepTitle}>
              {step.title}
            </VoxaText>
          </View>
        );
      })}

      {status === 'open' && next !== -1 ? (
        <>
          <VoxaButton
            title={signedIn ? (done.length ? 'Continue' : 'Start') : 'Create a free account to start'}
            onPress={() => void start(next)}
          />
          <VoxaText variant="caption">
            {signedIn
              ? 'These are regular practices, so they count toward your plan.'
              : 'You need an account to practice with the coach. Your first practice is free, and Voxa Plus covers the rest.'}
          </VoxaText>
        </>
      ) : (
        <VoxaButton title="Practice something now" onPress={() => router.replace(signedIn ? '/(app)/(tabs)/library' : '/')} />
      )}
    </ScrollScreen>
  );
}

function statusLine({ schedule }: PracticeEvent, status: ReturnType<typeof getEventStatus>): string {
  if (!schedule) return status === 'open' ? 'Preview' : 'This event isn’t open yet.';
  if (status === 'upcoming') return `Opens ${day(schedule.start)}`;
  if (status === 'open') return `Open until ${day(schedule.end)}`;
  return `This event ended ${day(schedule.end)}. Everything you finished is still here.`;
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing.sm,
  },
  step: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  stepTitle: {
    flex: 1,
  },
});
