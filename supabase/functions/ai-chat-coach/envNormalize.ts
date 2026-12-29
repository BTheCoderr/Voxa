/**
 * Normalize provider secrets from Supabase/Deno.env without logging values.
 * HTTP header values must be ByteStrings (Latin-1); non-ASCII breaks `fetch()`.
 */

const OPENING_QUOTES = new Set(['"', "'", "`", "\u2018", "\u2019", "\u201c", "\u201d"]);
const CLOSING_QUOTES = new Set(['"', "'", "`", "\u2018", "\u2019", "\u201c", "\u201d"]);

export type NormalizeSecretResult =
  | { ok: true; value: string }
  | { ok: false; reason: "missing" | "empty" | "invalid_header_chars" | "invalid_model_chars" };

/** Visible diagnostics only — never includes the secret. */
export type SecretDiagnostics = {
  hadLeadingOrTrailingWhitespace: boolean;
  hadUtf8Bom: boolean;
  hadWrappingQuotes: boolean;
  hadNonAscii: boolean;
  lengthAfterNormalize: number;
};

function charDiagnostics(raw: string, normalized: string): Omit<SecretDiagnostics, "lengthAfterNormalize"> {
  return {
    hadLeadingOrTrailingWhitespace: raw !== raw.trim(),
    hadUtf8Bom: raw.includes("\uFEFF"),
    hadWrappingQuotes: stripWrappingQuotes(raw.trim().replace(/^\uFEFF/, "")) !== raw.trim().replace(/^\uFEFF/, ""),
    hadNonAscii: [...normalized].some((c) => c.charCodeAt(0) > 0xff),
  };
}

export function stripWrappingQuotes(input: string): string {
  let value = input;
  for (;;) {
    const trimmed = value.trim();
    if (trimmed.length < 2) return trimmed;
    const open = trimmed[0]!;
    const close = trimmed[trimmed.length - 1]!;
    if (OPENING_QUOTES.has(open) && CLOSING_QUOTES.has(close)) {
      value = trimmed.slice(1, -1);
      continue;
    }
    return trimmed;
  }
}

/** Validates a value is safe for `fetch` header fields (ByteString / Latin-1). */
export function isValidHttpHeaderValue(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code > 0xff) return false;
    if (code === 0x0 || code === 0x0a || code === 0x0d) return false;
  }
  return value.length > 0;
}

/** Provider model ids: ASCII letters, digits, dot, underscore, hyphen, colon, slash. */
export function isValidModelId(value: string): boolean {
  if (!value.length || value.length > 128) return false;
  return /^[\x21-\x7E]+$/.test(value) && !/[\s"'`]/.test(value);
}

export function normalizeProviderSecret(
  raw: string | undefined,
  label: string,
): NormalizeSecretResult & { diagnostics?: SecretDiagnostics } {
  if (raw === undefined || raw === null) {
    return { ok: false, reason: "missing" };
  }
  let value = raw.replace(/^\uFEFF/, "").trim();
  const hadQuotes = stripWrappingQuotes(value) !== value;
  value = stripWrappingQuotes(value);
  if (!value) {
    return {
      ok: false,
      reason: "empty",
      diagnostics: { ...charDiagnostics(raw, value), lengthAfterNormalize: 0 },
    };
  }
  if (!isValidHttpHeaderValue(value)) {
    return {
      ok: false,
      reason: "invalid_header_chars",
      diagnostics: {
        ...charDiagnostics(raw, value),
        lengthAfterNormalize: value.length,
      },
    };
  }
  return {
    ok: true,
    value,
    diagnostics: {
      hadLeadingOrTrailingWhitespace: raw !== raw.trim(),
      hadUtf8Bom: raw.includes("\uFEFF"),
      hadWrappingQuotes: hadQuotes,
      hadNonAscii: false,
      lengthAfterNormalize: value.length,
    },
  };
}

export function normalizeModelId(raw: string | undefined, fallback: string): string {
  const trimmed = raw?.trim();
  if (!trimmed) return fallback;
  const unquoted = stripWrappingQuotes(trimmed.replace(/^\uFEFF/, ""));
  if (isValidModelId(unquoted)) return unquoted;
  throw new Error("Malformed provider model env: invalid characters");
}

export function normalizeProviderSecretOrThrow(raw: string | undefined, envName: string): string {
  const result = normalizeProviderSecret(raw, envName);
  if (result.ok) return result.value;
  if (result.reason === "missing") throw new Error(`Missing ${envName}`);
  if (result.reason === "empty") throw new Error(`Empty ${envName} after normalization`);
  throw new Error(`Malformed ${envName}: value contains characters invalid for HTTP headers`);
}

/** Safe health signal for GET ?health=1 — never returns the secret. */
export function providerSecretHealth(
  raw: string | undefined,
): "missing" | "empty" | "malformed" | "ok" {
  const result = normalizeProviderSecret(raw, "provider_secret");
  if (!result.ok) {
    if (result.reason === "missing") return "missing";
    if (result.reason === "empty") return "empty";
    return "malformed";
  }
  return "ok";
}

export function diagnosticsFlags(
  raw: string | undefined,
): Pick<SecretDiagnostics, "hadUtf8Bom" | "hadWrappingQuotes" | "hadLeadingOrTrailingWhitespace" | "hadNonAscii"> | null {
  const result = normalizeProviderSecret(raw, "provider_secret");
  if (!result.diagnostics) return null;
  const d = result.diagnostics;
  return {
    hadUtf8Bom: d.hadUtf8Bom,
    hadWrappingQuotes: d.hadWrappingQuotes,
    hadLeadingOrTrailingWhitespace: d.hadLeadingOrTrailingWhitespace,
    hadNonAscii: d.hadNonAscii,
  };
}

export function buildGroqAuthorizationHeader(apiKey: string): Record<string, string> {
  const normalized = normalizeProviderSecretOrThrow(apiKey, "GROQ_API_KEY");
  const authorization = `Bearer ${normalized}`;
  if (!isValidHttpHeaderValue(authorization)) {
    throw new Error("Malformed GROQ_API_KEY: Authorization header would be invalid");
  }
  return {
    Authorization: authorization,
    "Content-Type": "application/json",
  };
}