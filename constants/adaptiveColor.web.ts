/** react-native-web only passes `var()` through untouched, so the CSS color is its fallback value. */
export function adaptiveColor(light: string, dark: string): string {
  return `var(--voxa-unset, light-dark(${light}, ${dark}))`;
}
