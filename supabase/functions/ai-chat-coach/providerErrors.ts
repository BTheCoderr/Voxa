/** Whether primary provider failure should trigger secondary (Gemini/Groq) — no user content. */
export function shouldFallbackToSecondary(e: unknown): boolean {
  if (isRetriableProviderError(e)) return true;
  if (e instanceof SyntaxError) return true;
  const msg = e instanceof Error ? e.message : String(e);
  if (/missing reply|invalid json|unexpected token|empty content|json\.parse|malformed/i.test(msg)) {
    return true;
  }
  if (/valid ByteString|Failed to construct Request|headers of RequestInit/i.test(msg)) {
    return true;
  }
  if (/Malformed (GROQ_API_KEY|GEMINI_API_KEY|model id)/i.test(msg)) {
    return true;
  }
  return false;
}

/** Log-safe bucket for provider failures (no user content, no secrets). */
export function classifyProviderFailure(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/Malformed GROQ_API_KEY|Malformed GEMINI_API_KEY|invalid for HTTP headers|Authorization header would be invalid/i.test(msg)) {
    return "malformed_provider_secret";
  }
  if (/valid ByteString|Failed to construct Request|headers of RequestInit/i.test(msg)) {
    return "invalid_fetch_headers";
  }
  if (/Malformed provider model/i.test(msg)) return "malformed_model_env";
  if (/timeout|timed out|abort/i.test(msg)) return "timeout";
  if (/Groq error|Gemini error/i.test(msg)) return "upstream_http";
  if (/Missing GROQ|Missing GEMINI|misconfiguration/i.test(msg)) return "misconfiguration";
  if (/missing reply|invalid json|json\.parse/i.test(msg)) return "malformed_model_output";
  return "unknown";
}

export function isRetriableProviderError(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e);
  if (/timeout|timed out|abort/i.test(msg)) return true;
  if (/\berror (401|403|429|500|502|503|504)\b/i.test(msg)) return true;
  if (/fetch failed|network|econnreset|enotfound|socket hang up/i.test(msg)) return true;
  if (/invalid api key|invalid_api_key|unauthorized|authentication/i.test(msg)) return true;
  if (/rate.?limit|overloaded|unavailable|resource.?exhausted/i.test(msg)) return true;
  return false;
}