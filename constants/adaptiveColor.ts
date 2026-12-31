import { DynamicColorIOS, Platform } from 'react-native';

/**
 * A color that follows the system appearance on iOS, including inside static style sheets.
 * Android stays light. Typed as a string because navigation options expect one.
 */
export function adaptiveColor(light: string, dark: string): string {
  if (Platform.OS !== 'ios') return light;
  return DynamicColorIOS({ light, dark }) as unknown as string;
}
