import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { ChoiceSheet } from '@/components/ui/ChoiceSheet';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { ScrollScreen } from '@/components/ui/ScrollScreen';
import { SettingRow } from '@/components/ui/SettingRow';
import { TextLink } from '@/components/ui/TextLink';
import { VoxaSwitch } from '@/components/ui/VoxaSwitch';
import { VoxaText } from '@/components/ui/VoxaText';
import { COACH_MODES, getCoachMode, type CoachModeId } from '@/constants/coachModes';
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

const AUTOMATIC = 'automatic';
const MODE_CHOICES = [
  { id: AUTOMATIC, label: 'Match the scenario', hint: 'Voxa’s usual balance of talk and corrections' },
  ...COACH_MODES.map(({ hint, id, label }) => ({ id, label, hint })),
];
const STYLE_CHOICES = [
  { id: AUTOMATIC, label: 'Match the scenario' },
  { id: 'formal', label: 'Formal', hint: 'Work, officials and people you don’t know' },
  { id: 'casual', label: 'Casual', hint: 'Friends and relaxed talk' },
];
const RATE_LABELS: Record<number, string> = { 0.75: 'Slower', 1: 'Normal', 1.25: 'Faster' };
const RATE_CHOICES = PLAYBACK_RATES.map((rate) => ({ id: String(rate), label: RATE_LABELS[rate]! }));
const pauseLabel = (pause: number | null) =>
  pause === null ? 'Only when I tap Done' : `After ${pause} quiet seconds`;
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
    <ScrollScreen title="Coach settings" intro="Choose how Voxa explains, listens and speaks.">
      <View>
        {AVAILABLE_COACHING_LANGUAGES.length > 1 ? (
          <SettingRow
            icon="language-outline"
            label="Explanations in"
            value={AVAILABLE_COACHING_LANGUAGES.find(({ code }) => code === preferences.coachingLanguage)?.label}
            onPress={() => setSheet('coaching')}
          />
        ) : null}
        {dialects.length > 1 ? (
          <SettingRow
            icon="map-outline"
            label={`Kind of ${track.languageName}`}
            value={dialects.find(({ id }) => id === dialect)?.label}
            onPress={() => setSheet('dialect')}
          />
        ) : null}
        <SettingRow
          icon="person-outline"
          label="Coaching style"
          value={getCoachMode(preferences.coachMode)?.label ?? MODE_CHOICES[0]!.label}
          onPress={() => setSheet('mode')}
        />
        <SettingRow
          icon="chatbox-ellipses-outline"
          label="Formal or casual"
          value={STYLE_CHOICES.find(({ id }) => id === (preferences.style ?? AUTOMATIC))?.label}
          onPress={() => setSheet('style')}
        />
        <SettingRow
          icon="speedometer-outline"
          label="Playback speed"
          value={RATE_LABELS[preferences.playbackRate]}
          onPress={() => setSheet('rate')}
        />
        <SettingRow
          icon="mic-outline"
          label="Stop listening"
          value={pauseLabel(preferences.listenPause)}
          onPress={() => setSheet('pause')}
        />
        <SettingRow
          icon="bulb-outline"
          label="Suggest my next line"
          value="Two ideas after each reply. You can change them before sending."
          accessory={
            <VoxaSwitch
              label="Suggest my next line"
              value={preferences.suggestReplies}
              onChange={(suggestReplies) => change('suggestReplies', { suggestReplies })}
            />
          }
        />
        {track.romanization ? (
          <SettingRow
            icon="text-outline"
            label={track.romanization.label}
            value={`Shows how each ${track.languageName} reply is read.`}
            accessory={
              <VoxaSwitch
                label={track.romanization.label}
                value={preferences.romanization}
                onChange={(romanization) => change('romanization', { romanization })}
              />
            }
          />
        ) : null}
        {track.id === 'arabic' ? (
          <SettingRow
            icon="ellipsis-horizontal-outline"
            label="Vowel marks"
            value="Adds the short vowels that Arabic usually leaves out."
            accessory={
              <VoxaSwitch
                label="Vowel marks"
                value={preferences.vowelMarks}
                onChange={(vowelMarks) => change('vowelMarks', { vowelMarks })}
              />
            }
          />
        ) : null}
        <SettingRow
          icon="book-outline"
          label="Remember my practice"
          value="Tells the coach what you’re working on, so practice builds on itself."
          accessory={
            <VoxaSwitch
              label="Remember my practice"
              value={preferences.remember}
              onChange={(remember) => change('remember', { remember })}
            />
          }
        />
      </View>

      {preferences.remember ? (
        <GlassPanel>
          <VoxaText variant="lead">What the coach is told</VoxaText>
          <VoxaText variant="body">
            {notes || 'Nothing yet. Finish a practice or save a phrase, and a short note appears here.'}
          </VoxaText>
          <VoxaText variant="caption">Your earlier conversations are never part of this note.</VoxaText>
          <TextLink
            label={forgotten ? 'Forgotten' : 'Forget the questions it already asked'}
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
        title="Explanations in"
        choices={AVAILABLE_COACHING_LANGUAGES.map(({ code, label }) => ({ id: code, label }))}
        value={preferences.coachingLanguage}
        onSelect={(coachingLanguage) => change('coachingLanguage', { coachingLanguage })}
        onClose={close}
      />
      <ChoiceSheet<DialectId>
        visible={sheet === 'dialect'}
        title={`Kind of ${track.languageName}`}
        choices={dialects.map(({ hint, id, label }) => ({ id, label, hint }))}
        value={dialect ?? dialects[0]?.id ?? 'france'}
        onSelect={(id) => change('dialects', { dialects: { ...preferences.dialects, [language]: id } })}
        onClose={close}
      />
      <ChoiceSheet
        visible={sheet === 'mode'}
        title="Coaching style"
        choices={MODE_CHOICES}
        value={preferences.coachMode ?? AUTOMATIC}
        onSelect={(id) => change('coachMode', { coachMode: id === AUTOMATIC ? null : (id as CoachModeId) })}
        onClose={close}
      />
      <ChoiceSheet
        visible={sheet === 'style'}
        title="Formal or casual"
        choices={STYLE_CHOICES}
        value={preferences.style ?? AUTOMATIC}
        onSelect={(id) => change('style', { style: id === AUTOMATIC ? null : (id as 'formal' | 'casual') })}
        onClose={close}
      />
      <ChoiceSheet
        visible={sheet === 'rate'}
        title="Playback speed"
        choices={RATE_CHOICES}
        value={String(preferences.playbackRate)}
        onSelect={(id) => change('playbackRate', { playbackRate: Number(id) })}
        onClose={close}
      />
      <ChoiceSheet
        visible={sheet === 'pause'}
        title="Stop listening"
        choices={PAUSE_CHOICES}
        value={String(preferences.listenPause)}
        onSelect={(id) => change('listenPause', { listenPause: id === 'null' ? null : Number(id) })}
        onClose={close}
      />
    </ScrollScreen>
  );
}
