export type StackAnimationPreset =
  | 'default'
  | 'fade'
  | 'fade_from_bottom'
  | 'flip'
  | 'simple_push'
  | 'slide_from_bottom'
  | 'slide_from_right'
  | 'slide_from_left'
  | 'none';

export function stackAnimationForPlatform(
  platformOs: string,
  preset: StackAnimationPreset = 'default',
): StackAnimationPreset {
  if (platformOs === 'ios' || platformOs === 'android') return preset;
  return 'none';
}