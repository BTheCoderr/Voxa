import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { GlassPanel } from '@/components/ui/GlassPanel';
import { ScrollScreen } from '@/components/ui/ScrollScreen';
import { TextLink } from '@/components/ui/TextLink';
import { VoxaButton } from '@/components/ui/VoxaButton';
import { VoxaText } from '@/components/ui/VoxaText';
import { EXPERIENCE_LEVELS, getSituation, PLAN_GOALS, SITUATIONS, type SituationId } from '@/constants/situations';
import { palette, radii, spacing } from '@/constants/theme';
import { SITUATION_CHARS } from '@/lib/ai/coachPayload';
import { openScenarioPractice } from '@/lib/ai/openPractice';
import { trackEvent } from '@/lib/analytics/track';
import { planStepRef } from '@/lib/practice/steps';
import {
  addDays,
  daysUntil,
  EMPTY_PLAN,
  nextStep,
  stepsDone,
  planSteps,
  whenLabel,
  type PlanOutcome,
  type PrepPlan,
} from '@/lib/prepare/plan';
import { planStore, usePrepPlan } from '@/lib/prepare/usePrepPlan';
import { usePracticePath } from '@/lib/preferences/usePracticePath';
import { fromApiLearningPath } from '@/lib/realtime/learningPath';
import { localDayKey } from '@/lib/progress/streak';
import { directionStyle } from '@/lib/text/direction';
import { dateLocale, t } from '@/lib/i18n/core';

const OUTCOMES: { id: PlanOutcome; label: string; reply: string }[] = [
  { id: 'well', label: t('It went well'), reply: t('Good to hear. Keep a phrase that worked in your saved phrases.') },
  { id: 'mixed', label: t('Mixed'), reply: t('That’s normal. Practice the part that didn’t go your way while you still remember it.') },
  { id: 'hard', label: t('It was hard'), reply: t('You showed up, and now you know what to practice. Start with the hardest minute.') },
];

/** Prepare for one real conversation: a few questions, then practices picked from the answers. */
export default function PrepareScreen() {
  const plan = usePrepPlan();
  const [editing, setEditing] = useState(false);

  if (!plan) return <ChooseSituation />;
  return editing || !plan.experience ? (
    <Questions plan={plan} onDone={() => setEditing(false)} />
  ) : (
    <Plan plan={plan} onEdit={() => setEditing(true)} />
  );
}

const save = (change: Partial<PrepPlan>) => planStore.update((plan) => plan && { ...plan, ...change });

function ChooseSituation() {
  const choose = (id: SituationId) => {
    trackEvent('preparation_started', { situation: id });
    void planStore.update(() => ({ ...EMPTY_PLAN, situation: id }));
  };
  return (
    <ScrollScreen title={t('Practice what’s coming')} intro={t('What do you want to be ready for?')}>
      <Chips
        options={SITUATIONS}
        isOn={() => false}
        onPress={(id) => choose(id as SituationId)}
        label={t('What do you want to be ready for?')}
      />
    </ScrollScreen>
  );
}

function Questions({ plan, onDone }: { plan: PrepPlan; onDone: () => void }) {
  const situation = getSituation(plan.situation)!;
  const [context, setContext] = useState(plan.context);
  const [experience, setExperience] = useState(plan.experience);
  const today = localDayKey();

  return (
    <ScrollScreen title={t(situation.label)} intro={t('Answer what you like. Only the first question is needed.')}>
      <Question title={t('Have you done this before?')}>
        <Chips options={EXPERIENCE_LEVELS} isOn={(id) => experience === id} onPress={(id) => setExperience(id as typeof experience)} />
      </Question>

      <Question title={t('What is it about? (optional)')}>
        <TextInput
          accessibilityLabel={t('What is it about? Optional')}
          value={context}
          onChangeText={setContext}
          maxLength={SITUATION_CHARS}
          placeholder={t(situation.example)}
          placeholderTextColor={palette.textMuted}
          multiline
          style={[styles.input, directionStyle(context)]}
        />
        <VoxaText variant="caption">{t('Stays on this phone until you start a practice. Then the AI coach gets it too. Leave out names and private details.')}</VoxaText>
      </Question>

      {situation.followUps.map(({ id, options, question }) => (
        <Question key={id} title={t(question)}>
          <Chips
            options={options}
            isOn={(option) => plan.answers[id] === option}
            onPress={(option) => void save({ answers: { ...plan.answers, [id]: option }, done: {} })}
          />
        </Question>
      ))}

      <Question title={t('What matters most to you?')}>
        <Chips
          options={PLAN_GOALS}
          isOn={(id) => plan.goals.some((goal) => goal === id)}
          onPress={(id) => {
            const goal = PLAN_GOALS.find((option) => option.id === id)!.id;
            void save({
              goals: plan.goals.includes(goal) ? plan.goals.filter((g) => g !== goal) : [...plan.goals, goal],
            });
          }}
        />
      </Question>

      <Question title={t('When is it?')}>
        <Chips
          options={[
            { id: 'none', label: t('No date yet') },
            { id: today, label: t('Today') },
            { id: addDays(today, 1), label: t('Tomorrow') },
            { id: addDays(today, 7), label: t('In a week') },
          ]}
          isOn={(id) => (plan.date ?? 'none') === id}
          onPress={(id) => void save({ date: id === 'none' ? null : id })}
        />
        {plan.date ? (
          <View style={styles.row}>
            <TextLink
              icon="remove-circle-outline"
              label={t('Earlier')}
              disabled={plan.date <= today}
              onPress={() => void save({ date: addDays(plan.date!, -1) })}
            />
            <VoxaText variant="lead" style={styles.date} accessibilityLiveRegion="polite">
              {formatDay(plan.date)}
            </VoxaText>
            <TextLink
              icon="add-circle-outline"
              label={t('Later')}
              onPress={() => void save({ date: addDays(plan.date!, 1) })}
            />
          </View>
        ) : null}
        <VoxaText variant="caption">{t('With phone reminders on, Voxa reminds you the evening before.')}</VoxaText>
      </Question>

      <VoxaButton
        title={t('See my practices')}
        disabled={!experience}
        onPress={() => {
          // Only whether something was written, never the text.
          trackEvent('preparation_planned', {
            situation: plan.situation,
            experience,
            has_context: Boolean(context.trim()),
            has_date: Boolean(plan.date),
          });
          void save({ context: context.trim(), experience }).then(onDone);
        }}
      />
    </ScrollScreen>
  );
}

