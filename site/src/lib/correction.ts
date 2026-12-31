export type Correction = {
  id: string; design?: string; revision: number; source: string; suggestion: string; evidence: string;
};

export function parseCorrection(input: unknown): Correction {
  if (!input || typeof input !== 'object') throw new Error('Invalid correction');
  const { id, design, revision, source, suggestion, evidence } = input as Correction;
  if (Object.hasOwn(input,'design') && (typeof design!=='string' || design.length>120 ||
      !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(design))) throw Error('Invalid design ID');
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
  return { id, ...(design?{design}:{}), revision, source, suggestion: suggestion.trim(), evidence };
}

export function correctionDraft(c: Correction, preview = false) {
  return [
    'Correction · ' + c.id + (preview ? ' · PREVIEW' : ' · v' + c.revision),
    ...(c.design?['Design instance', c.design]:[]),
    'Original source', c.source,
    'Suggested change', c.suggestion,
    'Supporting evidence', c.evidence,
    ...(preview ? [] : ['', 'For editorial review', JSON.stringify(c)]),
  ].join('\n');
}

// Only classify for review. Never issue an editorial decision or change the archive.
// Resolve the design inside this event. Citations for sibling designs or
// for a different observation of the same design cannot be substituted.
export type CorrectionClaim = {id:string; sources:string[]};
export function triage(input: unknown, current: number, originals: string[], seen: Set<string>,
  claims:readonly CorrectionClaim[]=[]) {
  const c = parseCorrection(input);
  if (c.revision !== current || !originals.includes(c.source)) return 'return-for-revision';
  if(c.design && !claims.some(link=>link.id===c.design && link.sources.includes(c.source)))
    return 'return-for-revision';
  const url = new URL(c.evidence);
  url.hash = '';
  const key = JSON.stringify([c.id, c.design, c.revision, c.source, c.suggestion.normalize('NFKC').replace(/\s+/g, ' '), url.href]);
  if (seen.has(key)) return 'duplicate';
  seen.add(key);
  return 'needs-editor';
}
