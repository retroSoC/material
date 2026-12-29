import { fullSha, positive, repo, requireState } from './authority.ts';
import { eligibility } from './delivery-preflight.ts';
import { verifyEvidence, type Ticket } from './merge-gate.ts';
import { verifiedPagesJob, type PreviewJob } from './preview-jobs.ts';
import { changes, coverage, fingerprint, inspectText, needsMaintainer, type Source } from './review-source.ts';
import { independentReview, reviewPolicy, type ReviewService } from './independent-review.ts';

export type PullSnapshot = {
  repository:string; baseRepo:string; headRepo:string; pr:number; open:boolean; draft:boolean;
  mergeable:boolean; target:string; branch:string; author:string; head:string; base:string;
  baseTree:string; testMerge:string; mergeTree:string; parents:string[]; count:number;
  title:string; body:string; commits:string[]; commitCount:number;
  // Fresh trusted observations, never flags read from PR text, files or a PR artifact.
  generation:string; objections:boolean; dismissed:boolean; workflowApproved:boolean;
  strictChecks:boolean; oldMergerInactive:boolean; deleteOnMerge:boolean;
  preview:number; review:number; testedMerge:string;
};
export type Checks = Parameters<typeof verifyEvidence> extends [Ticket,...infer Rest] ? Rest : never;
type Review=Awaited<ReturnType<typeof independentReview>>;
type Confirmation={identity:string; receipt:string; environment:string; approved:boolean; approver:string; expiresAt:number};
export type Controller = {
  pull(): PullSnapshot;
  evidence(): Checks;
  source: Source;
  review: ReviewService;
  // Provisioned out of band. The AI transport never receives the app or these functions.
  appId:number;
  confirmation(identity:string,receipt:string):Confirmation|null;
  maintainer(id:string):boolean;
  saveReview(review:Review,manifest:unknown):void;
  currentReview(identity:string):Review|null;
  publish(review:Review,head:string):{appId:number;head:string;identity:string;success:boolean};
  requestAutoMerge(request:{pr:number;expectedHead:string;expectedBase:string;identity:string;
    method:'SQUASH'; title:string; message:string}):boolean;
};

function writing(p:PullSnapshot){
  const items=[p.branch,p.title,p.body,...p.commits];
  // Conservative preflight. The independent reviewer also checks the prose;
  // Latin script alone cannot prove that a sentence is English.
  requireState(positive(p.commitCount)&&p.commitCount===p.commits.length,'Incomplete commit list');
  for(const item of items){
    requireState(typeof item==='string' && item.length<=12000,'Missing or oversized collaboration text');
    inspectText(item);
    const prose=item.replace(/https?:\/\/[^\s<>]+/g,'').replace(/^> .*$/gm,'')
      .replace(/“[^”\n]+”|「[^」\n]+」|"[^"\n]+"/gu,'').replace(/`[^`\n]+`/g,'');
    requireState(/[a-z]{2}/i.test(prose) && !/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(prose),
      'English collaboration required');
  }
  return items;
}

function checkPull(p:PullSnapshot,controller:Controller) {
  const now=controller.review.now();
  requireState(eligibility(p)==='ready' && positive(p.pr) && positive(p.preview) && positive(p.review) &&
    p.preview!==p.review && p.author && p.generation.trim() && p.mergeable===true &&
    p.objections===false && p.dismissed===false && p.workflowApproved===true && p.strictChecks===true &&
    p.oldMergerInactive===true && p.deleteOnMerge===false && p.branch!=='main' &&
    /^[a-zA-Z0-9][a-zA-Z0-9._/-]*$/.test(p.branch) && !p.branch.includes('..') &&
    [p.head,p.base,p.testMerge,p.mergeTree,p.baseTree].every(fullSha) && p.head!==p.base &&
    p.parents.length===2 && p.parents[0]===p.base && p.parents[1]===p.head && p.testMerge===p.testedMerge,
    'PR changed or unavailable');
  const ticket={repository:repo,target:'main',pr:p.pr,base:p.base,head:p.head,preview:p.preview,review:p.review,
    expiresAt:now+600000};
  const [preview,review,jobs,protectedJobs,checks]=controller.evidence();
  const source=preview.pull_requests[0];
  requireState(preview.head_branch===p.branch&&source?.head.ref===p.branch&&
    source.head.repo.full_name===repo&&source.base.repo.full_name===repo,
    'Wrong preview branch');
  verifyEvidence(ticket,preview,review,jobs,protectedJobs,checks,now);
}

