/** Whether the client may automatically retry a coach request (not quotas or auth). */
export function shouldRetryCoachRequest(status: number, code?: string): boolean {
  if (code === 'usage_quota_error' || code === 'ai_daily_limit' || code === 'invalid_payload' || code === 'invalid_body') {
    return false;
  }
  if (status === 401 || status === 403 || status === 429) return false;
  if (code === 'provider_error') return true;
  return status === 502 || status === 503 || status === 504;
}

export function coachRetryDelayMs(attempt: number): number {
  return attempt === 1 ? 700 : 1500;
}

export async function waitForCoachRetry(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}