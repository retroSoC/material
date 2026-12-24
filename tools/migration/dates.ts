import { z } from 'zod';

const isoDay = z.iso.date();
const partial = /^[1-9]\d{3}(?:-(?:0[1-9]|1[0-2]))?$/;

function point(start: string, value: string) {
  const parts = value.split('-');
  const initial = start.split('-');
  const date = [...initial.slice(0, Math.max(0, initial.length - parts.length)), ...parts].join('-');
  if (!partial.test(date) && !isoDay.safeParse(date).success) {
    throw new Error('invalid calendar date ' + date);
  }
  return date;
}

function parsePart(raw: string, start = '') {
  const match = raw.trim().match(/^(\d{2,4}(?:-\d{2}){0,2})(?:[~–](\d{2,4}(?:-\d{2}){0,2}))?(.*)$/);
  if (!match) throw new Error('unrecognized date ' + raw);
  const from = point(start, match[1]);
  const to = match[2] ? point(from, match[2]) : undefined;
  if (to && (to.length !== from.length || to < from)) throw new Error('invalid date range ' + raw);
  const note = match[3].trim();
  if (note && !/^(?:（.*）|起(?:（.*）)?|年春季学期|全年|春|初)$/.test(note)) {
    throw new Error('unrecognized date qualifier ' + note);
  }
  return {
    from,
    to,
    precision: from.length === 4 ? 'year' : from.length === 7 ? 'month' : 'day',
    note: note || undefined,
  };
}

// Keep the label, even when a source uses two dates with different meanings.
// Only split delimiters between dates, never a slash inside an annotation.
export function readDate(raw: string) {
  if (/^(早年背景|早年起源|页面未标注日期|—)/.test(raw)) return { raw, parts: [] };
  const [first, ...rest] = raw.split(/\s*\/\s*(?=\d{2})/);
  const initial = parsePart(first);
  return { raw, parts: [initial, ...rest.map((item) => parsePart(item, initial.from))] };
}

export type DateField = ReturnType<typeof readDate>;

// A diagnostic for dates in the supplied library, not a source of event dates.
// Keep 64-bit identifiers as strings until conversion. Dates in the library use UTC+8.
export function postDay(key: string): string | undefined {
  const match = key.match(/^(x|linkedin):(\d{18,20})$/);
  if (!match) return;
  const millis = Number(BigInt(match[2]) >> 22n) + (match[1] === 'x' ? 1288834974657 : 0);
  return new Date(millis + 8 * 3600000).toISOString().slice(0, 10);
}
