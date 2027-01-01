import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { type DesignLink, archiveSchema, legacyArchiveSchema, trilingualArchiveSchema, languages, type Archive } from '../schemas/archive';

export const baseline = 'b68c07ee6dde988c7bd29c81e10c86cc0c44afa0';

function at(collection: string, index: number, field: string) {
  return `data/${collection}.yaml[${index}].${field}`;
}

export function validateArchive(input: unknown, legacy = false, trilingual = false): Archive {
  const result = (legacy ? legacyArchiveSchema : trilingual ? trilingualArchiveSchema : archiveSchema).safeParse(input);
  if (!result.success) {
    throw new Error(result.error.issues.map(({path, message}) => {
      const [collection, index, ...rest] = path;
      const label = typeof index === 'number'
        ? at(String(collection), index, rest.join('.')) : `data/${String(collection)}.yaml`;
      return `${label}: ${message}`;
    }).join('\n'));
  }

  const data = result.data as Archive;
  const errors: string[] = [];
  const ids = new Map<string, string>();
  for (const [group, rows] of Object.entries(data)) {
    rows.forEach((row, index) => {
      const path = at(group, index, 'id');
      const existing = ids.get(row.id);
      if (existing) errors.push(`${path}: duplicate ID ${row.id} (${existing})`);
      ids.set(row.id, path);
    });
  }

  function checkRefs(path: string, group: keyof Archive, refs: string[]) {
    if (new Set(refs).size !== refs.length) errors.push(`${path}: duplicate reference`);
    for (const ref of refs) {
      if (!data[group].some(row => row.id === ref)) {
        errors.push(`${path}: unknown ${group} ID "${ref}"`);
      }
    }
  }

  for (const group of ['entities', 'events', 'tapeouts', 'metrics', 'geography'] as const) {
    data[group].forEach((row, i) => checkRefs(at(group, i, 'sources'), 'sources', row.sources));
  }
  data.sources.forEach((source,i) => {
    if (!source.lines && !source.consulted) errors.push(at('sources',i,'consulted')+': record the consultation date for new evidence');
  });
  data.entities.forEach((entity, i) => {
    const review=entity.projectReview;
    if(review){
      const path=at('entities',i,'projectReview');
      if(legacy || entity.kind!=='project')errors.push(path+': expected current project');
      const refs=[review.source,...review.functions.map(f=>f.source),...review.runSources??[]];
      if(review.runSources)checkRefs(path+'.runSources','sources',review.runSources);
      if(refs.some(s=>!entity.sources.includes(s))) errors.push(path+': missing project evidence');
      if(new Set(review.functions.map(f=>f.role)).size!==review.functions.length)
        errors.push(path+': duplicate function');
      const excluded=review.notApplicable??[];
      if(new Set(excluded).size!==excluded.length || entity.disclosure?.layers.some(l=>excluded.includes(l.layer)))
        errors.push(path+': contradictory layer applicability');
    }
    const access = entity.disclosure;
    if (access) {
      const repo=access.repository;
      const path=at('entities',i,'disclosure');
      if (repo) {
        if (!!repo.license!==!!repo.licenseSource) errors.push(path+': license and citation must be paired');
        for (const sid of [repo.source,repo.licenseSource].filter(Boolean)){
          const ref=data.sources.find(s=>s.id===sid);
          if (!ref || !entity.sources.includes(ref.id) ||
            !ref.url.startsWith('https://github.com/'+repo.name+'/blob/'+repo.revision+'/'))
            errors.push(path+': expected repository evidence pinned to this revision');
        }
      }
      if(access.maintainers && !entity.sources.includes(access.maintainers.source))
        errors.push(path+': missing maintainer evidence');
      const labels = access.layers.map(item => item.layer);
      if (new Set(labels).size !== labels.length) errors.push(at('entities',i,'disclosure')+': duplicate layer');
      for (const claim of [...access.layers, ...(access.silicon ? [access.silicon] : [])]) {
        if (!entity.sources.includes(claim.source)) errors.push(at('entities',i,'disclosure')+': evidence must be cited by the entity');
      }
    }
    if (entity.silicon && !entity.sources.includes(entity.silicon.source)) {
      errors.push(`${at('entities', i, 'silicon.source')}: measurement must cite an entity source`);
    }
  });
  data.geography.forEach((place,i)=>{
    if(place.region && !/^[a-z]{2}$/.test(place.region)) errors.push(at('geography',i,'region')+': invalid region code');
  });
  const designs=new Map<string,DesignLink>();
  const detailIds = new Set<string>();
  const sourceStatus = new Map(data.sources.map(s => [s.id, s.verification]));
  const entityKinds = new Map(data.entities.map(e => [e.id, e.kind]));
  const slots=new Map<string,string>();
  data.events.forEach((event, i) => {
    checkRefs(at('events', i, 'entity'), 'entities', [event.entity, ...(event.related ?? [])]);
    const programStart=event.programStart??event.on;
    if (event.programStart && (event.on.length!==programStart.length || programStart>=event.on ||
        !event.details?.some(d=>d.on===programStart && d.kind==='workshop')))
      errors.push(event.id+': invalid preparatory workshop date');
    function checkContext(rows: NonNullable<typeof event.programContext>) {
      checkRefs(at('events',i,'programContext'),'events',rows.map(r=>r.event));
      for (const row of rows) {
        const other=data.events.find(e=>e.id===row.event);
        if (row.event===event.id || !other?.sources.includes(row.evidence.source) ||
            !event.sources.includes(row.evidence.source) || sourceStatus.get(row.evidence.source)!=='checked')
          errors.push(event.id+': related event needs shared evidence');
      }
    }
    checkContext(event.programContext??[]);
    for (const [j, detail] of (event.details ?? []).entries()) {
      const path = at('events', i, 'details.' + j);
      if (legacy || trilingual || ids.has(detail.id) || detailIds.has(detail.id))
        errors.push(path + ': expected a unique four-language detail ID');
      detailIds.add(detail.id);
      if (detail.start && detail.on.length !== 10) errors.push(path + ': a time requires a complete date');
      checkContext(detail.relatedEvents??[]);
      if(detail.partOf && !event.details?.some(d=>d.id===detail.partOf && d.on===detail.on && !d.partOf && d.kind==='workshop'))
        errors.push(path+': invalid parent session');
      if (detail.on.slice(0, programStart.length) < programStart.slice(0, detail.on.length) ||
          (event.end && detail.on.slice(0, event.end.length) > event.end.slice(0, detail.on.length)))
        errors.push(path + ': date outside parent event');
      const cite = ({source}: typeof detail.evidence) => {
        if (!event.sources.includes(source) || sourceStatus.get(source) !== 'checked')
          errors.push(path + ': expected checked event evidence ' + source);
      };
      cite(detail.evidence);
      if (detail.status==='catalogued' && !detail.limitations)
        errors.push(path+': explain the scope of catalogue evidence');
      if ((detail.kind==='statistics')!==!!detail.counts ||
          new Set(detail.counts?.map(c=>c.unit)).size!==(detail.counts?.length??0))
        errors.push(path+': expected distinct units on statistics only');
      for (const count of detail.counts??[]) cite(count.evidence);
      for (const field of ['summary', 'technical'] as const) {
        const proof = detail[(field + 'Evidence') as 'summaryEvidence' | 'technicalEvidence'];
        if (!!detail[field] !== !!proof) errors.push(path + ': missing or orphaned ' + field + ' evidence');
        if (proof) cite(proof);
      }
      if (!detail.summary && !detail.limitations)
        errors.push(path + ': explain missing content');
      const actors = new Set<string>();
      for (const credit of detail.credits ?? []) {
        cite(credit.evidence);
        if (!!credit.actor !== !!credit.identityEvidence) errors.push(path + ': identity needs separate evidence');
        if (credit.identityEvidence) cite(credit.identityEvidence);
        if (!credit.actor) continue;
        const key = credit.actor + '/' + credit.role;
        if (actors.has(key) || !['person', 'organization'].includes(entityKinds.get(credit.actor) ?? ''))
          errors.push(path + ': duplicate or unknown credited actor ' + credit.actor);
        actors.add(key);
      }
      const links = new Set<string>();
      for (const link of detail.links ?? []) {
        cite(link.evidence);
        if ((link.relation==='integrates' && !link.subject) ||
            (link.subject && !['integrates','uses'].includes(link.relation)) ||
            (link.relation==='supports' && (detail.kind!=='release' || entityKinds.get(link.target)!=='technology')) ||
            (link.subject && (link.subject===link.target || !detail.links?.some(e=>e.relation==='about' && e.target===link.subject))))
          errors.push(path+': invalid component subject');
        const key = link.relation + '/' + link.target;
        if (links.has(key) || !entityKinds.has(link.target)) errors.push(path + ': duplicate or unknown link ' + key);
        links.add(key);
      }
      for (const resource of detail.resources ?? []) {
        cite(resource.evidence);
        if ((resource.availability || resource.recording) && !resource.checkedOn)
          errors.push(path+': resource check needs a date');
        if (resource.recording && (resource.kind!=='video' ||
            !resource.recording.url.endsWith('/api/v1/videos/'+new URL(resource.url).pathname.split('/').at(-1))))
          errors.push(path+': recording metadata must identify this video');
      }
    }
    const edges = new Set<string>();
    const claims=new Set<string>();
    for(const [j,link] of (event.designLinks??[]).entries()){
      const path=at('events',i,'designLinks.'+j);
      if(legacy || ids.has(link.id))errors.push(path+': expected a distinct design ID in a multilingual record');
      const run=data.tapeouts.find(t=>t.id===link.run);
      if(!run || run.status==='host')errors.push(path+': expected a non-host shuttle');
      const project=data.entities.find(p=>p.id===link.project);
      if(project?.kind!=='project' || ![event.entity,...event.related??[]].includes(link.project))
        errors.push(path+': expected a participating project');
      checkRefs(path,'sources',link.sources);
      if(link.sources.some(id=>!event.sources.includes(id)))errors.push(path+': missing event citation');
      if((link.stage==='planned')!==(link.role==='intent') ||
        (event.kind==='plan' && link.stage!=='planned') ||
        (run?.status!=='submitted' && link.stage!=='planned'))
        errors.push(path+': unsupported design stage');
      if(link.role==='intent' && (link.entry || link.revision))
        errors.push(path+': intent cannot establish an accepted entry or revision');
      if(claims.has(link.id))errors.push(path+': duplicate design in one event');
      claims.add(link.id);
      const previous=designs.get(link.id);
      if(previous && (previous.project!==link.project || previous.run!==link.run ||
        previous.entry!==link.entry || previous.revision!==link.revision))
        errors.push(path+': conflicting design identity');
      designs.set(link.id,link);
      if(link.entry){
        const slot=link.run+'/'+link.entry.replace(/^0+(?=\d+$)/,'');
        if(slots.has(slot) && slots.get(slot)!==link.id)errors.push(path+': conflicting design entry');
        slots.set(slot,link.id);
      }
    }
    const actors = new Set<string>();
    for (const item of event.contributions ?? []) {
      const path=at('events',i,'contributions');
      const actor=data.entities.find(p=>p.id===item.actor);
      if (!actor || !['person','organization'].includes(actor.kind) ||
          ![event.entity,...(event.related??[])].includes(item.actor))
        errors.push(path+': expected a participating person or organization');
      if (!event.sources.includes(item.source))
        errors.push(path+': contribution must cite this event’s evidence');
      if (actors.has(item.actor)) errors.push(path+': duplicate contributor');
      actors.add(item.actor);
    }
    for (const link of event.technologyLinks ?? []) {
      const path = at('events', i, 'technologyLinks');
      if (!event.related?.includes(link.target) || link.target === event.entity)
        errors.push(path + ': target must be another participant');
      if (!event.sources.includes(link.source)) errors.push(path + ': missing technical evidence');
      const key = [link.target, link.relation, link.version].join('/');
      if (edges.has(key)) errors.push(path + ': duplicate technical link');
      edges.add(key);
    }
    if (event.location) checkRefs(at('events', i, 'location'), 'geography', [event.location]);
    const path = at('events',i,'placeLinks');
    const links = event.placeLinks ?? [];
    if (event.location && links.length) errors.push(path+': use either location or placeLinks');
    if (event.openingType && (event.kind !== 'opening' || (event.shuttle && event.openingType !== 'submission')))
      errors.push(path+': opening type conflicts with event');
    checkRefs(path,'geography',links.map(l=>l.place));
    const places = data.geography.filter(g=>g.id===event.location ||
      links.some(l=>l.status==='documented' && l.place===g.id));
    for (const link of links) {
      const place = data.geography.find(g=>g.id===link.place);
      if (!place?.sources.includes(link.source)) errors.push(path+': link must cite its place evidence');
      if (link.end && (!link.on || link.on.length!==link.end.length || link.end<link.on))
        errors.push(path+': invalid place interval');
      if (link.status==='planned' && place?.role!=='venue') errors.push(path+': only a venue can be scheduled');
    }
    const review = event.placeReview;
    if (links.length && !review) errors.push(path+': missing place review');
    if (review) {
      if (!event.sources.includes(review.source)) errors.push(path+': review must cite event evidence');
      const known = places.some(g=>g.region);
      const venue = places.some(g=>g.role==='venue');
      if ((['located','hybrid'].includes(review.status) && !known) ||
        (['insufficient','conflict','planned'].includes(review.status) && known) ||
        (review.status==='online' && venue) || (review.status==='hybrid' && !venue) ||
        (review.status==='planned' && !links.some(l=>l.status==='planned')))
        errors.push(path+': location evidence conflicts with review');
    }
    if (event.shuttle) checkRefs(at('events', i, 'shuttle'), 'tapeouts', [event.shuttle]);
    if (event.shuttle && (event.kind === 'tapeout' || event.kind === 'return')) {
      const run = data.tapeouts.find(item => item.id === event.shuttle);
      if (run?.status === 'cancelled' || run?.status === 'open') {
        errors.push(at('events', i, 'shuttle') + ': hardware result conflicts with ' + run.status + ' run');
      }
    }
    if (event.end && (event.end.length !== event.on.length || event.end < event.on)) {
      errors.push(`${at('events', i, 'end')}: invalid interval or mixed precision`);
    }
  });
  data.news.forEach((item, i) => {
    checkRefs(at('news', i, 'source'), 'sources', [item.source]);
    checkRefs(at('news', i, 'events'), 'events', item.events);
    if(item.coverage){
      const path=at('news',i,'coverage');
      checkRefs(path,'events',item.coverage.map(edge=>edge.event));
      if(item.coverage.some(edge=>!item.events.includes(edge.event)))errors.push(path+': not a linked event');
      if(data.sources.find(s=>s.id===item.source)?.verification!=='checked')
        errors.push(path+': requires a checked source');
    }
  });
  const shuttles = new Map(data.tapeouts.map(row => [row.id, row]));
  data.tapeouts.forEach((row, i) => {
    if (row.processSource && (!row.process || !row.sources.includes(row.processSource)))
      errors.push(at('tapeouts', i, 'processSource') + ': process must cite a batch source');
    const stages = new Set<string>();
    for (const item of row.progress ?? []) {
      const path = at('tapeouts', i, 'progress');
      if (item.sample && (!['returned','tested','shipped'].includes(item.stage) ||
          !(legacy ? [item.note.zh,item.note.en] : (trilingual ? languages.filter(l=>l!=='ja') : languages).map(lang => item.note[lang])).every(note=>note.includes(item.sample!))))
        errors.push(path+': identify the same sample in all languages');
      if (!row.sources.includes(item.source)) errors.push(path + ': missing stage evidence');
      if (stages.has('cancelled')) errors.push(path + ': no stage may follow cancellation');
      if (stages.has(item.stage)) errors.push(path + ': duplicate stage');
      stages.add(item.stage);
      if ((item.stage === 'cancelled' && row.status !== 'cancelled') ||
          (item.stage !== 'planned' && item.stage !== 'cancelled' && row.status !== 'submitted'))
        errors.push(path + ': unsupported stage for ' + row.status);
    }
    const call = row.call;
    if ((row.status==='open') !== !!call || (call && (call.opens > call.asOf || call.deadline < call.asOf || !row.sources.includes(call.source)))) {
      errors.push(at('tapeouts',i,'call')+': an open submission must have a cited schedule valid at the observation date');
    }
    // Only reject contradictory endpoint dates at the precision both sources give.
    const dates = data.events.filter(event => event.shuttle === row.id);
    const openings = dates.filter(e => e.kind === 'opening').map(e => e.on);
    const deadlines = dates.filter(e => e.kind === 'deadline').map(e => e.on);
    if (call) {
      openings.push(call.opens);
      deadlines.push(call.deadline);
    }
    const after = (first: string, last: string) => {
      const precision = Math.min(first.length, last.length);
      return first.slice(0, precision) > last.slice(0, precision);
    };
    const inverted = openings.length && deadlines.length && (
      openings.some(first => deadlines.every(last => after(first, last))) ||
      deadlines.some(last => openings.every(first => after(first, last)))
    );
    if (inverted) errors.push(at('tapeouts', i, 'id') + ': opening after final deadline for ' + row.id);
    if (!row.parent) return;
    const path = at('tapeouts', i, 'parent');
    checkRefs(path, 'tapeouts', [row.parent]);
    const host = shuttles.get(row.parent);
    if (host && host.status !== 'host') errors.push(path + ': parent must be a host run');
    const visited = new Set([row.id]);
    let parent: string | undefined = row.parent;
    while (parent) {
      if (visited.has(parent)) {
        errors.push(`${path}: circular shuttle reference`);
        break;
      }
      visited.add(parent);
      parent = shuttles.get(parent)?.parent;
    }
  });
  const measures = new Set<string>();
  data.metrics.forEach((row, i) => {
    const path = at('metrics', i, 'shuttle');
    checkRefs(path, 'tapeouts', [row.shuttle]);
    const key = row.shuttle + '/' + row.measure;
    if (measures.has(key)) errors.push(`${path}: duplicate measure ${key}`);
    measures.add(key);
    if (shuttles.get(row.shuttle)?.status !== 'submitted') {
      errors.push(`${path}: only submitted sample runs contribute to submission counts`);
    }
  });
  for (const id of detailIds) if (designs.has(id)) errors.push(id + ': detail collides with a design ID');
  if (errors.length) throw new Error(errors.join('\n'));
  return data;
}

