import assert from 'node:assert/strict';
import test from 'node:test';

test('stripWrappingQuotes removes ASCII and smart double quotes', async () => {
  const { stripWrappingQuotes } = await import('../supabase/functions/ai-chat-coach/envNormalize.ts');
  assert.equal(stripWrappingQuotes('  gsk_x  '), 'gsk_x');
  assert.equal(stripWrappingQuotes('"gsk_x"'), 'gsk_x');
  assert.equal(stripWrappingQuotes('\u201cgsk_x\u201d'), 'gsk_x');
  assert.equal(stripWrappingQuotes("'\tgsk_x\n'"), 'gsk_x');
});

test('normalizeProviderSecret rejects non-ASCII without echoing value', async () => {
  const { normalizeProviderSecret } = await import('../supabase/functions/ai-chat-coach/envNormalize.ts');
  const bad = normalizeProviderSecret(`gsk_\u{1F525}abc`, 'GROQ_API_KEY');
  assert.equal(bad.ok, false);
  assert.equal(bad.reason, 'invalid_header_chars');
  assert.equal(bad.diagnostics?.hadNonAscii, true);
});

test('normalizeProviderSecret fixes common copy-paste whitespace and BOM flags', async () => {
  const { normalizeProviderSecret } = await import('../supabase/functions/ai-chat-coach/envNormalize.ts');
  const raw = `\uFEFF  "gsk_test_123"  `;
  const result = normalizeProviderSecret(raw, 'GROQ_API_KEY');
  assert.equal(result.ok, true);
  assert.equal(result.value, 'gsk_test_123');
  assert.equal(result.diagnostics?.hadUtf8Bom, true);
  assert.equal(result.diagnostics?.hadWrappingQuotes, true);
  assert.equal(result.diagnostics?.hadLeadingOrTrailingWhitespace, true);
});

test('buildGroqAuthorizationHeader produces valid Fetch Headers (ByteString)', async () => {
  const { buildGroqAuthorizationHeader } = await import('../supabase/functions/ai-chat-coach/envNormalize.ts');
  const headers = buildGroqAuthorizationHeader('gsk_synthetic_key_for_test');
  assert.ok(() => new Headers(headers));
  assert.match(headers.Authorization, /^Bearer gsk_/);
});

test('smart-quoted Groq key would fail fetch without normalization', async () => {
  const key = `\u201cgsk_only_ascii_inside\u201d`;
  assert.throws(
    () => new Headers({ Authorization: `Bearer ${key}` }),
    /ByteString|Invalid character/,
  );
});

test('providerSecretHealth reports malformed without leaking secret shape', async () => {
  const { providerSecretHealth } = await import('../supabase/functions/ai-chat-coach/envNormalize.ts');
  assert.equal(providerSecretHealth(undefined), 'missing');
  assert.equal(providerSecretHealth(`\u201cgsk_ok\u201d`), 'ok');
  assert.equal(providerSecretHealth('gsk_\u{1F525}'), 'malformed');
});

test('classifyProviderFailure buckets ByteString and malformed secrets', async () => {
  const { classifyProviderFailure } = await import(
    '../supabase/functions/ai-chat-coach/providerErrors.ts'
  );
  assert.equal(
    classifyProviderFailure(new Error('Failed to construct Request: headers of RequestInit is not a valid ByteString.')),
    'invalid_fetch_headers',
  );
  assert.equal(
    classifyProviderFailure(new Error('Malformed GROQ_API_KEY: value contains characters invalid for HTTP headers')),
    'malformed_provider_secret',
  );
});

test('shouldFallbackToSecondary treats ByteString and Malformed key errors as retriable', async () => {
  const { shouldFallbackToSecondary } = await import(
    '../supabase/functions/ai-chat-coach/providerErrors.ts'
  );
  assert.equal(
    shouldFallbackToSecondary(new Error('Failed to construct Request: headers of RequestInit is not a valid ByteString.')),
    true,
  );
  assert.equal(
    shouldFallbackToSecondary(new Error('Malformed GROQ_API_KEY: value contains characters invalid for HTTP headers')),
    true,
  );
  assert.equal(shouldFallbackToSecondary(new Error('Groq error 401: unauthorized')), true);
  assert.equal(
    shouldFallbackToSecondary(new Error('Malformed GEMINI_API_KEY: value contains characters invalid for HTTP headers')),
    true,
  );
  assert.equal(shouldFallbackToSecondary(new Error('validation failed')), false);
});