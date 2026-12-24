import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { integrate, replayCoverage, replayOnly } from '../tools/workflow/automation-policy';
import { lockFingerprint } from '../tools/workflow/lock-fingerprint';

const canonical = Buffer.from('lockfileVersion: 9\npackages:\n  existing: true\n');
const source = "function demo() {\n    lockSha256: hash(readFileSync('pnpm-lock.yaml')),\n}";
const hash = (b: Buffer) => createHash('sha256').update(b).digest('hex');

describe('reproducible lock evidence', () => {
  it('matches prior LF manifests without ignoring meaningful changes', () => {
    expect(lockFingerprint(canonical)).toBe(hash(canonical));
    const converted = Buffer.from(canonical.toString().replaceAll('\n', '\r\n'));
    expect(hash(converted)).not.toBe(hash(canonical));
    expect(lockFingerprint(converted)).toBe(hash(canonical));
    for (const bad of [Buffer.alloc(0), Buffer.from([0xff]), Buffer.from('a\0b'), Buffer.from('a\rb')]) {
      expect(() => lockFingerprint(bad)).toThrow();
    }
    for (const amended of [' ', '\n', '# changed', '\ufeff']) {
      expect(lockFingerprint(Buffer.from(amended + canonical))).not.toBe(hash(canonical));
    }
  });

  it('replays the actual pinned lockfile through both Git checkout filters', () => {
    const read = (mode: string) => execFileSync('git', ['-c', 'core.autocrlf=' + mode, 'cat-file',
      '--filters', '--path=pnpm-lock.yaml', 'HEAD:pnpm-lock.yaml'], { stdio: 'pipe' });
    const lf = read('false'), win = read('true');
    expect(lockFingerprint(win)).toBe(hash(lf));
    expect(lockFingerprint(lf)).toBe(hash(lf));
  });

  it('allows one specific reversible integration and no neighboring edits', () => {
    const next = integrate(source);
    expect(replayCoverage(source, next, canonical)).toEqual({ normal: true, rollback: true, counterexample: true });
    for (const bad of [source, next + ' ', next.replace('lockFingerprint(', 'hash(')]) {
      expect(() => replayCoverage(source, bad, canonical)).toThrow();
    }
    expect(() => integrate(next)).toThrow();
    expect(() => integrate(source + source)).toThrow();
    expect(() => replayCoverage(source, next, Buffer.alloc(0))).toThrow();
    const f = { filename: 'tools/workflow/replay.ts', status: 'modified' };
    expect(replayOnly([f], 1)).toBe(true);
    expect(replayOnly([{ ...f, filename: 'tools/workflow/authority.ts' }], 1)).toBe(false);
    expect(replayOnly([f, f], 2)).toBe(false);
  });
});
