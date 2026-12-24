import { createHash } from 'node:crypto';

// A clean checkout can have Git's LF or CRLF working-tree representation.
// Preserve all other text, including whitespace and a possible BOM.
export function lockFingerprint(bytes: Buffer) {
  const content = new TextDecoder('utf8', { fatal: true, ignoreBOM: true }).decode(bytes);
  if (!content.trim() || /\0|\r(?!\n)/.test(content)) throw new Error('Invalid lockfile bytes');
  return createHash('sha256').update(content.replaceAll('\r\n', '\n')).digest('hex');
}
