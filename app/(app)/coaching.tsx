import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { ChoiceSheet } from '@/components/ui/ChoiceSheet';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { ScrollScreen } from '@/components/ui/ScrollScreen';
import { SettingRow } from '@/components/ui/SettingRow';
import { TextLink } from '@/components/ui/TextLink';
import { VoxaSwitch } from '@/components/ui/VoxaSwitch';
import { VoxaText } from '@/components/ui/VoxaText';
import { COACH_MODES, type CoachModeId } from '@/constants/coachModes';
import type { DialectId, LanguageCode } from '@/constants/languages';
import type { LaunchLanguage } from '@/constants/scenarios';
import { trackEvent } from '@/lib/analytics/track';
import { useAuth } from '@/lib/auth/AuthContext';
import { AVAILABLE_COACHING_LANGUAGES, dialectsFor, trackFor } from '@/lib/languages/available';
import { DEFAULT_LAUNCH_LANGUAGE } from '@/lib/learningPath/display';
import { clearRecent } from '@/lib/practice/recentStorage';
import { useCoachNotes } from '@/lib/practice/useCoachNotes';
import { chosenDialect, setCoachingPreferences, useCoachingPreferences } from '@/lib/preferences/coaching';
import { LISTEN_PAUSES, PLAYBACK_RATES, type CoachingPreferences } from '@/lib/preferences/coachingPreferences';
import { getPreferredLanguage } from '@/lib/preferences/storage';
import { toApiLearningPath } from '@/lib/realtime/learningPath';
import { t, tn } from '@/lib/i18n/core';

const AUTOMATIC = 'automatic';
const MODE_CHOICES = [
  { id: AUTOMATIC, label: t('Match the scenario'), hint: t('Voxa’s usual balance of talk and corrections') },
  ...COACH_MODES.map(({ hint, id, label }) => ({ id, label: t(label), hint: t(hint) })),
];
const STYLE_CHOICES = [
  { id: AUTOMATIC, label: t('Match the scenario') },
  { id: 'formal', label: t('Formal'), hint: t('Work, officials and people you don’t know') },
  { id: 'casual', label: t('Casual'), hint: t('Friends and relaxed talk') },
];
const RATE_LABELS: Record<number, string> = { 0.75: t('Slower'), 1: t('Normal'), 1.25: t('Faster') };
const RATE_CHOICES = PLAYBACK_RATES.map((rate) => ({ id: String(rate), label: RATE_LABELS[rate]! }));
const pauseLabel = (pause: number | null) =>
  pause === null ? t('Only when I tap Done') : tn(pause, 'After {count} quiet second', 'After {count} quiet seconds');
const PAUSE_CHOICES = LISTEN_PAUSES.map((pause) => ({ id: String(pause), label: pauseLabel(pause) }));

type Sheet = 'coaching' | 'dialect' | 'mode' | 'style' | 'rate' | 'pause';