function Plan({ plan, onEdit }: { plan: PrepPlan; onEdit: () => void }) {
  const situation = getSituation(plan.situation)!;
  const steps = planSteps(plan);
  const path = usePracticePath();
  const next = nextStep(plan, path);
  const today = localDayKey();
  const passed = plan.date !== null && daysUntil(plan.date, today) < 0;

  const start = (index: number) => {
    const { focus, mission } = steps[index]!;
    openScenarioPractice(situation.scenarioId, fromApiLearningPath(path), {
      focus,
      mission,
      situation: plan.context,
      step: planStepRef(index),
    });
  };

  return (
    <ScrollScreen title={t(situation.label)} intro={plan.context || undefined}>
      {plan.date ? (
        <VoxaText variant="lead">
          {whenLabel(plan.date, today)}
          {passed ? '' : ` · ${formatDay(plan.date)}`}
        </VoxaText>
      ) : null}

      {passed ? (
        <GlassPanel style={styles.panel}>
          <VoxaText variant="title">{t('How did it go?')}</VoxaText>
          {plan.outcome ? (
            <VoxaText variant="body">{OUTCOMES.find(({ id }) => id === plan.outcome)?.reply}</VoxaText>
          ) : (
            <Chips
              options={OUTCOMES}
              isOn={() => false}
              onPress={(id) => {
                trackEvent('preparation_outcome', { situation: plan.situation, outcome: id });
                void save({ outcome: id as PlanOutcome });
              }}
            />
          )}
        </GlassPanel>
      ) : null}

      {steps.map((step, index) => {
        const done = stepsDone(plan, path).includes(index);
        return (
          <GlassPanel key={index} style={styles.panel}>
            <VoxaText variant="caption">{`${t('Practice {index} of {count}', { index: index + 1, count: steps.length })}${done ? ` · ${t('Done')}` : ''}`}</VoxaText>
            <VoxaText variant="lead">{t(step.title)}</VoxaText>
            {step.focus ? <VoxaText variant="body">{t(step.focus)}</VoxaText> : null}
            <VoxaButton
              title={done ? t('Practice again') : t('Start')}
              accessibilityLabel={`${done ? t('Practice again') : t('Start')}: ${t(step.title)}`}
              variant={index === next ? 'primary' : 'ghost'}
              onPress={() => void start(index)}
            />
          </GlassPanel>
        );
      })}

      <TextLink icon="create-outline" label={t('Change my answers')} onPress={onEdit} />
      <TextLink
        icon="add-outline"
        label={t('Prepare for something else')}
        onPress={() => void planStore.update(() => null)}
      />
    </ScrollScreen>
  );
}

function formatDay(day: string): string {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year!, month! - 1, date!).toLocaleDateString(dateLocale(), {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

function Question({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.question}>
      <VoxaText variant="lead" accessibilityRole="header">
        {title}
      </VoxaText>
      {children}
    </View>
  );
}

function Chips({
  options,
  isOn,
  onPress,
  label,
}: {
  options: readonly { id: string; label: string }[];
  isOn: (id: string) => boolean;
  onPress: (id: string) => void;
  label?: string;
}) {
  return (
    <View accessibilityLabel={label} style={styles.chips}>
      {options.map((option) => {
        const on = isOn(option.id);
        return (
          <Pressable
            key={option.id}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onPress(option.id)}
            style={({ pressed }) => [styles.chip, on && styles.chipOn, pressed && styles.pressed]}>
            <VoxaText variant="body" style={on && styles.chipTextOn}>
              {t(option.label)}
            </VoxaText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  question: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    maxWidth: '100%',
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: palette.controlLine,
  },
  chipOn: {
    borderColor: palette.selected,
    backgroundColor: palette.selected,
  },
  chipTextOn: {
    color: palette.onSelected,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.7,
  },
  input: {
    minHeight: 72,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: palette.controlLine,
    backgroundColor: palette.fill,
    color: palette.textPrimary,
    fontSize: 16,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.md,
  },
  date: {
    flexShrink: 1,
  },
  panel: {
    gap: spacing.sm,
  },
});
