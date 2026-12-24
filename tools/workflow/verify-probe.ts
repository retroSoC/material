// This local verifier uses the maintainer's existing read access. The App
// has no administration or rule-suite permissions. Never infer a policy
// denial from an HTTP status, translated error text or CLI exit code.
import { execFileSync } from 'node:child_process';
import { fullSha, operator, positive, repo, requireState } from './authority.ts';

type Suite = {
  id: number; ref: string; actor_name: string; result: string; after_sha: string;
  before_sha: string; repository_id: number;
  rule_evaluations: { rule_source: { id: number }; rule_type: string; result: string }[];
};

export function verifySuite(suite: Suite, run: number, base: string, denied: boolean) {
  const name = (denied ? 'dev/denied-writer-probe-' : 'dev/agent-probe-') + run;
  requireState(positive(run) && fullSha(base) && suite.repository_id === 1509356844 &&
    suite.actor_name === 'retrosoc-material-writer[bot]' && suite.ref === 'refs/heads/' + name &&
    suite.before_sha === '0'.repeat(40) && suite.after_sha === base &&
    suite.result === (denied ? 'fail' : 'bypass') &&
    suite.rule_evaluations.some(r => r.rule_source.id === (denied ? 30408129 : 30408132) &&
      r.rule_type === 'creation' && r.result === 'fail'), 'Unconfirmed creation rule');
}

function get(path: string) {
  return JSON.parse(execFileSync('gh', ['api', '--hostname', 'github.com', 'repos/' + repo + '/' + path],
    { stdio: 'pipe', encoding: 'utf8', timeout: 15_000 }));
}

if (import.meta.main) {
  try {
    const id = Number(process.argv[2]);
    requireState(!process.env.CI && !process.env.GITHUB_ACTIONS && positive(id), 'Use local gh');
    const run = get('actions/runs/' + id);
    requireState(run.actor.id === operator && run.path === '.github/workflows/material-writer.yml' &&
      run.event === 'workflow_dispatch' && run.head_branch === 'main' && run.conclusion === 'success' &&
      run.run_attempt === 1 && run.id === id, 'Not a completed probe');
    const suites = ['dev/denied-writer-probe-', 'dev/agent-probe-'].map((prefix, i) => {
      const ref = 'refs/heads/' + prefix + id;
      const list = get('rulesets/rule-suites?ref=' + encodeURIComponent(ref) + '&per_page=2');
      requireState(list.length === 1 && positive(list[0].id), 'Missing or ambiguous rule suite');
      verifySuite(get('rulesets/rule-suites/' + list[0].id), id, run.head_sha, i === 0);
      const refs = get('git/matching-refs/heads/' + prefix + id);
      requireState(i === 0 ? refs.length === 0 :
        refs.length === 1 && refs[0].ref === ref && refs[0].object.sha === run.head_sha, 'Unexpected refs');
      return list[0].id;
    });
    console.log(JSON.stringify({ run: id, base: run.head_sha, denied: suites[0], permitted: suites[1] }));
  } catch {
    console.error('Probe unverified. Inspect the run, both rule suites and both refs before enabling handoff.');
    process.exitCode = 1;
  }
}
