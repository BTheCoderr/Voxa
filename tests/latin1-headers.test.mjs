import assert from 'node:assert/strict';
import test from 'node:test';

import { latin1HeaderValue, stripHeaderDecorations } from '../lib/http/latin1Headers.ts';

test('latin1HeaderValue strips BOM and wrapping quotes', () => {
  assert.equal(latin1HeaderValue('\uFEFF "eyJhbGciOi" ', 'token'), 'eyJhbGciOi');
  assert.equal(stripHeaderDecorations('\u201cgsk_x\u201d'), 'gsk_x');
});

test('latin1HeaderValue rejects emoji without echoing the value', () => {
  assert.throws(() => latin1HeaderValue('gsk_\u{1F525}', 'GROQ_API_KEY'), /HTTP header/);
});