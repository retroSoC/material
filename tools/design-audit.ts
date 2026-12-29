import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import type { Archive } from '../schemas/archive';
import { evidenceIndex } from '../site/src/lib/evidence';
import { catalog } from './dataset/contract';
import { openDataset } from './dataset/reader';
import { digest } from './editorial/batch';
import { history, replay } from './editorial/history';

const unique = (values: string[]) => [...new Set(values)].sort();
const byId = (a: {id:string}, b: {id:string}) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;

// Preserve old subject links, technical cases and explicit designs as different
// assertions. A project's silicon record does not identify a shuttle.
export function inventory(data: Archive, revision: number) {
  const shuttleEvents = data.events.flatMap(event => event.shuttle ? [{
    id: event.id, subject: event.entity, run: event.shuttle, on: event.on,
    related: unique(event.related ?? []), sources: unique(event.sources),
  }] : []).sort(byId);
  const cases = evidenceIndex(data, revision).cases.map(({event, version, edges}) => ({
    event: event.id, subject: event.entity, version,
    edges: edges.map(({relation,target,citations}) => ({
      relation, target, sources: unique(citations.map(s=>s.id)),
    })),
  }));
  // A second event may describe a later stage of the very same instance.
  const designs = data.events.flatMap(e => (e.designLinks ?? []).map(link => ({
    ...link, event: e.id, on: e.on, sources: unique(link.sources),
  }))).sort((a,b) => byId(a,b) || a.event.localeCompare(b.event,'en'));
  const pins = data.sources.filter(s=>new URL(s.url).pathname.endsWith('/commit_id.json'))
    .map(({id,url}) => ({
      id, url,
      projects: data.entities.filter(p=>p.kind==='project' && p.sources.includes(id)).map(p=>p.id).sort(),
      designs: unique(designs.filter(d=>d.sources.includes(id)).map(d=>d.id)),
    })).sort(byId);
  const projects = data.entities.filter(p=>p.kind==='project').map(p => {
    const disclosure = p.disclosure;
    const primary = shuttleEvents.filter(e=>e.subject===p.id);
    return {
      id: p.id, version: disclosure?.version ?? null,
      revision: disclosure?.repository?.revision ?? null, silicon: disclosure?.silicon ?? null,
      // Include a locator-only clarification in the diff even if the URL
      // was already present. Preserve the old shape for pre-review editions.
      ...(p.projectReview?.runSources ? {runEvidence:{
        sources:unique(p.projectReview.runSources), locator:p.projectReview.locator,
      }} : {}),
      sources: unique(p.sources), subjectRuns: unique(primary.map(e=>e.run)),
      subjectEvents: primary.map(e=>e.id), technicalEvents: unique(cases.filter(c=>c.subject===p.id).map(c=>c.event)),
      designs: unique(designs.filter(d=>d.project===p.id).map(d=>d.id)),
      pins: pins.filter(pin=>pin.projects.includes(p.id)).map(pin=>pin.id),
    };
  }).sort(byId);
  const runs = data.tapeouts.map(run => ({
    id: run.id, status: run.status, parent: run.parent ?? null,
    process: run.process ?? null, processSource: run.processSource ?? null,
    progress: (run.progress ?? []).map(({stage,asOf,source,sample})=>({stage,asOf,source,sample})),
    sources: unique(run.sources), events: shuttleEvents.filter(e=>e.run===run.id).map(e=>e.id),
    designs: unique(designs.filter(d=>d.run===run.id).map(d=>d.id)),
  })).sort(byId);
  const silicon = projects.filter(p=>p.silicon);
  const withSubjectRun = silicon.filter(p=>p.subjectRuns.length).map(p=>p.id);
  const withoutSubjectRun = silicon.filter(p=>!p.subjectRuns.length).map(p=>p.id);
  const missingProcessSource = runs
    .filter(r=>r.status!=='host' && r.process && !r.processSource).map(r=>r.id);
  const missingProcess = runs.filter(r=>r.status!=='host' && !r.process).map(r=>r.id);
  const counts = {
    projects: projects.length, runs: runs.length, cases: cases.length,
    edges: cases.reduce((sum,c)=>sum+c.edges.length,0),
    silicon: silicon.length, withoutSubjectRun: withoutSubjectRun.length, withSubjectRun: withSubjectRun.length,
    missingProcessSource: missingProcessSource.length, missingProcess: missingProcess.length,
    commitIds: pins.length, shuttleEvents: shuttleEvents.length,
    designInstances: new Set(designs.map(d=>d.id)).size, designStatements: designs.length,
    projectsWithDesignLinks: projects.filter(p=>p.designs.length).length,
  };
  return {
    counts, withSubjectRun, withoutSubjectRun, missingProcessSource, missingProcess,
    projects, runs, cases, shuttleEvents, pins, designs,
  };
}