export function loadArchive(read = (file: string) => readFileSync(file, 'utf8')) {
  const records = archiveSchema.keyof().options.map(group => {
    const file = 'data/' + group + '.yaml';
    try {
      return [group, parse(read(file))];
    } catch (error) {
      throw new Error(`${file}: ${error}`);
    }
  });
  return validateArchive(Object.fromEntries(records));
}

export function readWiki(data: Archive, root = process.cwd()) {
  const dir = join(root, 'content', 'wiki');
  const articles: Record<string, string> = {};
  for (const entity of data.entities) {
    for (const lang of languages) {
      const file = `${entity.id}/${lang}.md`;
      const body = readFileSync(join(dir, file), 'utf8').replaceAll('\r\n', '\n').trim();
      if (!body) throw new Error(`content/wiki/${file}: empty translation`);
      articles[file] = body;
    }
  }
  for (const path of readdirSync(dir, { recursive: true, encoding: 'utf8' })) {
    if (path.endsWith('.md') && !Object.hasOwn(articles, path.replaceAll('\\', '/'))) {
      throw new Error(`content/wiki/${path}: unexpected translation or unknown entity`);
    }
  }
  return articles;
}

// The preview is reviewed as one small batch. No digest grants publication.
export function reviewKey(data: Archive, articles: Record<string, string>) {
  return createHash('sha256').update(JSON.stringify([data, articles])).digest('hex');
}
