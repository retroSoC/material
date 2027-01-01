import { languages } from '../../../../../schemas/archive';
import { programChunks } from '../../../lib/program-catalog';
import type { APIRoute } from 'astro';

export function getStaticPaths() {
  return languages.flatMap(lang=>programChunks(lang).map(({key,rows})=>({
    params:{lang,part:key},props:{key,rows},
  })));
}
export const GET:APIRoute = ({props})=>Response.json(props);
