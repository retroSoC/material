import type { Language } from '../../../schemas/archive';
import { trace } from './trace';
import { readEdition } from './read-edition';

export async function readTrace(ids:string[],lang:Language,revision:number,signal:AbortSignal) {
  const {data,delta}=await readEdition(revision,signal);
  return trace(data,ids,lang,delta);
}
