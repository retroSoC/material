import {createHash} from 'node:crypto';
import {repo} from '../../tools/workflow/authority';
import {LocalBudget} from '../../tools/workflow/review-budget';
import type {ReviewService} from '../../tools/workflow/independent-review';
import type {Acceptance,Checks,Controller,PullSnapshot} from '../../tools/workflow/governance';
import {parallelJobs} from '../preview-fixture';

export const now=Date.parse('2026-12-14T23:10:00Z');
const base='a'.repeat(40),head='b'.repeat(40),merged='c'.repeat(40);
const passed={status:'completed',conclusion:'success'};
export const rates={model:'simulation-v1',input:1000,cached:100,output:4000,validUntil:now+10**10};
export const usage={input_tokens:100,output_tokens:20,input_tokens_details:{cached_tokens:20}};
const branch='dev/revise-docs';

export function services(paths=['docs/guide.md'],body='A detailed explanation of the interface.') {
  const pull:PullSnapshot={repository:repo,baseRepo:repo,headRepo:repo,pr:118,open:true,draft:false,
    mergeable:true,target:'main',branch,author:'contributor',head,base,baseTree:'8'.repeat(40),
    testMerge:'9'.repeat(40),mergeTree:'7'.repeat(40),parents:[base,head],count:paths.length,
    title:'Explain the corrected review flow',body:'Check the reviewed release.',commits:['Document user actions'],
    commitCount:1,generation:'open-1',objections:false,dismissed:false,workflowApproved:true,
    strictChecks:true,oldMergerInactive:true,deleteOnMerge:false,preview:14,review:15,testedMerge:'9'.repeat(40)};
  const preview={...passed,id:14,head_sha:head,path:'.github/workflows/check.yml',event:'pull_request',
    head_branch:branch,display_title:'preview',run_attempt:1,check_suite_id:41,
    pull_requests:[{number:pull.pr,head:{sha:head,ref:branch,repo:{full_name:repo}},
      base:{sha:base,ref:'main',repo:{full_name:repo}}}],
    created_at:new Date(now-120000).toISOString(),updated_at:new Date(now-50000).toISOString()};
  const snapshot:Checks=[preview,{...preview,id:15,head_sha:base,head_branch:'main',event:'workflow_run',
    display_title:'Review preview 14 attempt 1',path:'.github/workflows/diagnose.yml',
    created_at:new Date(now-40000).toISOString()},parallelJobs(),[{id:71,name:'diagnose',conclusion:'success',
      steps:['Report failure category or verify protected associations','Inspect new engineering tools and paired tests from trusted main']
        .map(name=>({name,conclusion:'success'}))}],
    [{...passed,id:42,name:'preview',head_sha:head,check_suite:{id:41},app:{id:15368}}],now];
  const sha=createHash('sha1').update('blob '+Buffer.byteLength(body)+'\0').update(body).digest('hex');
  const calls:string[]=[],receipts:Parameters<ReviewService['record']>[0][]=[],pages:number[]=[];
  const ledger=new LocalBudget(':memory:');
  let review:Parameters<Controller['saveReview']>[0]|null=null,requests=0;
  const config:Controller={
    pull:()=>pull,evidence:()=>snapshot,
    source:{
      tree:root=>({sha:root,truncated:false,tree:root===pull.baseTree?[]:
        paths.map(path=>({path,mode:'100644',type:'blob',sha}))}),
      page:(i,size)=>{pages.push(i);return paths.slice((i-1)*size,i*size).map(filename=>({filename,status:'added'}));},
      blob:()=>Buffer.from(body),approvedForReview:()=>true,attest:()=>undefined,
    },
    review:{
      budget:ledger,rates:{...rates},now:()=>now,reviewer:'independent',contributors:[pull.author],
      timeoutMs:1000,record:r=>{receipts.push(r);},
      respond:async request=>{
        calls.push('review');
        return {id:'resp_'+(++requests),model:request.model,status:'completed',usage,
          output:[{type:'message',status:'completed',role:'assistant',content:[{type:'output_text',text:JSON.stringify({
            decision:'pass',reason:'No blocking findings.',major:false,scope:JSON.parse(request.input).scope,
          })}]}]};
      },
    },
    appId:12345,confirmation:()=>null,maintainer:id=>id==='maintainer',
    saveReview:result=>{review=result;},currentReview:()=>review,
    publish:(verdict,sha)=>{calls.push('check'); return {appId:12345,head:sha,identity:verdict.identity,success:true};},
    requestAutoMerge:request=>{calls.push('queue');return request.expectedHead===head&&request.expectedBase===base;},
  };
  return {pull,config,snapshot,calls,receipts,pages,ledger};
}

export function deployed(p:PullSnapshot,identity:string):Acceptance {
  const main={...passed,repository:repo,event:'push',path:'.github/workflows/check.yml',branch:'main',
    sha:merged,id:50,attempt:1,jobs:parallelJobs()};
  const task=(name:string,...steps:string[])=>({name,id:1,conclusion:'success',
    steps:steps.map(name=>({name,conclusion:'success'}))});
  const pages={...main,event:'workflow_run',path:'.github/workflows/pages.yml',id:51,jobs:[
    task('prepare','Verify source workflow, push, revision and checks','Check every file against the browser-tested package'),
    task('deploy','Deploy reviewed artifact'),
    task('online','Compare live language pages, feeds, index and data with the verified files'),
  ]};
  return {repository:repo,pr:p.pr,sourceRepo:repo,branch,head,base,autoMergeIdentity:identity,
    merged:true,mergedSha:merged,mergedTree:p.mergeTree,mergeParents:[base],
    main,pages,sourceRun:50,sourceAttempt:1,verifiedBundle:'a'.repeat(64),deployedBundle:'a'.repeat(64),
    deployedSha:merged,sampleCount:11,expectedSampleCount:11,onlineAccepted:true,acceptanceRun:51,acceptanceAttempt:1,
    liveHead:head,generation:p.generation,reused:false,otherPulls:0,protected:false,deleteAllowed:true,immediateDeletion:false};
}
