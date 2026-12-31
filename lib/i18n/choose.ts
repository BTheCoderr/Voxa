import type { InterfaceLanguage } from './core.ts';

/** Each name in its own language, so someone can find theirs in an app they can't read. */
export const INTERFACE_LANGUAGE_NAMES: Record<InterfaceLanguage, string> = {
  en: 'English',
  fr: 'Français',
  ar: 'العربية',
};

/** `EXPO_PUBLIC_INTERFACE_LANGUAGES=fr,ar`. English is always there. */
export function availableInterfaceLanguages(setting: string | undefined): InterfaceLanguage[] {
  const wanted = (setting ?? '').split(',').map((code) => code.trim());
  return ['en', ...(['fr', 'ar'] as const).filter((code) => wanted.includes(code))];
}

/** Their own choice first, then the first language on the phone that Voxa has. */
export function pickInterfaceLanguage(
  available: InterfaceLanguage[],
  saved: string | null,
  device: (string | null)[],
): InterfaceLanguage {
  const find = (code: string | null) => available.find((language) => language === code);
  if (find(saved)) return find(saved)!;
  for (const code of device) {
    const match = find(code);
    if (match) return match;
  }
  return 'en';
}
