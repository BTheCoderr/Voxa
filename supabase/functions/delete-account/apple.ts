/**
 * Disconnects Voxa from a person's Apple account when they delete their Voxa account, which Apple
 * asks of apps that offer Sign in with Apple. Kept free of Deno APIs so it can be unit tested.
 */

export type AppleKeys = {
  teamId: string;
  keyId: string;
  /** Contents of the .p8 key file. Line breaks may arrive as "\n" from a secrets form. */
  privateKey: string;
  /** The iOS bundle ID, which is the client ID for a native sign-in. */
  clientId: string;
};

const APPLE = "https://appleid.apple.com";

function base64Url(data: Uint8Array | string): string {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** The short-lived ES256 token Apple takes as a client secret. */
export async function createClientSecret(keys: AppleKeys, nowSeconds: number): Promise<string> {
  const pem = keys.privateKey.replace(/\\n/g, "\n").replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const header = base64Url(JSON.stringify({ alg: "ES256", kid: keys.keyId, typ: "JWT" }));
  const claims = base64Url(JSON.stringify({
    iss: keys.teamId,
    iat: nowSeconds,
    exp: nowSeconds + 300,
    aud: APPLE,
    sub: keys.clientId,
  }));
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    new TextEncoder().encode(`${header}.${claims}`),
  );
  return `${header}.${claims}.${base64Url(new Uint8Array(signature))}`;
}

/** Trades the one-time code for a refresh token, then revokes it. True once Apple accepts. */
export async function revokeAppleAccess(
  code: string,
  keys: AppleKeys,
  fetchFn: typeof fetch = fetch,
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<boolean> {
  const client = { client_id: keys.clientId, client_secret: await createClientSecret(keys, nowSeconds) };
  const post = (path: string, fields: Record<string, string>) =>
    fetchFn(`${APPLE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ ...client, ...fields }).toString(),
      signal: AbortSignal.timeout(8000),
    });

  const exchanged = await post("/auth/token", { grant_type: "authorization_code", code });
  if (!exchanged.ok) return false;
  const { refresh_token: token } = (await exchanged.json()) as { refresh_token?: string };
  if (!token) return false;
  const revoked = await post("/auth/revoke", { token, token_type_hint: "refresh_token" });
  return revoked.ok;
}
