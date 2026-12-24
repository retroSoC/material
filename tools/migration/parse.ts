import { createHash } from 'node:crypto';
import { readDate, type DateField } from './dates';

export const snapshot = '03a75fb064c1c16e3e2742dae312a9eb259a7af11ccbb09ced5b9ea5f642cad6';
export const expected = { milestone: 79, metric: 33, tapeout: 33, detail: 451, account: 119 };
export type Kind = keyof typeof expected;
export const digest = (value: string) => createHash('sha256').update(value).digest('hex');
export const normalize = (value: string) => value.replaceAll('\r\n', '\n');

export function sourceKey(raw: string) {
  const url = new URL(raw);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('unsafe citation');
  const host = url.hostname.toLowerCase();
  const post = url.pathname.match(/^\/[^/]+\/status\/(\d+)\/?$/);
  if (post && /^(?:www\.)?(?:twitter|x)\.com$/.test(host)) return 'x:' + post[1];
  const activity = url.pathname.match(/-activity-(\d+)(?:-|\/|$)/);
  if (activity && /(^|\.)linkedin\.com$/.test(host)) return 'linkedin:' + activity[1];
  if (host === 'www.tinytapeout.com') url.hostname = 'tinytapeout.com';
  for (const key of [...url.searchParams.keys()]) if (key.startsWith('utm_')) url.searchParams.delete(key);
  // Preserve titles, query parameters, case and balanced parentheses in paths.
  return url.href;
}

export function citations(raw: string) {
  return raw.split(/\s+／\s+/).map((part) => {
    const match = part.match(/https?:\/\/[^\s]+/);
    if (!match) throw new Error('missing citation in ' + part);
    let url = match[0];
    if (part.slice(0, match.index).endsWith('](') && url.endsWith(')')) url = url.slice(0, -1);
    const key = sourceKey(url);
    return { id: 'src-' + digest(key).slice(0, 16), url, key };
  });
}

type Dated = { date: DateField; citation: string };
export type Payload =
  | ({ kind: 'milestone'; summary: string; region: string } & Dated)
  | ({ kind: 'metric'; subject: string; value: string; claims: string[] } & Dated)
  | ({
      kind: 'detail';
      categories: string[];
      author: string;
      summary: string;
      period: string;
      continent: string;
      region: string | null;
    } & Dated)
  | {
      kind: 'account';
      label: string;
      handles: string[];
      region: string;
      role: string;
      evidence: string;
      continent: string;
    }
  | {
      kind: 'tapeout';
      name: string;
      deadline: string | null;
      status: 'cancelled' | 'open' | 'undated' | 'deadline-listed';
      host: string | null;
      designs: number | null;
      starred: boolean;
      asOf: string;
      inheritedFrom: number;
      citation: string;
    };
type Origin = { start: number; end: number; hash: string; headings: number[] };
export type RecordRow = Origin & Payload & { id: string; sources: string[] };
export type SourceRow = {
  id: string;
  key: string;
  channel: 'x' | 'linkedin' | 'web';
  urls: string[];
  records: string[];
};
export type Note = Origin & {
  kind:
    | 'heading'
    | 'blank'
    | 'divider'
    | 'columns'
    | 'heat'
    | 'method'
    | 'guidance'
    | 'regional'
    | 'correction'
    | 'appendix';
  text: string;
  cells?: Record<string, string>;
};
type Table = Kind | 'heat';
const headers: Record<string, Table> = {
  日期: 'milestone',
  时间: 'metric',
  批次: 'tapeout',
  年份: 'heat',
  '账号/机构': 'account',
  '人物/机构': 'account',
};

function parseRun(
  [name, deadline, host, value]: string[],
  context?: { citation: string; asOf: string; inheritedFrom: number },
): Payload {
  if (!context) throw new Error('missing shuttle table attribution');
  const open = deadline.match(/^开放中（(\d{4}-\d\d-\d\d) 截止）$/);
  const status = open
    ? 'open'
    : deadline === 'Cancelled'
      ? 'cancelled'
      : deadline === '—'
        ? 'undated'
        : 'deadline-listed';
  const due = open?.[1] ?? (status === 'deadline-listed' ? deadline : null);
  if (due && readDate(due).parts[0]?.precision !== 'day') throw new Error('invalid deadline');
  if (!/^TT[\da-z]+$/i.test(name) || !/^(?:—|\d+(?: \*)?)$/.test(value)) throw new Error('invalid shuttle row');
  return {
    kind: 'tapeout',
    name,
    status,
    deadline: due,
    host: host === '—' ? null : host,
    designs: value === '—' ? null : parseInt(value, 10),
    starred: value.endsWith('*'),
    ...context,
  };
}

