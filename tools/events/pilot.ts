import { parse } from 'yaml';
import { z } from 'zod';
import { archiveSchema, type Archive } from '../../schemas/archive';
import { read, drafts, selectDraft, slug } from '../editorial/batch';
import { validateArchive } from '../archive';

const input = z.strictObject({
  batch: z.strictObject({name:slug, records:z.array(slug).min(1)}),
  event: slug, sources:archiveSchema.shape.sources,
  details:archiveSchema.shape.events.element.shape.details.unwrap(),
});

// The existing July feature is bound to its original parent event. Build the
// proposed replacement in memory so neither its pin nor the live record changes.
export const pilotFile = '.cache/event-catalog/fsic-pilot.yaml';
export function pilotDraft(data: Archive, raw: unknown = parse(read(pilotFile))) {
  const candidate = input.parse(raw);
  const event = data.events.find(e=>e.id===candidate.event);
  if (!event || event.details) throw Error('Expected an existing parent without details');
  const ids = new Set(event.sources);
  for (const detail of candidate.details) {
    ids.add(detail.evidence.source);
    for (const proof of [detail.summaryEvidence,detail.technicalEvidence]) if (proof) ids.add(proof.source);
    for (const credit of detail.credits ?? []) {
      ids.add(credit.evidence.source);
      if (credit.identityEvidence) ids.add(credit.identityEvidence.source);
    }
    for (const link of [...detail.links ?? [],...detail.resources ?? []]) ids.add(link.evidence.source);
  }
  const parent = {...event, sources:[...ids], details:candidate.details};
  const archive = validateArchive({...data,sources:[...data.sources,...candidate.sources],
    events:data.events.map(e=>e===event ? parent : e)});
  return {archive, batch:candidate.batch, parent, sources:candidate.sources};
}

export function pilotProof(data: Archive, raw?: unknown) {
  const {batch,parent,sources}=pilotDraft(data,raw);
  const rows=drafts('.');
  rows.set(parent.id,{group:'events',index:rows.get(parent.id)!.index,row:parent});
  for (const source of sources) rows.set(source.id,{group:'sources',index:rows.size,row:source});
  if (!batch.records.includes(parent.id)) throw Error('Missing program parent in review scope');
  return selectDraft('.', batch, true, rows);
}
