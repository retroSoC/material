export type Correction = {
  id: string; revision: number; source: string; suggestion: string; evidence: string;
};

export function parseCorrection(input: unknown): Correction {
  if (!input || typeof input !== 'object') throw new Error('Invalid correction');
  const { id, revision, source, suggestion, evidence } = input as Correction;
  if (typeof id !== 'string' || !/^[a-z][a-z0-9-]{0,119}$/.test(id) ||
      !Number.isSafeInteger(revision) || revision < 1 ||
      typeof suggestion !== 'string' || !suggestion.trim() || suggestion.length > 1200)
    throw new Error('Invalid correction');
  for (const link of [source, evidence]) {
    if (typeof link !== 'string' || link.length > 2048 || !/^https:\/\/\S+$/.test(link))
      throw new Error('Expected a public HTTPS URL');
    const url = new URL(link);
    if (url.username || url.password) throw new Error('Remove credentials');
  }
  return { id, revision, source, suggestion: suggestion.trim(), evidence };
}

export function correctionDraft(c: Correction, preview = false) {
  return [
    '资料纠错 / 資料勘誤 / Correction · ' + c.id + (preview ? ' · PREVIEW' : ' · v' + c.revision),
    '原出处 / 原始出處 / Original source', c.source,
    '建议修改 / 修改建議 / Suggested change', c.suggestion,
    '补充证据 / 補充佐證 / Supporting evidence', c.evidence,
    ...(preview ? [] : ['', '供编辑核对 / 供編輯核對 / For editorial review', JSON.stringify(c)]),
  ].join('\n');
}

// Only classify for review. Never issue an editorial decision or change the archive.
export function triage(input: unknown, current: number, originals: string[], seen: Set<string>) {
  const c = parseCorrection(input);
  if (c.revision !== current || !originals.includes(c.source)) return 'return-for-revision';
  const url = new URL(c.evidence);
  url.hash = '';
  const key = JSON.stringify([c.id, c.revision, c.source, c.suggestion.normalize('NFKC').replace(/\s+/g, ' '), url.href]);
  if (seen.has(key)) return 'duplicate';
  seen.add(key);
  return 'needs-editor';
}
