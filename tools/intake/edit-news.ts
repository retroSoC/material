import { join } from 'node:path';
import { parse } from 'yaml';
import { digest, read, slug } from '../editorial/batch';
import { checkedOrder, editorialContext, generateOrder } from './work-order';
import { applyProposal, proposal, proposedFiles } from './stage';
import { ensureBranch, checkHandoff, submitDraft } from './pr';

export function editNews(
  dir: string,
  command: string,
  values: {
    batch?: string;
    head?: string;
    submit?: boolean;
    apply?: boolean;
    'dry-run'?: boolean;
  },
) {
  const batch = slug.parse(values.batch);
  if (command === 'extract') return generateOrder(dir, batch, !!values['dry-run']);
  if (command === 'pr') {
    if (!values.head) throw Error('Name the exact --head');
    const packet = checkHandoff(dir, batch, values.head);
    if (values.submit) console.log(submitDraft(packet));
    else console.log(packet);
    return;
  }
  const context = editorialContext(dir);
  if (command === 'check-facts') {
    const order = checkedOrder(dir, batch, context);
    const proofs = parse(read(join(dir, batch + '.yaml')));
    console.log(
      JSON.stringify(
        {
          facts: digest(order),
          proofs: digest(proofs),
          batch,
          records: order.records.map((r) => ({
            id: r.group,
            claims: r.claims.length,
            flags: r.flags,
            issues: r.claims.filter((c) => c.confidence !== 'supported').length,
          })),
        },
        null,
        2,
      ),
    );
    return;
  }
  if (command !== 'stage') throw Error('Unknown editing action');
  const plan = proposal(dir, batch, context);
  console.log(
    JSON.stringify(
      {
        records: plan.records,
        baseline: plan.baseline,
        related: plan.related,
        linked: plan.linked,
        localOnly: plan.localOnly,
      },
      null,
      2,
    ),
  );
  if (values.apply) {
    ensureBranch(batch);
    applyProposal(plan);
    console.log('Unpublished. Review with pnpm editorial review ' + batch);
  } else proposedFiles(plan);
}