export default function CoachingScreen() {
  const { user } = useAuth();
  const preferences = useCoachingPreferences();
  const [language, setLanguage] = useState<LaunchLanguage>(DEFAULT_LAUNCH_LANGUAGE);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [forgotten, setForgotten] = useState(false);
  useEffect(() => {
    void getPreferredLanguage().then((stored) => stored && setLanguage(stored));
  }, []);

  const track = trackFor(language);
  const dialects = dialectsFor(language);
  const dialect = chosenDialect(preferences, language);
  const notes = useCoachNotes(user?.id, toApiLearningPath(language));
  const close = () => setSheet(null);

  const change = (setting: keyof CoachingPreferences, next: Partial<CoachingPreferences>) => {
    trackEvent('coach_setting_changed', { setting });
    void setCoachingPreferences(next);
  };

  return (
    <ScrollScreen title={t('Coach settings')} intro={t('Choose how Voxa explains, listens and speaks.')}>
      <View>
        {AVAILABLE_COACHING_LANGUAGES.length > 1 ? (
          <SettingRow
            icon="language-outline"
            label={t('Explanations in')}
            value={AVAILABLE_COACHING_LANGUAGES.find(({ code }) => code === preferences.coachingLanguage)?.nativeName}
            onPress={() => setSheet('coaching')}
          />
        ) : null}
        {dialects.length > 1 ? (
          <SettingRow
            icon="map-outline"
            label={t('Kind of {languageName}', { languageName: t(track.languageName) })}
            value={t(dialects.find(({ id }) => id === dialect)?.label ?? '')}
            onPress={() => setSheet('dialect')}
          />
        ) : null}
        <SettingRow
          icon="person-outline"
          label={t('Coaching style')}
          value={MODE_CHOICES.find(({ id }) => id === preferences.coachMode)?.label ?? MODE_CHOICES[0]!.label}
          onPress={() => setSheet('mode')}
        />
        <SettingRow
          icon="chatbox-ellipses-outline"
          label={t('Formal or casual')}
          value={STYLE_CHOICES.find(({ id }) => id === (preferences.style ?? AUTOMATIC))?.label}
          onPress={() => setSheet('style')}
        />
        <SettingRow
          icon="speedometer-outline"
          label={t('Playback speed')}
          value={RATE_LABELS[preferences.playbackRate]}
          onPress={() => setSheet('rate')}
        />
        <SettingRow
          icon="mic-outline"
          label={t('Stop listening')}
          value={pauseLabel(preferences.listenPause)}
          onPress={() => setSheet('pause')}
        />
        <SettingRow
          icon="bulb-outline"
          label={t('Suggest my next line')}
          value={t('Two ideas after each reply. You can change them before sending.')}
          accessory={
            <VoxaSwitch
              label={t('Suggest my next line')}
              value={preferences.suggestReplies}
              onChange={(suggestReplies) => change('suggestReplies', { suggestReplies })}
            />
          }
        />
        {track.romanization ? (
          <SettingRow
            icon="text-outline"
            label={t(track.romanization.label)}
            value={t('Shows how each {languageName} reply is read.', { languageName: t(track.languageName) })}
            accessory={
              <VoxaSwitch
                label={t(track.romanization.label)}
                value={preferences.romanization}
                onChange={(romanization) => change('romanization', { romanization })}
              />
            }
          />
        ) : null}
        {track.id === 'arabic' ? (
          <SettingRow
            icon="ellipsis-horizontal-outline"
            label={t('Vowel marks')}
            value={t('Adds the short vowels that Arabic usually leaves out.')}
            accessory={
              <VoxaSwitch
                label={t('Vowel marks')}
                value={preferences.vowelMarks}
                onChange={(vowelMarks) => change('vowelMarks', { vowelMarks })}
              />
            }
          />
        ) : null}
        <SettingRow
          icon="book-outline"
          label={t('Remember my practice')}
          value={t('Tells the coach what you’re working on, so practice builds on itself.')}
          accessory={
            <VoxaSwitch
              label={t('Remember my practice')}
              value={preferences.remember}
              onChange={(remember) => change('remember', { remember })}
            />
          }
        />
      </View>

      {preferences.remember ? (
        <GlassPanel>
          <VoxaText variant="lead">{t('What the coach is told')}</VoxaText>
          <VoxaText variant="body">
            {notes || t('Nothing yet. Finish a practice or save a phrase, and a short note appears here.')}
          </VoxaText>
          <VoxaText variant="caption">{t('Your earlier conversations are never part of this note.')}</VoxaText>
          <TextLink
            label={forgotten ? t('Forgotten') : t('Forget the questions it already asked')}
            disabled={forgotten}
            onPress={() => {
              setForgotten(true);
              void clearRecent();
            }}
          />
        </GlassPanel>
      ) : null}

      <ChoiceSheet<LanguageCode>
        visible={sheet === 'coaching'}
        title={t('Explanations in')}
        choices={AVAILABLE_COACHING_LANGUAGES.map(({ code, label, nativeName }) => ({ id: code, label: nativeName, hint: t(label) }))}
        value={preferences.coachingLanguage}
        onSelect={(coachingLanguage) => change('coachingLanguage', { coachingLanguage })}
        onClose={close}
      />
      <ChoiceSheet<DialectId>
        visible={sheet === 'dialect'}
        title={t('Kind of {languageName}', { languageName: t(track.languageName) })}
        choices={dialects.map(({ hint, id, label }) => ({ id, label: t(label), hint: t(hint) }))}
        value={dialect ?? dialects[0]?.id ?? 'france'}
        onSelect={(id) => change('dialects', { dialects: { ...preferences.dialects, [language]: id } })}
        onClose={close}
      />
      <ChoiceSheet
        visible={sheet === 'mode'}
        title={t('Coaching style')}
        choices={MODE_CHOICES}
        value={preferences.coachMode ?? AUTOMATIC}
        onSelect={(id) => change('coachMode', { coachMode: id === AUTOMATIC ? null : (id as CoachModeId) })}
        onClose={close}
      />
      <ChoiceSheet
        visible={sheet === 'style'}
        title={t('Formal or casual')}
        choices={STYLE_CHOICES}
        value={preferences.style ?? AUTOMATIC}
        onSelect={(id) => change('style', { style: id === AUTOMATIC ? null : (id as 'formal' | 'casual') })}
        onClose={close}
      />
      <ChoiceSheet
        visible={sheet === 'rate'}
        title={t('Playback speed')}
        choices={RATE_CHOICES}
        value={String(preferences.playbackRate)}
        onSelect={(id) => change('playbackRate', { playbackRate: Number(id) })}
        onClose={close}
      />
      <ChoiceSheet
        visible={sheet === 'pause'}
        title={t('Stop listening')}
        choices={PAUSE_CHOICES}
        value={String(preferences.listenPause)}
        onSelect={(id) => change('listenPause', { listenPause: id === 'null' ? null : Number(id) })}
        onClose={close}
      />
    </ScrollScreen>
  );
}
