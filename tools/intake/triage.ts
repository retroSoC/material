import { join } from 'node:path';
import { parse } from 'yaml';
import { read, slug } from '../editorial/batch';
import { triageInput, triageReceipt } from '../../schemas/intake';
import { analyze, referenceData, targetHash, type Group } from './match';
import { identity, withState, type State } from './state';

const limit = 48 * 3600000;
function timing(state: State, g: Group) {
  const members = g.entries.map((e) => state.candidates[identity(e)]);
  const firstSeen = members.map((m) => m.firstSeen).sort()[0];
  const stamps = members.map((m) => (m.revisions.length === 1 ? m.firstSeen : m.revisionTimes?.at(-1)));
  // The exact membership/version becomes actionable when its last part arrives.
  const queuedAt = g.staleLink || stamps.some((t) => !t) ? null : stamps.sort().at(-1)!;
  return { firstSeen, queuedAt };
}

export function decide(state: State, input: unknown, now: Date, refs = referenceData()) {
  const d = triageInput.parse(input);
  const group = analyze(state, refs).groups.find((g) => g.id === d.group);
  if (!group || group.version !== d.version) throw Error('Stale or unknown candidate version');
  if (group.decision?.outcome === 'need-evidence' && d.outcome === 'need-evidence')
    throw Error('Already held for evidence');
  if (group.decision?.outcome !== 'need-evidence' && (group.decision || group.status !== 'pending'))
    throw Error('Already routed or disputed');
  if (d.outcome === 'link-event' ? !refs.archive.events.some((e) => e.id === d.event) : !!d.event)
    throw Error('Only link-event requires an existing event ID');
  if (group.route === 'retired-source' && d.outcome === 'link-event')
    throw Error('Retired evidence requires separate reconciliation');
  if (d.outcome === 'new-event' && group.route !== 'unmatched')
    throw Error('Resolve an existing source or change separately');
  const { queuedAt } = timing(state, group);
  if (queuedAt && Date.parse(queuedAt) > now.getTime()) throw Error('Decision precedes the observation');
  const receipt = triageReceipt.parse({
    ...d,
    targetHash: d.event ? targetHash(refs.archive, d.event) : undefined,
    at: now.toISOString(),
    queuedAt,
    sources: group.entries.map((e) => ({ id: identity(e), feed: e.feed, fingerprint: e.fingerprint })),
  });
  (state.decisions ??= []).push(receipt);
  return receipt;
}

export function reviewStats(state: State, groups: Group[], now: Date) {
  const pending = groups.filter(
    (g) => !g.decision && g.status === 'pending' && (g.staleLink || g.route !== 'known-source'),
  );
  const queued = pending
    .map((g) => {
      const { firstSeen, queuedAt } = timing(state, g);
      const priority =
        g.staleLink ||
        g.route === 'revision' ||
        g.route === 'retired-source' ||
        g.entries.some((e) => /deadlin|closing|cancel|retract|withdraw|截止|取消|撤回/i.test(e.title))
          ? 0
          : 1;
      return {
        id: g.id,
        version: g.version,
        route: g.route,
        priority,
        firstSeen,
        queuedAt,
        waitMs: queuedAt ? now.getTime() - Date.parse(queuedAt) : null,
      };
    })
    .sort((a, b) => a.priority - b.priority || (b.waitMs ?? -1) - (a.waitMs ?? -1));
  const days = new Map<
    string,
    {
      decisions: number;
      minutes: number;
      missingMinutes: number;
      firstRoutes: number;
      late: number;
      unknown: number;
    }
  >();
  const counted = new Set<string>();
  for (const d of state.decisions ?? []) {
    const date = new Date(Date.parse(d.at) + 8 * 3600000).toISOString().slice(0, 10);
    const day = days.get(date) ?? {
      decisions: 0,
      minutes: 0,
      missingMinutes: 0,
      firstRoutes: 0,
      late: 0,
      unknown: 0,
    };
    day.decisions++;
    if (d.minutes === null) day.missingMinutes++;
    else day.minutes += d.minutes;
    if (!counted.has(d.version)) {
      counted.add(d.version);
      day.firstRoutes++;
      if (!d.queuedAt) day.unknown++;
      else if (Date.parse(d.at) - Date.parse(d.queuedAt) >= limit) day.late++;
    }
    days.set(date, day);
  }
  const ages = queued.flatMap((q) => (q.waitMs === null ? [] : [q.waitMs]));
  return {
    asOf: now.toISOString(),
    pending: queued.length,
    overdue: ages.filter((age) => age >= limit).length,
    unknown: queued.length - ages.length,
    oldestWaitMs: ages.length ? ages.reduce((a, b) => Math.max(a, b)) : null,
    suggested: queued.slice(0, 20),
    modelCalls: 0,
    held: state.holds.length,
    needsEvidence: groups.filter((g) => g.decision?.outcome === 'need-evidence').length,
    daily: Object.fromEntries(days),
  };
}

export async function handleTriage(dir: string, batch: string, apply: boolean) {
  const form = parse(read(join(dir, slug.parse(batch) + '.triage.yaml')));
  await withState(dir, !apply, async (state, save) => {
    const decision = decide(state, form, new Date());
    if (apply) save();
    console.log(JSON.stringify({ applied: apply, decision }, null, 2));
  });
}
