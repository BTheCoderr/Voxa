/** Normalizes expo-notifications permission payloads across SDK releases. */
export function isNotificationPermissionGranted(response: unknown): boolean {
  if (!response || typeof response !== 'object') return false;
  const grant = response as { granted?: boolean; status?: string };
  if (grant.granted === true) return true;
  return grant.status === 'granted';
}