type Inventory = ReturnType<typeof inventory>;
type Baseline = {
  revision: number;
  historyId: string;
  contentHash: string;
  archiveSha256: string;
  candidates: Record<'A'|'B'|'C',string[]>;
  inventory: Inventory;
};

export function frozenBaseline(): Baseline {
  return JSON.parse(readFileSync(new URL('../tests/design-v102.json',import.meta.url),'utf8'));
}

function changes<T extends {id:string}>(before:T[], after:T[]) {
  const first = new Map(before.map(row=>[row.id,row]));
  const last = new Map(after.map(row=>[row.id,row]));
  return {
    added: after.filter(row=>!first.has(row.id)).map(row=>row.id),
    removed: before.filter(row=>!last.has(row.id)).map(row=>row.id),
    modified: after.filter(row=>first.has(row.id) && digest(first.get(row.id))!==digest(row)).map(row=>row.id),
  };
}

export function compareInventory(current: Inventory, baseline = frozenBaseline()) {
  const prior = baseline.inventory;
  const candidates = Object.entries(baseline.candidates).flatMap(([group,ids])=>ids.map(id=>{
    const project = current.projects.find(item=>item.id===id);
    return {
      group, id, present: !!project, designs: project?.designs ?? [],
      originalRuns: prior.projects.find(item=>item.id===id)!.subjectRuns,
    };
  }));
  // Identify changes to a case by event, even when one event has several versions.
  function byEvent(items:Inventory['cases']) {
    return unique(items.map(c=>c.event)).map(id=>({id, cases:items.filter(c=>c.event===id)}));
  }
  return {
    candidates,
    addedProcessEvidence: prior.missingProcessSource.filter(id=>current.runs.some(r=>r.id===id && r.processSource)),
    projects: changes(prior.projects,current.projects),
    runs: changes(prior.runs,current.runs),
    shuttleEvents: changes(prior.shuttleEvents,current.shuttleEvents),
    technicalEvents: changes(byEvent(prior.cases),byEvent(current.cases)),
    pins: changes(prior.pins,current.pins),
  };
}

export function fromHistory(revision:number) {
  const log = history(process.cwd()).slice(0,revision);
  if (!Number.isSafeInteger(revision) || revision<1 || log.length!==revision)
    throw Error('Unavailable publication revision');
  const edition = replay(log);
  const contentHash = digest(Object.fromEntries([...catalog(edition)].map(([id,row])=>[id,row.contentHash])));
  return {revision, contentHash, historyId:edition.last!.id, data:edition.data};
}

export function fromPackage(api:string, revision:number) {
  const reader = openDataset(api,revision);
  const data: Archive = reader.snapshot();
  const archiveSha256 = reader.manifest.files['editions/'+revision+'/archive.json'].sha256;
  return {revision, contentHash:reader.manifest.contentHash, archiveSha256, data};
}

export function designAudit(input: ReturnType<typeof fromHistory> | ReturnType<typeof fromPackage>) {
  const baseline = frozenBaseline();
  const {data,...identity} = input;
  const current = inventory(data,identity.revision);
  if(identity.revision===baseline.revision && (
    identity.contentHash!==baseline.contentHash ||
    ('historyId' in identity && identity.historyId!==baseline.historyId) ||
    ('archiveSha256' in identity && identity.archiveSha256!==baseline.archiveSha256) ||
    digest(current)!==digest(baseline.inventory)
  )) throw Error('Edition does not match frozen v102');
  const {inventory:prior,candidates,...original}=baseline;
  return {
    baseline:{...original,counts:prior.counts,candidateCount:Object.values(candidates).flat().length},
    ...identity, current, delta:compareInventory(current,baseline),
    sources: data.sources.map(({id,url,grade,published,consulted})=>({id,url,grade,published,consulted})).sort(byId),
  };
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const {values} = parseArgs({options:{
    api:{type:'string'}, revision:{type:'string'}, history:{type:'string'},
  }});
  if (values.history!==undefined && (values.api!==undefined || values.revision!==undefined))
    throw Error('Use --history N or --api PATH --revision N');
  if (values.api!==undefined && !values.revision)
    throw Error('Supply a trusted --revision for the local package');
  const input = values.history!==undefined
    ? fromHistory(Number(values.history))
    : fromPackage(values.api??'.cache/editorial/public/api/v1',
      values.revision===undefined ? history(process.cwd()).length : Number(values.revision));
  process.stdout.write(JSON.stringify(designAudit(input),null,2)+'\n');
}
