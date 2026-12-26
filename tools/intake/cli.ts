import { sources } from './registry';

const args = process.argv.slice(2);
if (args.join(' ') !== 'sources check') throw new Error('Usage: pnpm intake sources check');
console.table(sources().map(({id,entity,adapter,language,enabled,interval,pauseAfter})=>
  ({id,entity,adapter,language,enabled,interval,pauseAfter})));
