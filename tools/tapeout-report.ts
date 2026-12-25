import { history, replay } from './editorial/history';
import { tapeoutIndex, tapeoutSummary } from './tapeouts';

const edition = replay(history('.'));
const rows = tapeoutIndex(edition.data);
const report = {
  revision: edition.last?.sequence ?? 0,
  ...tapeoutSummary(rows),
  links: rows.map(({ run, host, children, events, reports, metric, sources }) => ({
    id: run.id,
    status: run.status,
    parent: host?.id,
    children: children.map(child => child.id),
    events: events.map(event => event.id),
    news: reports.map(item => item.id),
    submittedProjects: metric?.value ?? null,
    metric: metric?.id,
    sources,
  })),
};
console.log(JSON.stringify(report, null, 2));
