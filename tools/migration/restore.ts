import { digest, expected, type Note, type RecordRow } from './parse';

function table(...cells: string[]) {
  return '| ' + cells.join(' | ') + ' |';
}

function format(row: RecordRow | Note) {
  if ('text' in row) return row.text;
  switch (row.kind) {
    case 'account':
      return table(row.label, row.region, row.role, row.evidence);
    case 'milestone':
      return table(row.date.raw, row.summary, row.region, row.citation);
    case 'metric':
      return table(row.date.raw, row.subject, row.value, row.citation);
    case 'detail': {
      const tags = row.categories.map((tag) => '[' + tag + ']').join(' ');
      return [
        `- **日期**：${row.date.raw} ｜ **分类**：${tags} ｜ **作者/机构**：${row.author}`,
        '  - **来源**：' + row.citation,
        '  - **要点**：' + row.summary,
      ].join('\n');
    }
    case 'tapeout': {
      const deadline =
        row.status === 'cancelled'
          ? 'Cancelled'
          : row.status === 'open'
            ? `开放中（${row.deadline} 截止）`
            : (row.deadline ?? '—');
      const count = row.designs === null ? '—' : String(row.designs) + (row.starred ? ' *' : '');
      return table(row.name, deadline, row.host ?? '—', count);
    }
  }
}

// Read only the serialized records and context. There is deliberately no
// input-Markdown fallback. Each of the five record types must be invertible.
export function restoreSource(files: Record<string, string>) {
  const spans = [...Object.keys(expected), 'context'].flatMap((kind) =>
    files['data/library/' + kind + '.jsonl']
      .trimEnd()
      .split('\n')
      .map((line) => JSON.parse(line) as RecordRow | Note),
  );
  return spans
    .sort((a, b) => a.start - b.start)
    .map((span) => {
      const text = format(span);
      if (digest(text) !== span.hash) throw new Error('lossy import at info.md:' + span.start);
      return text + '\n';
    })
    .join('');
}
