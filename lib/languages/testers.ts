/**
 * French and Arabic open for testers in the same app that everyone else gets, so a finished build
 * doesn't have to be made again. The server marks a tester in the login (`app_metadata`), which the
 * person can't change themselves. `lib/i18n/setup.ts` reads the last known answer before any screen loads.
 */
export const TESTER_LANGUAGES = 'fr,ar';

const TESTER_SWITCHES: Record<string, string> = {
  FRENCH_ENABLED: 'true',
  ARABIC_ENABLED: 'true',
  COACHING_LANGUAGES: TESTER_LANGUAGES,
};

let tester = false;

export function setTesterForThisOpening(value: boolean): void {
  tester = value;
}

/** What a build sets wins. Dialects that nobody has reviewed stay off for testers too. */
export function withTesterSwitches(name: string, setting: string | undefined): string | undefined {
  return setting || (tester ? TESTER_SWITCHES[name] : undefined);
}

/** Only the exact value the server writes counts. `user_metadata` never does: people can edit it. */
export function isLanguageTester(user: { app_metadata?: Record<string, unknown> } | null | undefined): boolean {
  return user?.app_metadata?.voxa_language_tester === true;
}
