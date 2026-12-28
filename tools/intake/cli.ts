import { audit } from './audit';
import { generateDigest, periods } from './digest';
import { recordLeads, watchReport } from './signals';
import { handleTriage, reviewStats } from './triage';
import { operate } from './operations';
import { rehearse } from './drill';
import { editNews } from './edit-news';
import { join } from 'node:path';
import { renameSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { analyze } from './match';
import { proposals, reportText, proofTemplate } from './proofs';
import { replayPilot } from './pilot';
import { slug } from '../editorial/batch';
import { stringify } from 'yaml';
import { parseArgs } from 'node:util';
import { windowSchema } from '../../schemas/intake';
import { reader } from './http';
import { sources } from './registry';
import { emptyState, withState, runCollection, readState } from './state';

const dir = '.intake';
const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    period: { type: 'string' },
    revision: { type: 'string' },
    execute: { type: 'boolean' },
    scope: { type: 'string' },
    scheduled: { type: 'boolean' },
    head: { type: 'string' },
    apply: { type: 'boolean' },
    submit: { type: 'boolean' },
    batch: { type: 'string' },
    status: { type: 'string' },
    fixture: { type: 'string' },
    twice: { type: 'boolean' },
    json: { type: 'boolean' },
    since: { type: 'string' },
    until: { type: 'string' },
    source: { type: 'string' },
    'dry-run': { type: 'boolean' },
    resume: { type: 'boolean' },
  },
});
const command = positionals.join(' ');
const commands: Record<string, string[]> = {
  'sources check': [],
  audit: ['batch'],
  digest: ['period', 'revision', 'until', 'dry-run'],
  leads: ['batch', 'apply'],
  watch: ['until'],
  tick: ['execute', 'scope', 'scheduled'],
  drill: [],
  extract: ['batch', 'dry-run'],
  'check-facts': ['batch'],
  stage: ['batch', 'apply'],
  pr: ['batch', 'head', 'submit'],
  collect: ['source', 'since', 'until', 'resume', 'dry-run'],
  queue: ['status', 'json'],
  triage: ['batch', 'apply'],
  template: ['batch', 'dry-run'],
  report: ['dry-run'],
  propose: ['batch', 'dry-run'],
  replay: ['fixture', 'twice'],
};
if (!Object.hasOwn(commands, command) || Object.keys(values).some((k) => !commands[command].includes(k)))
  throw Error(
    'Usage: pnpm intake sources check | collect | queue | triage | replay | report | template | propose | extract | check-facts | stage | pr | tick | drill | leads | watch | digest | audit (see docs/intake.md)',
  );
if (command === 'tick' && values.scheduled && values.scope === undefined)
  throw Error('Specify a source scope for a scheduled tick');
if (command === 'audit') console.log(JSON.stringify(audit(dir, slug.parse(values.batch)), null, 2));
else if (command === 'digest')
  console.log(
    JSON.stringify(
      generateDigest(
        dir,
        periods.parse(values.period),
        Number(values.revision),
        values.until,
        !!values['dry-run'],
      ),
      null,
      2,
    ),
  );
else if (command === 'leads')
  console.log(JSON.stringify(await recordLeads(dir, slug.parse(values.batch), !!values.apply), null, 2));
else if (command === 'watch')
  console.log(
    JSON.stringify(watchReport(dir, values.until ?? new Date().toISOString().slice(0, 10)), null, 2),
  );
else if (command === 'triage') await handleTriage(dir, slug.parse(values.batch), !!values.apply);
else if (command === 'tick') await operate(dir, !!values.execute, values.scope, values.scheduled);
else if (command === 'drill') console.log(JSON.stringify(await rehearse(), null, 2));
else if (['extract', 'check-facts', 'stage', 'pr'].includes(command)) {
  editNews(dir, command, values);
} else if (command === 'sources check') {
  console.table(
    sources().map(({ id, entity, adapter, language, enabled, interval, pauseAfter }) => ({
      id,
      entity,
      adapter,
      language,
      enabled,
      interval,
      pauseAfter,
    })),
  );
} else if (command === 'collect') {
  if (values.source !== undefined) slug.parse(values.source);
  const feeds = sources().filter((f) => !values.source || f.id === values.source);
  if (!feeds.length || (values.resume && !values.source))
    throw Error('Use --source <registered-id> for a single feed or resume');
  const dryRun = values['dry-run'] === true;
  const run = await withState(dir, dryRun, async (state, save) => {
    const until = values.until ?? new Date().toISOString().slice(0, 10);
    const enabled = feeds.filter(
      (f) => f.enabled && (values.resume || (state.sources[f.id]?.failures ?? 0) < f.pauseAfter),
    );
    const oldest = [until, ...enabled.map((f) => state.sources[f.id]?.through ?? until)].sort()[0];
    const since = values.since ?? new Date(Date.parse(oldest) - 6 * 86400000).toISOString().slice(0, 10);
    return runCollection(feeds, windowSchema.parse({ since, until }), reader(), state, save, {
      dryRun,
      resume: values.resume,
    });
  });
  console.log(JSON.stringify(run, null, 2));
  if (run.sources.some((s) => s.result === 'failed' || s.result === 'paused')) process.exitCode = 1;
} else if (command === 'replay') {
  const state = values.fixture === 'local' ? readState(dir) : emptyState();
  console.log(JSON.stringify(replayPilot(values.fixture ?? 'pilot', !!values.twice, state), null, 2));
} else if (command === 'queue') {
  if (values.status && !['pending', 'rejected', 'disputed', 'routed'].includes(values.status))
    throw Error('Unknown queue status');
  const state = readState(dir);
  const report = analyze(state);
  const workload = reviewStats(state, report.groups, new Date());
  const groups = report.groups.filter((g) => {
    if (!values.status) return true;
    if (values.status === 'routed') return !!g.decision;
    return (
      g.status === values.status &&
      (values.status !== 'pending' || (!g.decision && (g.staleLink || g.route !== 'known-source')))
    );
  });
  if (values.json) console.log(JSON.stringify({ ...report, groups, workload }, null, 2));
  else {
    console.table(
      groups.map((g) => ({
        id: g.id.slice(0, 10),
        status: g.status,
        outcome: g.decision?.outcome,
        route: g.route,
        items: g.entries.length,
        title: g.entries[0].title.slice(0, 68),
      })),
    );
    console.log(report.summary, workload);
  }
} else {
  await withState(dir, !!values['dry-run'], async (state) => {
    const report = analyze(state);
    if (command === 'template') {
      const batch = slug.parse(values.batch);
      const template = stringify(proofTemplate(report), { lineWidth: 0 });
      if (values['dry-run']) console.log(template);
      else {
        const path = join(dir, batch + '.yaml');
        writeFileSync(path, template, { flag: 'wx', mode: 0o600 });
        console.log('Complete all three languages and check the original sources in', path);
      }
      return;
    }
    const content = command === 'report' ? reportText(report) : proposals(dir, values.batch ?? '', report);
    if (values['dry-run']) console.log(content);
    else {
      const file = join(dir, command === 'report' ? 'report.md' : values.batch + '.proof.md');
      const temp = join(dir, randomUUID() + '.tmp');
      writeFileSync(temp, content, { flag: 'wx', mode: 0o600 });
      renameSync(temp, file);
      console.log(file, report.summary);
    }
  });
}
