import AsyncStorage from '@react-native-async-storage/async-storage';

/** Bump the version when a new AI company or a new kind of data is added, or live voice is turned on, so everyone is asked again. */
const AI_CONSENT_KEY = '@voxa/ai-consent/v1/granted';

export const AI_CONSENT_NEEDED_MESSAGE =
  'Voxa needs your permission to share practice with its AI services. You can allow it whenever you’re ready.';

export class AiConsentRequiredError extends Error {
  constructor() {
    super(AI_CONSENT_NEEDED_MESSAGE);
    this.name = 'AiConsentRequiredError';
  }
}

/** Reads storage every time, so withdrawing permission applies to the very next request. */
export async function hasAiConsent(): Promise<boolean> {
  return (await AsyncStorage.getItem(AI_CONSENT_KEY)) === 'true';
}

export async function setAiConsent(granted: boolean): Promise<void> {
  if (granted) await AsyncStorage.setItem(AI_CONSENT_KEY, 'true');
  else await AsyncStorage.removeItem(AI_CONSENT_KEY);
}

/** Every request that carries practice content to an AI company must await this first. */
export async function assertAiConsent(): Promise<void> {
  if (!(await hasAiConsent())) throw new AiConsentRequiredError();
}