export function parseLibrary(input: string) {
  const text = normalize(input);
  const lines = text.replace(/\n$/, '').split('\n');
  const records: RecordRow[] = [];
  const notes: Note[] = [];
  const sources = new Map<string, SourceRow>();
  const headersAt: number[] = [];
  const titles: string[] = [];
  const repetitions = new Map<string, number>();
  const collection = text.match(/^> 采集时间：(\d{4}-\d\d-\d\d)/m)?.[1];
  if (!collection) throw new Error('missing collection date');
  let table: Table | undefined;
  let columns: string[] = [];
  let shuttleHeader: { citation: string; asOf: string; inheritedFrom: number } | undefined;
  const origin = (start: number, end = start): Origin => ({
    start,
    end,
    hash: digest(lines.slice(start - 1, end).join('\n')),
    headings: [...headersAt],
  });
  for (let i = 1; i <= lines.length; i++) {
    const line = lines[i - 1];
    const note = (kind: Note['kind'], cells?: Record<string, string>) =>
      notes.push({ ...origin(i), kind, text: line, cells });
    try {
      const heading = /^(#+) (.+)$/.exec(line);
      if (heading) {
        table = undefined;
        const depth = heading[1].length - 1;
        headersAt.length = titles.length = depth;
        note('heading');
        headersAt.push(i);
        titles.push(heading[2]);
        if (line.includes('Tiny Tapeout 各批次设计数')) {
          const match = line.match(/来源：(.+)，(\d{4}-\d\d-\d\d) 读取/);
          if (!match) throw new Error('missing shuttle source and retrieval date');
          shuttleHeader = { citation: match[1], asOf: match[2], inheritedFrom: i };
        }
        continue;
      }
      if (!line.trim()) {
        note('blank');
        continue;
      }
      if (line === '---') {
        note('divider');
        continue;
      }
      if (line.startsWith('> ')) {
        note('method');
        continue;
      }
      if (titles[1]?.startsWith('附') && /^\d+\. /.test(line)) {
        note('appendix');
        continue;
      }
      if (line.startsWith('- ') && !line.startsWith('- **日期**')) {
        if (titles[2]?.startsWith('2.3')) note('guidance');
        else if (titles[2]?.startsWith('未能核实')) note('correction');
        else if (titles[1]?.startsWith('三、') && /(?:未检索到|未取得)/.test(line)) note('regional');
        else throw new Error('unknown note');
        continue;
      }
      let payload: Payload;
      const first = i;
      if (line.startsWith('|') && line.endsWith('|')) {
        const cells = line
          .slice(1, -1)
          .split('|')
          .map((s) => s.trim());
        const [a, b, c, d] = cells;
        if (Object.hasOwn(headers, a)) {
          table = headers[a];
          columns = cells;
          note('columns');
          continue;
        }
        if (!table || columns.length !== cells.length || cells.some((c) => !c))
          throw new Error('unexpected table shape');
        if (cells.every((s) => /^-+$/.test(s))) {
          note('columns');
          continue;
        }
        switch (table) {
          case 'heat':
            note('heat', Object.fromEntries(columns.map((key, j) => [key, cells[j]])));
            continue;
          case 'milestone':
            payload = { kind: table, date: readDate(a), summary: b, region: c, citation: d };
            break;
          case 'metric':
            payload = {
              kind: table,
              date: readDate(a),
              subject: b,
              value: c,
              claims: c.split('；'),
              citation: d,
            };
            break;
          case 'tapeout':
            payload = parseRun(cells, shuttleHeader);
            break;
          case 'account':
            payload = {
              kind: table,
              label: a,
              handles: [...new Set((a.match(/@[a-zA-Z0-9_]+/g) ?? []).map((h) => h.toLowerCase()))],
              region: b,
              role: c,
              evidence: d,
              continent: titles[2],
            };
            break;
          default:
            throw new Error('unknown table');
        }
      } else {
        const meta = /^- \*\*日期\*\*：(.+) ｜ \*\*分类\*\*：(.+) ｜ \*\*作者\/机构\*\*：(.+)$/.exec(line);
        const citation = lines[i]?.match(/^  - \*\*来源\*\*：(.+)$/)?.[1];
        const summary = lines[i + 1]?.match(/^  - \*\*要点\*\*：(.+)$/)?.[1];
        if (!meta || !citation || !summary || !titles[3] || !/^(?:\[[^\]]+\] ?)+$/.test(meta[2])) {
          throw new Error('unrecognized line or incomplete date/source/summary group');
        }
        payload = {
          kind: 'detail',
          date: readDate(meta[1]),
          categories: Array.from(meta[2].matchAll(/\[([^\]]+)\]/g), (m) => m[1]),
          author: meta[3],
          summary,
          citation,
          period: titles[2],
          continent: titles[3],
          region: titles[4] ?? null,
        };
        i += 2;
      }
      const provenance = origin(first, i);
      const base = payload.kind + '-' + provenance.hash.slice(0, 16);
      const n = (repetitions.get(base) ?? 0) + 1;
      repetitions.set(base, n);
      const id = n === 1 ? base : base + '-' + n;
      const refs = new Set<string>();
      if ('citation' in payload)
        for (const ref of citations(payload.citation)) {
          const channel = ref.key.startsWith('x:')
            ? 'x'
            : ref.key.includes('linkedin.com/') || ref.key.startsWith('linkedin:')
              ? 'linkedin'
              : 'web';
          const entry: SourceRow = sources.get(ref.id) ?? {
            id: ref.id,
            key: ref.key,
            channel,
            urls: [],
            records: [],
          };
          if (entry.key !== ref.key) throw new Error('source ID collision');
          if (!entry.urls.includes(ref.url)) entry.urls.push(ref.url);
          if (!entry.records.includes(id)) entry.records.push(id);
          refs.add(entry.id);
          sources.set(ref.id, entry);
        }
      records.push({ id, ...provenance, ...payload, sources: [...refs] });
    } catch (cause) {
      throw new Error(`info.md:${i}: ${cause}`, { cause });
    }
  }
  const coverage = [...records, ...notes].sort((a, b) => a.start - b.start);
  let next = 1;
  for (const span of coverage) {
    if (span.start !== next || span.end < span.start) throw new Error('coverage failure at line ' + next);
    next = span.end + 1;
  }
  if (next !== lines.length + 1) throw new Error('incomplete coverage');
  return {
    sha256: digest(text),
    collection,
    lineCount: lines.length,
    records,
    notes,
    sources: [...sources.values()],
  };
}

export type Library = ReturnType<typeof parseLibrary>;
