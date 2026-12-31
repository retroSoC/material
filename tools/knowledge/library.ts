import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { archiveSchema, topics } from '../../schemas/archive';
import { hash, slug } from '../editorial/batch';
import { fingerprint } from '../dataset/files';
import { openDataset } from '../dataset/reader';
import {geoGroups,placeRoles} from '../../site/src/lib/places';
import { scopes } from '../../site/src/lib/subjects';
import { roleKeys } from '../../site/src/lib/functions';
import { knowledge } from '../../site/src/lib/knowledge/library';
export type { Entry, Filters } from '../../site/src/lib/knowledge/library';

export const filters = {
  entity:slug.optional(), scope:z.enum(scopes).optional(),
  roles:z.array(z.enum([...roleKeys,'unclassified'] as const)).min(1).max(8)
    .refine(a=>new Set(a).size===a.length && (!a.includes('unclassified')||a.length===1)).optional(),
  kind:archiveSchema.shape.entities.element.shape.kind.optional(),
  project: slug.optional(), year: z.string().regex(/^\d{4}$/).optional(),
  geo:z.enum(geoGroups).optional(), placeRole:z.enum(placeRoles).optional(),
  region: slug.optional(), status: archiveSchema.shape.tapeouts.element.shape.status.optional(),
  source: slug.optional(), topic:z.enum(topics).optional(), milestone:z.boolean().optional(),
};
export const anchor = z.strictObject({ revision: z.int().positive(), sha256: hash });

// The digest is pinned by the operator, outside the package. Never accept paths,
// replacement digests or URLs from an MCP call.
export function library(api: string, pin: z.infer<typeof anchor>) {
  const { revision, sha256 } = anchor.parse(pin);
  function check(requested = revision) {
    if (requested !== revision) throw new Error('Unavailable revision. Session pinned to v' + revision);
    if (fingerprint(readFileSync(join(api, 'editions.json'))).sha256 !== sha256)
      throw new Error('Edition changed. Recheck the release and restart.');
  }
  check();
  const reader = openDataset(api, revision);
  const data = reader.snapshot();
  if(revision>=95)reader.locations();
  if(revision>=102)reader.projectIndex();
  if(revision>=109)reader.designs();
  const newsIndex=reader.newsIndex();
  const links = reader.relationshipIndex();
  const kits = reader.configurationIndex();
  const subjects=reader.subjects();
  const delta = revision > 1 ? reader.changes() : undefined;
  check();
  return { ...knowledge(data,delta,links,kits,subjects), languages:reader.languages, ...(newsIndex?{newsIndex}:{}), check };
}
export type Library = ReturnType<typeof library>;