export async function govern(controller:Controller) {
  const p=structuredClone(controller.pull());
  const state=eligibility(p);
  if(state!=='ready')return {state};
  requireState(positive(controller.appId)&&controller.appId!==15368 &&
    controller.review.contributors.includes(p.author),'Unverified app or author');
  checkPull(p,controller);
  const prose=writing(p);
  const rows=coverage(controller.source,changes(controller.source,p.baseTree,p.mergeTree,p.count));
  const manifest=rows.map(({segments,...file})=>({...file,parts:segments.map(fingerprint)}));
  const key=(snapshot:PullSnapshot)=>fingerprint([snapshot,manifest,reviewPolicy(controller.review),controller.appId]);
  const identity=key(p);
  const recheck=()=>{
    const latest=controller.pull();
    checkPull(latest,controller);
    requireState(key(latest)===identity,'Stale PR snapshot');
  };
  const previous=controller.currentReview(identity);
  const verdict=await independentReview(p.pr,identity,prose,rows,controller.review,recheck,previous);
  const receipt=fingerprint(verdict);
  if(!previous)controller.saveReview(structuredClone(verdict),manifest);
  const mandatory=needsMaintainer(rows)||verdict.major;
  function assertCurrent(){
    recheck();
    requireState(fingerprint(controller.currentReview(identity))===receipt && controller.review.budget.reconciled(p.pr),
      'Stale or replaced review');
    if(mandatory){
      const proof=controller.confirmation(identity,receipt);
      requireState(proof && proof.approved===true && proof.environment==='material-major-change' &&
        proof.identity===identity && proof.receipt===receipt && controller.maintainer(proof.approver) &&
        positive(proof.expiresAt) && proof.expiresAt>controller.review.now(),'Maintainer confirmation required');
    }
  }
  assertCurrent();
  const check=controller.publish(verdict,p.head);
  requireState(check.appId===controller.appId&&check.head===p.head&&check.identity===identity&&
    check.success===true,'Untrusted or unsuccessful final check');
  assertCurrent();
  requireState(controller.requestAutoMerge({pr:p.pr,expectedHead:p.head,expectedBase:p.base,identity,
    method:'SQUASH',title:p.title+' (#'+p.pr+')',message:'Reviewed change for '+repo+' at '+p.head+'.'})===true,
    'Automatic merge not confirmed');
  return {state:'queued',identity,mandatory,manifest,receipt};
}

type Run = {
  repository:string; event:string; path:string; branch:string; sha:string; id:number;
  attempt:number; conclusion:string; status:string; jobs:PreviewJob[];
};
export type Acceptance = {
  repository:string; pr:number; sourceRepo:string; branch:string; head:string; base:string;
  autoMergeIdentity:string; merged:boolean; mergedSha:string; mergedTree:string; mergeParents:string[];
  main:Run; pages:Run; sourceRun:number; sourceAttempt:number;
  verifiedBundle:string; deployedBundle:string; deployedSha:string;
  sampleCount:number; expectedSampleCount:number; onlineAccepted:boolean; acceptanceRun:number; acceptanceAttempt:number;
  liveHead:string; generation:string; reused:boolean; otherPulls:number; protected:boolean;
  deleteAllowed:boolean; immediateDeletion:boolean;
};
function completed(r:Run,sha:string,path:string,event:string){
  return r.repository===repo && r.event===event && r.path==='.github/workflows/'+path &&
    r.sha===sha && r.branch==='main' && positive(r.id) && positive(r.attempt) &&
    r.status==='completed' && r.conclusion==='success';
}
function step(jobs:PreviewJob[],name:string,stepName:string){
  const target=jobs.filter(job=>job.name===name);
  return target.length===1&&target[0].conclusion==='success' &&
    target[0].steps.filter(s=>s.name===stepName).length===1&&
    target[0].steps.some(s=>s.name===stepName&&s.conclusion==='success');
}

type Lease={repository:string;branch:string;expectedHead:string;pr:number;generation:string};
export function cleanup(
  reviewed:PullSnapshot, identity:string,
  load:()=>Acceptance,
  // The production implementation must atomically reject a changed/refreshed branch.
  // Reading the SHA and then calling REST DELETE by branch name is insufficient.
  deleteWithLease:(lease:Lease)=>boolean,
){
  const a=structuredClone(load());
  requireState(eligibility(reviewed)==='ready'&&positive(reviewed.pr)&&fullSha(reviewed.base)&&
    fullSha(reviewed.head)&&fullSha(reviewed.mergeTree)&&typeof reviewed.generation==='string'&&
    reviewed.generation.trim()&&reviewed.branch&&a.repository===repo&&a.sourceRepo===repo &&
    a.pr===reviewed.pr && a.branch===reviewed.branch && a.branch!=='main' && a.head===reviewed.head &&
    a.base===reviewed.base && a.merged===true && fullSha(a.mergedSha) &&
    a.mergeParents.length===1&&a.mergeParents[0]===a.base&&a.mergedTree===reviewed.mergeTree &&
    /^[a-f0-9]{64}$/.test(identity) && a.autoMergeIdentity===identity,'Unconfirmed merge association');
  requireState(completed(a.main,a.mergedSha,'check.yml','push')&&verifiedPagesJob(a.main.jobs,false) &&
    completed(a.pages,a.mergedSha,'pages.yml','workflow_run')&&a.pages.id!==a.main.id&&
    a.sourceRun===a.main.id&&a.sourceAttempt===a.main.attempt&&a.deployedSha===a.mergedSha&&
    /^[a-f0-9]{64}$/.test(a.verifiedBundle)&&a.deployedBundle===a.verifiedBundle&&
    step(a.pages.jobs,'prepare','Verify source workflow, push, revision and checks')&&
    step(a.pages.jobs,'prepare','Check every file against the browser-tested package')&&
    step(a.pages.jobs,'deploy','Deploy reviewed artifact')&&
    step(a.pages.jobs,'online','Compare live language pages, feeds, index and data with the verified files')&&
    a.onlineAccepted===true&&a.acceptanceRun===a.pages.id&&a.acceptanceAttempt===a.pages.attempt&&
    a.expectedSampleCount===11&&a.sampleCount===a.expectedSampleCount,
    'Incomplete production acceptance');
  requireState(a.liveHead===a.head&&fullSha(a.head)&&a.reused===false&&a.generation===reviewed.generation&&
    a.otherPulls===0&&a.protected===false&&a.deleteAllowed===true&&a.immediateDeletion===false&&
    fingerprint(load())===fingerprint(a),'Keep branch. Check current ownership and protection.');
  requireState(deleteWithLease({repository:repo,pr:a.pr,branch:a.branch,expectedHead:a.head,generation:a.generation})===true,
    'Conditional deletion was refused');
}
