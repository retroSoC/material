import { parseArgs } from 'node:util';
import { windowSchema } from '../../schemas/intake';
import { reader } from './http';
import { sources } from './registry';
import { withState, runCollection } from './state';

const dir = '.intake';
const {positionals,values}=parseArgs({allowPositionals:true,options:{
  since:{type:'string'}, until:{type:'string'}, source:{type:'string'},
  'dry-run':{type:'boolean'}, resume:{type:'boolean'},
}});
const command=positionals.join(' ');
if(command==='sources check'){
  console.table(sources().map(({id,entity,adapter,language,enabled,interval,pauseAfter})=>
    ({id,entity,adapter,language,enabled,interval,pauseAfter})));
}else if(command==='collect'){
  const feeds=sources().filter(f=>!values.source || f.id===values.source);
  if(!feeds.length || (values.resume&&!values.source))throw Error('Use --source <registered-id> for a single feed or resume');
  const dryRun=values['dry-run']===true;
  const run=await withState(dir,dryRun,async (state,save)=>{
    const until=values.until ?? new Date().toISOString().slice(0,10);
    const oldest=[until,...feeds.map(f=>state.sources[f.id]?.through??until)].sort()[0];
    const since=values.since??new Date(Date.parse(oldest)-6*86400000).toISOString().slice(0,10);
    return runCollection(feeds,windowSchema.parse({since,until}),reader(),state,save,{dryRun,resume:values.resume});
  });
  console.log(JSON.stringify(run,null,2));
  if(run.sources.some(s=>s.result==='failed'||s.result==='paused'))process.exitCode=1;
}else throw Error('Usage: pnpm intake sources check | collect [--source id] [--since YYYY-MM-DD --until YYYY-MM-DD] [--dry-run] [--resume]');
