/**
 * Asks RevenueCat whether a person has Voxa Plus. Called only once someone passes a free limit, so
 * ordinary practice never waits for it, and there is no copy of the plan here to fall out of date.
 *
 * Secret: REVENUECAT_SECRET_KEY — a RevenueCat API v2 key with `customer_information:customers:read`.
 * Until it is set, everyone is on the free plan.
 */

/** Identifiers, not secrets. The entitlement is `voxa_plus`. */
const PROJECT_ID = "proj93535e0e";
const PLUS_ENTITLEMENT_ID = "entl5652f868ba";
const TIMEOUT_MS = 4_000;

/** `unknown` means RevenueCat could not answer: never tell a paying person they are on the free plan. */
export type PlusStatus = "active" | "inactive" | "unknown";

export const PLUS_CHECK_FAILED_MESSAGE = "We couldn't check your plan just now. Try again in a moment.";

export async function lookupPlus(
  userId: string,
  secretKey: string | undefined,
  fetchFn: typeof fetch = fetch,
  now: number = Date.now(),
): Promise<PlusStatus> {
  const key = secretKey?.trim();
  if (!key) return "inactive";

  try {
    const res = await fetchFn(
      `https://api.revenuecat.com/v2/projects/${PROJECT_ID}/customers/${encodeURIComponent(userId)}`,
      { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(TIMEOUT_MS) },
    );
    // Someone who never opened a build with purchases in it.
    if (res.status === 404) return "inactive";
    if (!res.ok) {
      console.error(JSON.stringify({ event: "plus_lookup_failed", status: res.status }));
      return "unknown";
    }
    const items = (await res.json())?.active_entitlements?.items;
    if (!Array.isArray(items)) return "unknown";
    const active = items.some((item) =>
      item?.entitlement_id === PLUS_ENTITLEMENT_ID && (item.expires_at === null || item.expires_at > now)
    );
    return active ? "active" : "inactive";
  } catch {
    console.error(JSON.stringify({ event: "plus_lookup_failed", status: "network" }));
    return "unknown";
  }
}
