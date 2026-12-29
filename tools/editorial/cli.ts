import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { languages } from '../../schemas/archive';
import { batches, glossary, slug } from './batch';
import { history, replay, latestReview } from './history';
import { applyTranslation, translation } from './translation';
import { batchStatuses, candidates, prepareReview, recordReview } from './review';
import { materialize } from './output';

const usage = `pnpm editorial <command>
  status | validate | history
  translate <record-id> <target zh|zh-tw|en|ja>    prepare a translation packet
  apply <record-id> <target zh|zh-tw|en|ja>        apply only the translated text
  review <batch>                                prepare a four-language review form
  decide <batch>                         record the editor's completed form
  publish <batch...> --reason <public change note>
  withdraw <record-id> --editor <name> --reason <public change note>
  build                                  rebuild the last local release
No command deploys a site or calls a translation service.`;

async function run([cmd = 'status', ...args]: string[]) {
  const root = process.cwd();
  if (['help', '--help', '-h'].includes(cmd)) {
    console.log(usage);
    return;
  }
  if (cmd === 'build' && !args.length) {
    console.log(await materialize(root));
    return;
  }
  const log = history(root);
  const state = replay(log);
  if (cmd === 'history' && !args.length) {
    console.table(
      log.map(({ sequence, createdAt, action }) => ({
        sequence,
        createdAt,
        action: action.kind,
        records:
          action.kind === 'withdraw' ? action.target : action.batches.map((b) => b.snapshot.name).join(', '),
        editor:
          action.kind === 'withdraw' ? action.editor : action.batches.map((b) => b.review.editor).join(', '),
        reason: action.reason,
      })),
    );
    return;
  }
  if ((cmd === 'status' || cmd === 'validate') && !args.length) {
    const list = batches(root);
    glossary(root);
    const dir = join(root, 'editorial/reviews');
    if (existsSync(dir))
      for (const file of readdirSync(dir)) {
        const batch = list.find((b) => b.name + '.json' === file);
        if (!batch || latestReview(root, batch.name)?.batch !== batch.name)
          throw new Error('Unexpected receipt: ' + file);
      }
    const rows = batchStatuses(root, state, list);
    console.table(rows);
    console.log('Active public batches:', state.active.size, '· Revision:', state.last?.sequence ?? 0);
    if (state.legacy || state.trilingual)
      console.log('The active history needs a language migration. Review and publish all active batches together before serving a four-language edition.');
    if (cmd === 'validate' && rows.some((r) => r.status === 'incomplete'))
      throw new Error('Invalid batch reference or four-language input');
    return;
  }
  if ((cmd === 'translate' || cmd === 'apply') && args.length === 2) {
    const lang = z.enum(languages).parse(args[1]);
    if (cmd === 'translate') console.log(translation(root, args[0], lang));
    else {
      applyTranslation(root, args[0], lang);
      console.log('Draft updated. Review all four languages before publication.');
    }
    return;
  }
  if (cmd === 'review' && args.length === 1) {
    console.log(prepareReview(root, state, args[0]));
    return;
  }
  if (cmd === 'decide' && args.length === 1) {
    console.log(recordReview(root, state, args[0]));
    return;
  }
  if (cmd === 'publish' && args.length >= 3 && args.at(-2) === '--reason') {
    console.log(await materialize(root, candidates(root, state, args.slice(0, -2), args.at(-1)!)));
    return;
  }
  if (cmd === 'withdraw' && args.length === 5 && args[1] === '--editor' && args[3] === '--reason') {
    console.log(
      await materialize(root, {
        kind: 'withdraw',
        target: slug.parse(args[0]),
        editor: args[2],
        reason: args[4],
      }),
    );
    return;
  }
  throw new Error(usage);
}
run(process.argv.slice(2)).catch((e) => {
  console.error((e as Error).message);
  process.exitCode = 1;
});
