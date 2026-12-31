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
import { setLayoutMirrored } from '@/lib/text/direction';

const KEY = 'voxa.interface-language.v1';

/** English only when unset. `VOXA_LANGUAGE_MATRIX.md` says when a language may go to the App Store. */
export const INTERFACE_LANGUAGES = availableInterfaceLanguages(process.env.EXPO_PUBLIC_INTERFACE_LANGUAGES);

const onServer = Platform.OS === 'web' && typeof window === 'undefined';

function savedLanguage(): string | null {
  try {
    return Platform.OS === 'web' ? window.localStorage.getItem(KEY) : SecureStore.getItem(KEY);
  } catch {
    return null;
  }
}

function save(language: InterfaceLanguage) {
  try {
    if (Platform.OS === 'web') window.localStorage.setItem(KEY, language);
    else SecureStore.setItem(KEY, language);
  } catch {
    // The app still changes now, and follows the phone's language the next time.
  }
}

/** The phone keeps the layout direction between openings, so a change needs one more start. */
function applyDirection(rtl: boolean) {
  if (Platform.OS === 'web') {
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    return;
  }
  setLayoutMirrored(I18nManager.isRTL);
  if (I18nManager.isRTL === rtl) return;
  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);
  void reloadAppAsync('Layout direction');
}

function start() {
  if (onServer) return;
  const device = getLocales().map(({ languageCode }) => languageCode);
  const language = pickInterfaceLanguage(INTERFACE_LANGUAGES, savedLanguage(), device);
  setInterfaceLanguage(language);
  if (Platform.OS === 'web') document.documentElement.lang = language;
  applyDirection(language === 'ar');
}

export async function changeInterfaceLanguage(language: InterfaceLanguage): Promise<void> {
  save(language);
  if (Platform.OS === 'web') {
    window.location.reload();
    return;
  }
  I18nManager.allowRTL(language === 'ar');
  I18nManager.forceRTL(language === 'ar');
  await reloadAppAsync('Language changed');
}

start();
