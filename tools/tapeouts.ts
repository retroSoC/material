import type { Archive } from '../schemas/archive';

type Run = Archive['tapeouts'][number];
export type RunStatus = Run['status'];
export type RunRecord = ReturnType<typeof tapeoutIndex>[number];

// Only use this edition's explicit links. Names and post text are not evidence
// for a manufacturing date, process, platform or a successful submission.
export function tapeoutIndex(data: Archive) {
  const byId = new Map(data.tapeouts.map(run => [run.id, run]));
  const counts = new Map(data.metrics.map(metric => [metric.shuttle, metric]));
  return data.tapeouts.map(run => {
    const host = run.parent ? byId.get(run.parent) : undefined;
    const children = data.tapeouts.filter(other => other.parent === run.id);
    const events = data.events.filter(event => event.shuttle === run.id)
      .sort((a, b) => a.on.localeCompare(b.on) || a.id.localeCompare(b.id));
    const reports = data.news.filter(item => events.some(event => item.events.includes(event.id)));
    const metric = run.status === 'submitted' ? counts.get(run.id) : undefined;
    const endpoints = events.filter(event => event.kind !== 'plan').flatMap(e => e.end ? [e.on, e.end] : [e.on]);
    if (run.call) endpoints.push(run.call.opens, run.call.deadline);
    const dates = [...new Set(endpoints)].sort();
    const years = [...new Set(dates.map(date => date.slice(0, 4)))];
    const sources = [...new Set([...run.sources, ...(metric?.sources ?? [])])];
    return { run, host, children, events, reports, metric, dates, years, sources };
  });
}

// A selection may contain repeated hits via multiple reports or events.
// Host rows provide context only. Missing measurements never mean zero.
export function tapeoutSummary(rows: Pick<RunRecord, 'run'|'dates'|'metric'>[]) {
  const unique = new Map(rows.map(row => [row.run.id, row]));
  const statuses: Record<RunStatus, number> = { host: 0, submitted: 0, open: 0, cancelled: 0 };
  const gaps = { process: [] as string[], submissions: [] as string[], dates: [] as string[] };
  let measured = 0;
  let submissions = 0;
  for (const { run, dates, metric } of unique.values()) {
    statuses[run.status]++;
    if (run.status === 'host') continue;
    if (!run.process) gaps.process.push(run.id);
    if (!dates.length) gaps.dates.push(run.id);
    if (run.status !== 'submitted') continue;
    if (!metric) gaps.submissions.push(run.id);
    else {
      measured++;
      submissions += metric.value;
    }
  }
  return { records: unique.size, statuses, measured, submissions: measured ? submissions : null, gaps };
}
