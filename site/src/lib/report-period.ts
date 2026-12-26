import { z } from 'zod';

export const periods = z.enum(['week', 'month', 'year', 'blit']);
export type Period = z.infer<typeof periods>;
type Window = { since: string; until: string };
function offset(day: string, n: number) {
  return new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
}
export function bounds(period: Period, day: string): Window {
  const until = z.iso.date().parse(day);
  const since =
    period === 'week'
      ? offset(day, -6)
      : period === 'year'
        ? day.slice(0, 4) + '-01-01'
        : day.slice(0, 7) + '-01';
  return { since, until };
}

// Use the entire uncertainty interval for a year- or month-only start date.
export function classify(date: string | undefined, window: Window) {
  if (!date) return 'undated';
  const start = date.length === 4 ? date + '-01-01' : date.length === 7 ? date + '-01' : date;
  let end = date;
  if (date.length === 4) end = date + '-12-31';
  if (date.length === 7) {
    const next = new Date(start);
    next.setUTCMonth(next.getUTCMonth() + 1);
    end = offset(next.toISOString().slice(0, 10), -1);
  }
  if (end < window.since) return 'past';
  if (start > window.until) return 'future';
  return start < window.since || end > window.until ? 'uncertain' : 'in';
}
