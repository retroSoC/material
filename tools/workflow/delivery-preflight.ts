// Read-only cloud observer. Untrusted text is never printed or interpreted.
import { fullSha, positive, read, repo, requireState } from './authority.ts';

type Observed = {
  repository:string; baseRepo:string; headRepo:string; target:string;
  open:boolean; draft:boolean;
};

export function eligibility(p:Observed) {
  if(p.repository!==repo||p.baseRepo!==repo||p.target!=='main')return 'unsupported';
  if(p.headRepo!==repo)return 'external';
  if(typeof p.open!=='boolean'||typeof p.draft!=='boolean')return 'unsupported';
  if(p.open!==true)return 'closed';
  return p.draft?'draft':'ready';
}

export function observe(env:NodeJS.ProcessEnv, get:typeof read) {
  requireState(env.GITHUB_REPOSITORY===repo&&env.GITHUB_REPOSITORY_ID==='1509356844'&&
    env.GITHUB_REF==='refs/heads/main'&&env.GITHUB_REF_PROTECTED==='true'&&
    env.GITHUB_WORKFLOW_REF===repo+'/.github/workflows/material-delivery.yml@refs/heads/main'&&
    fullSha(env.GITHUB_SHA)&&get('branches/main').commit.sha===env.GITHUB_SHA,
    'Untrusted preflight context');
  const pr=Number(env.PR_NUMBER);
  if(env.GITHUB_EVENT_NAME==='push')return 'Main advanced. Previous authorizations must be rechecked.';
  if(env.GITHUB_EVENT_NAME==='workflow_run'){
    const id=Number(env.OBSERVED_RUN);
    requireState(positive(id),'No workflow run');
    const run=get('actions/runs/'+id);
    requireState(run.id===id&&run.head_repository.full_name===repo&&run.head_sha===env.GITHUB_SHA&&
      run.event==='workflow_run'&&run.head_branch==='main'&&run.conclusion==='success'&&
      ['.github/workflows/diagnose.yml','.github/workflows/pages.yml'].includes(run.path),'Invalid source workflow');
    return 'Observed completed workflow '+id+'. Further verification required.';
  }
  requireState(positive(pr)&&['pull_request_target','workflow_dispatch'].includes(env.GITHUB_EVENT_NAME??''),
    'Missing PR identity');
  const p=get('pulls/'+pr);
  // GitHub keeps the pre-merge base on closed PRs. A close notification is
  // terminal and must not be treated as new evidence for review or deletion.
  if(p.number===pr && p.state==='closed' && p.base.repo.full_name===repo && p.base.ref==='main' &&
      p.head.repo?.full_name===repo && fullSha(p.head.sha) && fullSha(p.base.sha))
    return 'PR #'+pr+' · closed. Not eligible. Observation only.';
  requireState(p.number===pr&&p.state==='open'&&p.base.sha===env.GITHUB_SHA&&fullSha(p.head.sha)&&
    typeof p.draft==='boolean','Changed revision');
  const state=eligibility({repository:repo,headRepo:p.head.repo?.full_name,baseRepo:p.base.repo.full_name,
    target:p.base.ref,open:p.state==='open',draft:p.draft});
  return 'PR #'+pr+' at '+p.head.sha+' against '+p.base.sha+' · '+state+'. Observation only.';
}

if(import.meta.main) {
  try{console.log(observe(process.env,read));}
  catch{console.error('Unable to verify trusted preflight. Keep the pull request and branch.');process.exitCode=1;}
}
