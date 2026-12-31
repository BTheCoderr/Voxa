import { requireOptionalNativeModule } from 'expo';
import type { ExpoSpeechRecognitionModuleType } from 'expo-speech-recognition/build/ExpoSpeechRecognitionModule.types';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { trackEvent } from '@/lib/analytics/track';
import { joinTranscript, pickSpeechLocale } from '@/lib/speech/transcript';
import { stopTtsPlayback } from '@/lib/tts/elevenLabsTts';
import { t } from '../i18n/core.ts';
import { startTimer, type Timer } from '@/lib/perf/perf';

/** Time to begin speaking before Voxa stops by itself. */
const FIRST_WORD_MS = 10_000;
const LONGEST_MS = 3 * 60_000;

const KEYBOARD_HINT = t('You can still use the microphone key on your keyboard.');
const PROBLEMS: Record<string, string> = {
  'not-allowed': `${t('Allow the microphone and speech recognition for Voxa in your phone’s Settings.')} ${KEYBOARD_HINT}`,
  'language-not-supported': `${t('Your phone can’t write down this language on its own yet.')} ${KEYBOARD_HINT}`,
  'service-not-allowed': `${t('Your phone can’t write down this language on its own yet.')} ${KEYBOARD_HINT}`,
  'no-speech': t('No words came through. Try again, a little closer to the phone.'),
  'speech-timeout': t('No words came through. Try again, a little closer to the phone.'),
};

let speechModule: ExpoSpeechRecognitionModuleType | null | undefined;

/** Null on the web, in builds without the module, and on phones that would have to send audio away. */
function getSpeechModule(): ExpoSpeechRecognitionModuleType | null {
  if (speechModule !== undefined) return speechModule;
  try {
    const found =
      Platform.OS === 'web' || process.env.EXPO_PUBLIC_SPEECH_INPUT === '0'
        ? null
        : requireOptionalNativeModule<ExpoSpeechRecognitionModuleType>('ExpoSpeechRecognition');
    speechModule = found?.supportsOnDeviceRecognition() ? found : null;
  } catch {
    speechModule = null;
  }
  return speechModule;
}

/** The phone has one microphone, so starting to listen in one place stops the other. */
let stopOther: (() => void) | null = null;

export type Dictation = {
  /** False where the phone can't do this by itself, so the control can stay hidden. */
  available: boolean;
  listening: boolean;
  heard: string;
  error: string | null;
  start: () => Promise<void>;
  /** Finish now and keep what was heard. */
  finish: () => void;
  /** Stop and forget what was heard. */
  cancel: () => void;
};

/**
 * Turns speech into text on the phone. The recording is never saved and never leaves the phone.
 * `onDone` gets the words, which the learner can still change before anything is sent.
 */
export function useDictation({
  locale,
  pauseSeconds,
  onDone,
}: {
  locale: string | null;
  /** Null: only stops when the learner says so. */
  pauseSeconds: number | null;
  onDone: (text: string) => void;
}): Dictation {
  const speech = getSpeechModule();
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState('');
  const [error, setError] = useState<string | null>(null);
  const session = useRef<{ finals: string; text: string; stopping?: Timer; stop: () => void; cleanUp: () => void } | null>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  const close = useCallback((keep: boolean) => {
    const ended = session.current;
    if (!ended) return;
    session.current = null;
    stopOther = null;
    ended.cleanUp();
    if (keep) ended.stopping?.end(true);
    setListening(false);
    if (keep && ended.text) done.current(ended.text);
  }, []);

  const start = useCallback(async () => {
    if (!speech || !locale || session.current) return;
    stopOther?.();
    setError(null);
    setHeard('');
    try {
      await stopTtsPlayback();
      if (!(await speech.requestPermissionsAsync()).granted) {
        setError(PROBLEMS['not-allowed']!);
        return;
      }
      const known = await speech.getSupportedLocales({}).catch(() => ({ locales: [], installedLocales: [] }));
      const lang =
        (known.installedLocales.length ? pickSpeechLocale(locale, known.installedLocales) : null) ??
        pickSpeechLocale(locale, known.locales);
      if (!lang) {
        setError(PROBLEMS['language-not-supported']!);
        trackEvent('dictation_failed', { reason: 'language-not-supported', locale });
        return;
      }

      const opening = startTimer('dictation_start', { locale: lang });
      // How long the phone takes to finish the words after the microphone is told to stop.
      const stop = () => {
        const current = session.current;
        if (current) current.stopping ??= startTimer('dictation_finish', { locale: lang });
        speech.stop();
      };
      let silence: ReturnType<typeof setTimeout> | undefined;
      const waitFor = (ms: number | null) => {
        clearTimeout(silence);
        if (ms !== null) silence = setTimeout(stop, ms);
      };
      const longest = setTimeout(stop, LONGEST_MS);
      const listeners = [
        speech.addListener('start', () => opening.end(true)),
        speech.addListener('result', ({ isFinal, results }) => {
          const current = session.current;
          if (!current) return;
          current.text = joinTranscript(current.finals, results[0]?.transcript ?? '');
          if (isFinal) current.finals = current.text;
          setHeard(current.text);
          waitFor(pauseSeconds === null ? null : pauseSeconds * 1000);
        }),
        speech.addListener('error', ({ error }) => {
          // Permission was just given, so this is how iPhones say they can't do this language offline.
          const code = error === 'not-allowed' ? 'language-not-supported' : error;
          opening.end(false, {}, code.replaceAll('-', '_'));
          session.current?.stopping?.end(false, {}, code.replaceAll('-', '_'));
          const nothingHeard = !session.current?.text;
          if (nothingHeard && code !== 'aborted') {
            setError(PROBLEMS[code] ?? `${t('Speech to text stopped. Try again.')} ${KEYBOARD_HINT}`);
          }
          trackEvent('dictation_failed', { reason: code, locale });
          close(true);
        }),
        speech.addListener('end', () => close(true)),
      ];
      session.current = {
        finals: '',
        text: '',
        stop,
        cleanUp: () => {
          clearTimeout(silence);
          clearTimeout(longest);
          listeners.forEach((listener) => listener.remove());
        },
      };
      stopOther = () => {
        close(false);
        speech.abort();
      };
      setListening(true);
      waitFor(pauseSeconds === null ? null : FIRST_WORD_MS);
      speech.start({
        lang,
        interimResults: true,
        continuous: true,
        requiresOnDeviceRecognition: true,
        addsPunctuation: true,
      });
      trackEvent('dictation_started', { locale: lang });
    } catch {
      close(false);
      setError(`${t('Speech to text didn’t start. Try again.')} ${KEYBOARD_HINT}`);
    }
  }, [close, locale, pauseSeconds, speech]);

  const finish = useCallback(() => {
    if (session.current) session.current.stop();
    else speech?.stop();
    // The phone confirms with an `end` event. If it doesn't, what was heard is still kept.
    const asked = session.current;
    setTimeout(() => {
      if (!asked || session.current !== asked) return;
      asked.stopping?.end(false, {}, 'no_answer');
      close(true);
    }, 1_500);
  }, [close, speech]);

  const cancel = useCallback(() => {
    close(false);
    setHeard('');
    speech?.abort();
  }, [close, speech]);

  useEffect(
    () => () => {
      if (!session.current) return;
      close(false);
      getSpeechModule()?.abort();
    },
    [close],
  );

  return { available: Boolean(speech && locale), listening, heard, error, start, finish, cancel };
}
