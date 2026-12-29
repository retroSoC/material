// Compare the current working set or signed output with the frozen pre-pilot inventory.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadArchive, validateArchive } from './archive';
import { profileCopy } from './editorial/batch';
import { profilesFor } from '../site/src/lib/profiles';
import { readSubjects } from '../site/src/lib/subject-file';
import { languages, layers, type Archive } from '../schemas/archive';
import baseline from '../tests/phase10-v99.json';

const read=(name:string)=>JSON.parse(readFileSync('.cache/editorial/public/api/v1/'+name,'utf8'));
const draft=loadArchive();
const profiles=profilesFor(draft,profileCopy('.'),true);
if(process.argv.includes('--public')){
  const {revision,format,languages:active}=read('editions.json');
  assert.equal(format,'quadrilingual');
  assert.deepEqual(active,languages);
  const prefix='editions/'+revision+'/';
  const snapshot=read(prefix+'archive.json');
  assert.equal(snapshot.revision,revision);
  const groups=Object.keys(draft) as (keyof Archive)[];
  const signed=validateArchive(Object.fromEntries(groups.map(group=>[group,snapshot[group]])));
  const sorted=(rows:{id:string}[])=>[...rows].sort((a,b)=>a.id.localeCompare(b.id));
  for(const group of groups)assert.deepEqual(sorted(signed[group]),sorted(draft[group]),group);
  for(const row of readSubjects(signed,revision,read(prefix+'subjects.json')))
    assert.deepEqual(row.roles,profiles.byEntity.get(row.id)??[],row.id);
}
const projects=draft.entities.filter(e=>e.kind==='project');
const ids=new Map(projects.map(e=>[e.id,e]));
const runs=new Map(draft.tapeouts.map(t=>[t.id,t]));
const entities=new Map(draft.entities.map(e=>[e.id,e]));
const linked=new Set(draft.events.flatMap(e=>[e.entity,...e.related??[]]));
const oldRoles:Record<string,string[]>=baseline.roles;
const columns=['group','id','baseline','pilot','purpose','functions','version',...layers,'stage','sources','evidence'];
const rows=[columns];
for(const id of [...new Set([...Object.keys(baseline.projects),...ids.keys()])].sort()){
  const e=ids.get(id);
  const old=baseline.projects[id as keyof typeof baseline.projects];
  const mark=old ? (oldRoles[id]?.length?'tagged':'untagged')+'-'+(old.layers.length?'documented':'missing') : 'new';
  rows.push(['project',id,mark,baseline.pilot.includes(id)?'88':'',e?e.projectReview?.purpose??'unreviewed':'removed',
    (profiles.byEntity.get(id)??[]).join(','),e?.disclosure?.version??'',
    ...layers.map(layer=>e?.disclosure?.layers.find(l=>l.layer===layer)?.access??
      (e?.projectReview?.notApplicable?.includes(layer)?'na':'unknown')),
    e?.disclosure?.silicon?.stage??'',e?.sources.join(',')??'',
    [
      ...(e?.projectReview ? ['purpose='+e.projectReview.source,
        ...e.projectReview.functions.map(f=>f.role+'='+f.source)] : []),
      ...(profiles.functionSources.has(id) && !e?.projectReview ? ['legacy='+profiles.functionSources.get(id)] : []),
      ...e?.disclosure?.layers.map(l=>l.layer+'='+l.source)??[],
      ...(e?.disclosure?.silicon ? ['silicon='+e.disclosure.silicon.source] : []),
    ].join(',')]);
}
for(const id of [...new Set([...Object.keys(baseline.runs),...runs.keys()])].sort()){
  const t=runs.get(id),old=baseline.runs[id as keyof typeof baseline.runs];
  rows.push(['shuttle',id,old?(old.status==='host'?'host':old.progress.length?'documented':'missing'):'new','',
    t?.status??'removed','',t?.parent??'',...layers.map(()=>''),t?.progress?.map(p=>p.stage).join(',')??'',t?.sources.join(',')??'',
    t?.progress?.map(p=>p.stage+'@'+p.asOf+'='+p.source).join(',')??'']);
}
for(const id of baseline.noEvent)rows.push(['entity',id,'unlinked','',!entities.has(id)?'removed':linked.has(id)?'linked':'unlinked',
  '','',...layers.map(()=>''),'',entities.get(id)?.sources.join(',')??'','']);
for(const row of rows)console.log(row.map(value=>value.replace(/[\t\n\r]/g,' ')).join('\t'));
