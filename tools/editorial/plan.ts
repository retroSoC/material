import { join } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';
import { read, slug } from './batch';

const starts = z.array(z.int().positive()).nonempty();
export const planSchema = z.strictObject({
  source: z.string().regex(/^[0-9a-f]{40}$/),
  launch: starts.length(36),
  plan: z
    .array(
      z.strictObject({
        id: z.string().regex(/^[A-E]\d{2}$/),
        name: z.string().trim().min(1),
        batch: slug.optional(),
        starts,
      }),
    )
    .nonempty(),
});
export function loadPlan(root: string) {
  return planSchema.parse(parse(read(join(root, 'editorial/backlog.yaml'))));
}
