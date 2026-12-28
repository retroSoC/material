import type { Language } from '../../../schemas/archive';
import { trace } from './trace';
import { readEdition } from './read-edition';

export async function readTrace(ids:string[],lang:Language,revision:number,signal:AbortSignal) {
  const {data,delta,languages}=await readEdition(revision,signal);
  if (!languages.includes(lang)) throw Error('Language unavailable in this edition');
  return trace(data,ids,lang,delta);
}
