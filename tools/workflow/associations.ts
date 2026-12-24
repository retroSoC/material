// Independent of the migration code and of candidate tests. Check retention
// of existing links, not the editorial validity of new ones.
export const tables = ['entries', 'sources', 'measurements'] as const;
type Table = typeof tables[number];

function links(table: Table, text: string) {
  const ids = new Set<string>();
  const pairs = new Set<string>();
  for (const line of text.trimEnd().split(/\r?\n/)) {
    const row = JSON.parse(line);
    if (typeof row?.id !== 'string' || !row.id.trim() || ids.has(row.id)) {
      throw new Error('Invalid or duplicate row ID.');
    }
    ids.add(row.id);
    const refs = table === 'entries' ? row.preview : row.preview === undefined ? [] : [row.preview];
    if (!Array.isArray(refs)) throw new Error('Invalid preview field.');
    for (const ref of refs) {
      const pair = JSON.stringify([row.id, ref]);
      if (typeof ref !== 'string' || !ref.trim() || pairs.has(pair)) {
        throw new Error('Invalid or duplicate preview reference.');
      }
      pairs.add(pair);
    }
  }
  return pairs;
}

export function compareLinks(table: Table, baseline: string, candidate: string) {
  const expected = links(table, baseline);
  const current = links(table, candidate);
  if (!expected.size) throw new Error('No baseline associations to verify.');
  for (const pair of expected) {
    if (!current.has(pair)) throw new Error('Missing baseline association in ' + table);
  }
  return { table, retained: expected.size, added: current.size - expected.size };
}
