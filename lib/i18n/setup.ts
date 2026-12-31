/**
 * Picks the app's language before any screen loads. `index.js` imports this first, because labels in
 * constants are translated when their file is read. Changing the language restarts the app.
 */
import { reloadAppAsync } from 'expo';
import { getLocales } from 'expo-localization';
import * as SecureStore from 'expo-secure-store';
import { I18nManager, Platform } from 'react-native';

import { setInterfaceLanguage, type InterfaceLanguage } from '@/lib/i18n/core';
import { availableInterfaceLanguages, pickInterfaceLanguage } from '@/lib/i18n/choose';
import { setTesterForThisOpening, TESTER_LANGUAGES } from '@/lib/languages/testers';
import { setLayoutMirrored } from '@/lib/text/direction';

const KEY = 'voxa.interface-language.v1';
const TRIED_KEY = 'voxa.layout-direction-tried.v1';
const TESTER_KEY = 'voxa.language-tester.v1';

const onServer = Platform.OS === 'web' && typeof window === 'undefined';

function recall(key: string): string | null {
  try {
    return Platform.OS === 'web' ? window.localStorage.getItem(key) : SecureStore.getItem(key);
  } catch {
    return null;
  }
}

function remember(key: string, value: string) {
  try {
    if (Platform.OS === 'web') window.localStorage.setItem(key, value);
    else SecureStore.setItem(key, value);
  } catch {
    // The app still changes now, and follows the phone's language the next time.
  }
}

const tester = !onServer && recall(TESTER_KEY) === 'true';
setTesterForThisOpening(tester);

/** English only when unset. `VOXA_LANGUAGE_MATRIX.md` says when a language may go to the App Store. */
export const INTERFACE_LANGUAGES = availableInterfaceLanguages(
  process.env.EXPO_PUBLIC_INTERFACE_LANGUAGES || (tester ? TESTER_LANGUAGES : undefined),
);

/** The phone keeps the layout direction between openings, so a change needs one more start. */
function applyDirection(rtl: boolean) {
  if (Platform.OS === 'web') {
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    return;
  }
  setLayoutMirrored(I18nManager.isRTL);
  if (I18nManager.isRTL === rtl) {
    remember(TRIED_KEY, '');
    return;
  }
  // One restart is enough. If the phone still refuses, the app opens in the old direction, not in a loop.
  const wanted = rtl ? 'rtl' : 'ltr';
  if (recall(TRIED_KEY) === wanted) return;
  remember(TRIED_KEY, wanted);
  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);
  void reloadAppAsync('Layout direction');
}

function start() {
  if (onServer) return;
  const device = getLocales().map(({ languageCode }) => languageCode);
  const language = pickInterfaceLanguage(INTERFACE_LANGUAGES, recall(KEY), device);
  setInterfaceLanguage(language);
  if (Platform.OS === 'web') document.documentElement.lang = language;
  applyDirection(language === 'ar');
}

export async function changeInterfaceLanguage(language: InterfaceLanguage): Promise<void> {
  remember(KEY, language);
  remember(TRIED_KEY, '');
  if (Platform.OS === 'web') {
    window.location.reload();
    return;
  }
  I18nManager.allowRTL(language === 'ar');
  I18nManager.forceRTL(language === 'ar');
  await reloadAppAsync('Language changed');
}

/** Which languages exist is decided once per opening, so a change restarts the app. */
export async function setLanguageTester(value: boolean): Promise<void> {
  if (value === tester) return;
  remember(TESTER_KEY, String(value));
  // Without a saved answer, restarting would lead straight back here.
  if ((recall(TESTER_KEY) === 'true') !== value) return;
  if (Platform.OS === 'web') window.location.reload();
  else await reloadAppAsync('Languages for testers changed');
}

start();
