import {it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {parse} from 'yaml';
import {cleanup,govern} from '../../tools/workflow/governance';
import {observe} from '../../tools/workflow/delivery-preflight';
import {repo} from '../../tools/workflow/authority';
import {changes} from '../../tools/workflow/review-source';
import {services,now,deployed} from './fixture';

it('links the full 138-file review to CI, protected review, approval and leased cleanup',async()=>{
  const paths=Array.from({length:138},(_,i)=>'content/wiki/p'+i+'/ja.md');
  const {pull,config,calls,pages,receipts}=services(paths,'日本語の本文');
  const result=await govern(config);
  expect(result.state).toBe('queued');
  expect(result.mandatory).toBe(false);
  expect(result.manifest?.map(row=>row.path)).toEqual(paths.sort());
  expect(result.manifest?.every(row=>row.parts.length===1)).toBe(true);
  expect(pages).toEqual([1,2]);
  expect(receipts.length).toBeGreaterThan(1);
  expect(receipts.every(r=>r.identity===result.identity&&r.cost===162000)).toBe(true);
  expect(calls.slice(-2)).toEqual(['check','queue']);
  const live=deployed(pull,result.identity!);
  const remove=vi.fn(()=>true);
  cleanup(pull,result.identity!,()=>live,remove);
  expect(remove).toHaveBeenCalledWith({repository:repo,pr:118,branch:pull.branch,
    expectedHead:pull.head,generation:pull.generation});
});

it('reconciles GitHub pagination against complete trusted trees beyond the REST limit',()=>{
  const paths=Array.from({length:3001},(_,i)=>'docs/p'+i+'.md');
  const {pull,config,pages}=services(paths);
  const list=()=>changes(config.source,pull.baseTree,pull.mergeTree,pull.count);
  expect(list()).toHaveLength(3001);
  expect(pages).toHaveLength(30);
  config.source.page=()=>[];
  expect(list).toThrow(/Partial/);
  config.source.tree=sha=>({sha,truncated:true,tree:[]});
  expect(list).toThrow(/Incomplete/);
});

it('checks every segment and requires separate reproducible proofs for generated and reviewed files',async()=>{
  const {config,calls}=services(['docs/changes.md','editorial/history/000106.json',
    'schemas/archive.schema.json','site/src/assets/fonts/klee.woff2'],'あ'.repeat(15000));
  await expect(govern(config)).rejects.toThrow(/verification/);
  expect(calls).toEqual([]);
  config.source.attest=()=> 'a'.repeat(64);
  await expect(govern(config)).rejects.toThrow(/Maintainer/);
  config.confirmation=(identity,receipt)=>({identity,receipt,approver:'maintainer',environment:'material-major-change',
    approved:true,expiresAt:now+60000});
  const approved=await govern(config);
  expect(approved.mandatory).toBe(true);
  expect(approved.manifest?.find(m=>m.kind==='source')?.parts.length).toBeGreaterThan(2);
  expect(approved.manifest?.filter(m=>m.proof).map(m=>m.kind).sort()).toEqual(['font','generated','receipt']);
});

it('requires current authorization for policy changes and unknown paths',async()=>{
  for(const file of ['.github/workflows/pages.yml','schemas/archive.ts','unknown.bin']){
    const {config,calls}=services([file]);
    config.confirmation=(identity,receipt)=>({identity,receipt,environment:'material-major-change',approver:'maintainer',approved:true,expiresAt:now});
    await expect(govern(config)).rejects.toThrow(/Maintainer/);
    config.confirmation=()=>({identity:'old',receipt:'old',environment:'material-major-change',approver:'maintainer',approved:true,expiresAt:now+1000});
    await expect(govern(config)).rejects.toThrow(/Maintainer/);
    expect(calls).not.toContain('check');
  }
});

it('skips drafts, closed PRs and forks and denies conflicts, non-English engineering text or stale checks before spending',async()=>{
  for(const patch of [{open:false},{draft:true},{headRepo:'fork'}]){
    const {config,pull,calls}=services();
    Object.assign(pull,patch);
    expect((await govern(config)).state).not.toBe('queued');
    expect(calls).toEqual([]);
  }
  for(const update of [{mergeable:false},{review:17},{title:'修订译文'},{body:'修改说明'},
    {head:'e'.repeat(40)},{branch:'dev/日本語'},{testMerge:'d'.repeat(40)},{base:'f'.repeat(40)},
    {objections:true},{dismissed:true},{oldMergerInactive:false},{deleteOnMerge:true},{strictChecks:false}]){
    const {pull,config,calls}=services();
    Object.assign(pull,update);
    await expect(govern(config)).rejects.toThrow();
    expect(calls).toEqual([]);
  }
  const {snapshot,config,calls}=services();
  snapshot[1].display_title='Review preview 14 attempt 2';
  await expect(govern(config)).rejects.toThrow(/preview/);
  expect(calls).toEqual([]);
});

it('never forwards private content or lets a reviewer inspect their own work',async()=>{
  for(const path of ['.env.local','data/library/entries.jsonl','.intake/report.yaml','config/credentials.json','secrets/key.pem']){
    const {config,calls}=services([path]);
    await expect(govern(config)).rejects.toThrow(/Private/);
    expect(calls).toEqual([]);
  }
  const {config,calls}=services(undefined,'password = '+ 'A'.repeat(20));
  await expect(govern(config)).rejects.toThrow(/Sensitive/);
  expect(calls).toEqual([]);
  const self=services();
  self.config.review.reviewer=self.pull.author;
  await expect(govern(self.config)).rejects.toThrow(/independent/);
  expect(self.calls).toEqual([]);
  const missing=services();
  missing.config.source.approvedForReview=()=>false;
  await expect(govern(missing.config)).rejects.toThrow(/disclosure/);
  expect(missing.calls).toEqual([]);
});

it('records charged failures, rejects forged scopes and holds uncertain charges on timeout',async()=>{
  for(const invalid of [{decision:'block'},{scope:'untrusted'},{execute:'merge'}]){
    const {config,calls,ledger,pull}=services();
    const respond=config.review.respond;
    config.review.respond=async(...args)=>{
      const reply=await respond(...args) as {output:{content:{text:string}[]}[]};
      const msg=reply.output[0].content[0];
      msg.text=JSON.stringify({...JSON.parse(msg.text),...invalid});
      return reply;
    };
    await expect(govern(config)).rejects.toThrow();
    expect(calls).toEqual(['review']);
    expect(ledger.reconciled(pull.pr)).toBe(true);
  }
  const {config,calls,ledger,pull}=services();
  config.review.timeoutMs=10;
  config.review.respond=async()=>new Promise(()=>{});
  await expect(govern(config)).rejects.toThrow(/timed out/);
  expect(ledger.reconciled(pull.pr)).toBe(false);
  await expect(govern(config)).rejects.toThrow(/Unresolved/);
  expect(calls).toEqual([]);
});

it('rechecks generations, approvals and selected evidence before requesting a merge',async()=>{
  for(const patch of [{base:'d'.repeat(40)},{head:'a'.repeat(40)},{generation:'reopened'},{draft:true},{dismissed:true}]){
    const {config,pull,calls}=services();
    const post=config.publish;
    config.publish=(...args)=>{Object.assign(pull,patch);return post(...args);};
    await expect(govern(config)).rejects.toThrow();
    expect(calls).not.toContain('queue');
  }
  const {config,calls}=services();
  config.currentReview=()=>null;
  await expect(govern(config)).rejects.toThrow(/replaced/);
  expect(calls).not.toContain('check');
  const wrongApp=services();
  wrongApp.config.publish=(r,head)=>({identity:r.identity,head,appId:999,success:true});
  await expect(govern(wrongApp.config)).rejects.toThrow(/Untrusted/);
  expect(wrongApp.calls).not.toContain('queue');
});

it('retains a branch on partial acceptance, unrelated CI, new commits or usage by another PR',()=>{
  const {pull}=services(),identity='d'.repeat(64),a=deployed(pull,identity);
  const remove=vi.fn(()=>true);
  for(const patch of [{sourceRepo:'external'},{autoMergeIdentity:'fake'},{protected:true},{otherPulls:1},
    {generation:'reused'},{reused:true},{liveHead:'e'.repeat(40)},{deleteAllowed:false},{sourceAttempt:2},
    {deployedSha:pull.head},{deployedBundle:'b'.repeat(64)},{onlineAccepted:false},{sampleCount:9},
    {pages:{...a.pages,event:'workflow_dispatch'}},{acceptanceAttempt:2},{pages:{...a.pages,jobs:a.pages.jobs.slice(0,2)}},
    {main:{...a.main,event:'workflow_dispatch'}},{main:{...a.main,jobs:a.main.jobs.slice(0,3)}}]){
    expect(()=>cleanup(pull,identity,()=>({...a,...patch}),remove)).toThrow();
  }
  let n=0;
  expect(()=>cleanup(pull,identity,()=>++n===1?a:{...a,otherPulls:1},remove)).toThrow();
  expect(remove).not.toHaveBeenCalled();
  expect(()=>cleanup(pull,identity,()=>a,()=>false)).toThrow(/refused/);
});

it('keeps the observation workflow read-only, disabled by default and bound to protected main',()=>{
  const raw=readFileSync('.github/workflows/material-delivery.yml','utf8');
  const wf=parse(raw),job=wf.jobs.observe;
  expect(job.if).toContain("vars.MATERIAL_DELIVERY == 'observe'");
  expect(job.if).toContain('github.event.pull_request.head.repo.full_name');
  expect(wf.permissions).toEqual({});
  expect(Object.values(job.permissions).every(p=>p==='read')).toBe(true);
  expect(raw).not.toMatch(/secrets\.|: write|pull_request\.head\.sha|pnpm (?:install|exec)|APP_TOKEN/);
  expect(job.steps[0].with.ref).toBe('${{ github.sha }}');
  expect(job.steps[0].with['persist-credentials']).toBe(false);
  const env={GITHUB_REPOSITORY:repo,GITHUB_REPOSITORY_ID:'1509356844',GITHUB_REF:'refs/heads/main',
    GITHUB_REF_PROTECTED:'true',GITHUB_WORKFLOW_REF:repo+'/.github/workflows/material-delivery.yml@refs/heads/main',
    GITHUB_SHA:'a'.repeat(40),PR_NUMBER:'7',GITHUB_EVENT_NAME:'pull_request_target'};
  const get=(path:string)=>path==='branches/main'?{commit:{sha:env.GITHUB_SHA}}:{
    number:7,state:'open',draft:false,base:{repo:{full_name:repo},ref:'main',sha:env.GITHUB_SHA},
    head:{repo:{full_name:repo},sha:'b'.repeat(40)}};
  expect(observe(env,get)).toContain('ready');
  const old=(state:string)=>(path:string)=>path==='branches/main'?get(path):{
    ...get(path),state,base:{repo:{full_name:repo},ref:'main',sha:'d'.repeat(40)}};
  expect(observe(env,old('closed'))).toContain('closed. Not eligible');
  expect(()=>observe(env,old('open'))).toThrow('Changed revision');
  expect(()=>observe(env,old('unknown'))).toThrow('Changed revision');
  expect(()=>observe({...env,GITHUB_SHA:'c'.repeat(40)},get)).toThrow();
});
it('accepts a quoted local term in English prose, never a quote alone',async()=>{
  const {config,pull}=services();
  pull.body='Check both “テープアウト” and its half-width spelling.';
  expect((await govern(config)).state).toBe('queued');
  pull.body='“テープアウト”';
  await expect(govern(config)).rejects.toThrow(/English/);
});

it('resumes a trusted major review without new charges and binds the approval to the exact receipt',async()=>{
  const {config,calls}=services(['tools/workflow/authority.ts']);
  let first='';
  config.confirmation=(_,receipt)=>{first=receipt;return null;};
  await expect(govern(config)).rejects.toThrow(/Maintainer/);
  const sent=calls.length;
  config.confirmation=identity=>({identity,receipt:first,environment:'material-major-change',
    approved:true,approver:'maintainer',expiresAt:now+100});
  expect((await govern(config)).state).toBe('queued');
  expect(calls.filter(c=>c==='review').length).toBe(sent);
  const current=config.currentReview;
  config.currentReview=id=>{
    const stored=structuredClone(current(id)!);
    stored.receipts[0].reason='Different rationale.';
    return stored;
  };
  await expect(govern(config)).rejects.toThrow(/Maintainer/);
  config.review.reviewer='replacement';
  await expect(govern(config)).rejects.toThrow(/prior review/);
  expect(calls.filter(c=>c==='queue')).toHaveLength(1);
});

it('denies over-budget PRs before dispatch, even after a new push',async()=>{
  const {config,pull,calls,ledger}=services();
  const rates=config.review.rates;
  ledger.reserve(pull.pr,'old-run',1996000,1000,rates,now);
  ledger.settle('old-run',{input_tokens:1996000,output_tokens:1000,input_tokens_details:{cached_tokens:0}});
  await expect(govern(config)).rejects.toThrow(/budget/);
  expect(calls).toEqual([]);
});

it('requires explicit non-draft status and a nonempty branch generation',async()=>{
  const {config,pull,calls}=services(), identity='e'.repeat(64),remove=vi.fn(()=>true);
  for(const patch of [{open:undefined},{draft:null},{draft:undefined}]){
    config.pull=()=>Object.assign({...pull},patch);
    expect((await govern(config)).state).toBe('unsupported');
  }
  expect(calls).toEqual([]);
  const noGeneration={...pull,generation:''};
  expect(()=>cleanup(noGeneration,identity,()=>deployed(noGeneration,identity),remove)).toThrow();
  expect(remove).not.toHaveBeenCalled();
});

it('binds CI evidence to the repo, head branch and attempt',async()=>{
  const {config,snapshot,calls}=services();
  snapshot[0].pull_requests[0].head.repo.full_name='external/fork';
  await expect(govern(config)).rejects.toThrow(/branch/);
  snapshot[0].pull_requests[0].head.repo.full_name=repo;
  snapshot[0].run_attempt=2;
  await expect(govern(config)).rejects.toThrow(/unsuccessful/);
  expect(calls).toEqual([]);
});
