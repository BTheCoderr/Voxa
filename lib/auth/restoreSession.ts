export type RestoredSession<S> = {
  session: S | null;
  /** A saved login exists but could not be confirmed yet, usually because the phone is offline. */
  reconnecting: boolean;
};

type SessionResult<S> = { data: { session: S | null }; error?: { name?: string } | null };

/**
 * Reads the saved login without holding up launch. With an expired login and no connection,
 * `getSession` keeps retrying for close to a minute, so past `timeoutMs` the app opens as
 * "reconnecting" and is updated again when the check finishes. Returns a cancel function.
 */
export function restoreSession<S>(
  getSession: () => Promise<SessionResult<S>>,
  onUpdate: (restored: RestoredSession<S>) => void,
  timeoutMs = 4_000,
): () => void {
  let active = true;
  const timer = setTimeout(() => {
    if (active) onUpdate({ session: null, reconnecting: true });
  }, timeoutMs);

  const finish = (restored: RestoredSession<S>) => {
    clearTimeout(timer);
    if (active) onUpdate(restored);
  };

  getSession().then(
    ({ data, error }) =>
      finish({
        session: data.session,
        reconnecting: !data.session && error?.name === 'AuthRetryableFetchError',
      }),
    () => finish({ session: null, reconnecting: false }),
  );

  return () => {
    active = false;
    clearTimeout(timer);
  };
}
