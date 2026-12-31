/**
 * App Store versions before 1.1.0 can't sell Voxa Plus, so the one free practice would leave the people
 * on them with no way to go on. They keep the daily limits they have today. The app says `plusReady`
 * from 1.1.0 on.
 *
 * Someone could leave `plusReady` out on purpose and get those daily limits. They are no more than
 * everyone has today. Set OLD_APPS_DAILY_LIMITS=false once hardly anyone uses an older version.
 */
export function usesOldDailyLimits(
  body: Record<string, unknown>,
  getEnv: (name: string) => string | undefined,
): boolean {
  return body.plusReady !== true && getEnv("OLD_APPS_DAILY_LIMITS")?.trim().toLowerCase() !== "false";
}
