/** HTTP header values must be ByteStrings (Latin-1). Non-ASCII throws in `fetch()`. */

export function stripHeaderDecorations(raw: string): string {
  let value = raw.replace(/^\uFEFF/, '').trim();
  const quotes = new Set(['"', "'", '`', '\u2018', '\u2019', '\u201c', '\u201d']);
  for (;;) {
    if (value.length < 2) return value.trim();
    const open = value[0]!;
    const close = value[value.length - 1]!;
    if (quotes.has(open) && quotes.has(close)) {
      value = value.slice(1, -1).trim();
      continue;
    }
    return value;
  }
}

export function isLatin1HeaderValue(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code > 0xff || code === 0x0 || code === 0x0a || code === 0x0d) return false;
  }
  return value.length > 0;
}

export function latin1HeaderValue(raw: string, label: string): string {
  const value = stripHeaderDecorations(raw);
  if (!isLatin1HeaderValue(value)) {
    throw new Error(`${label} contains characters that cannot be sent as an HTTP header.`);
  }
  return value;
}