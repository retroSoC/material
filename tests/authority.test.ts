import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { checkContext, operator, repo, verifyMain } from '../tools/workflow/authority';
import { verifySuite } from '../tools/workflow/verify-probe';
import { matchRelease, parseRelease } from '../tools/workflow/branch-writer';
import { prepareRelease } from '../tools/workflow/handoff-evidence';

const base = 'a'.repeat(40), head = 'b'.repeat(40);
const ticket = { task: 'schema', pr: 17, base, head, scope: 'schema' as const, attempts: 1, expiresAt: 601000 };
const pull = {
  number: 17, state: 'open', user: { id: operator },
  base: { repo: { full_name: repo }, ref: 'main', sha: base },
  head: { repo: { full_name: repo }, ref: 'dev/agent-schema', sha: head },
};
const at = 1000;
const workflow = 'material-writer.yml';
const context = {
  GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: repo, GITHUB_REPOSITORY_ID: '1509356844',
  GITHUB_REF: 'refs/heads/main', GITHUB_REF_PROTECTED: 'true', GITHUB_EVENT_NAME: 'workflow_dispatch',
  GITHUB_WORKFLOW_REF: repo + '/.github/workflows/' + workflow + '@refs/heads/main',
  GITHUB_ACTOR_ID: String(operator), GITHUB_ACTOR: 'operator', GITHUB_TRIGGERING_ACTOR: 'operator',
  GITHUB_RUN_ATTEMPT: '1', GITHUB_SHA: base, GITHUB_RUN_ID: '123456789',
};

describe('protected dispatch', () => {
  it('requires both real rules with the expected actor, ID, revision and decision', () => {
    for (const denied of [true, false]) {
      const suite = { id: 1, actor_name: 'retrosoc-material-writer[bot]', repository_id: 1509356844,
        ref: 'refs/heads/dev/' + (denied ? 'denied-writer' : 'agent') + '-probe-12',
        before_sha: '0'.repeat(40), after_sha: base, result: denied ? 'fail' : 'bypass',
        rule_evaluations: [{ rule_source: { id: denied ? 30408129 : 30408132 }, rule_type: 'creation', result: 'fail' }] };
      verifySuite(suite, 12, base, denied);
      for (const change of [{ actor_name: 'user' }, { result: 'pass' }, { after_sha: head },
        { before_sha: head }, { rule_evaluations: [] }, { ref: 'refs/heads/main' }]) {
        expect(() => verifySuite({ ...suite, ...change }, 12, base, denied)).toThrow();
      }
      expect(() => verifySuite(suite, 13, base, denied)).toThrow();
    }
  });

  it('rejects alternate callers, retries, different workflows and unprotected refs', () => {
    checkContext(context, workflow);
    for (const change of [
      { GITHUB_REF: 'refs/heads/dev/task' }, { GITHUB_EVENT_NAME: 'pull_request_target' },
      { GITHUB_REPOSITORY_ID: '2' }, { GITHUB_REF_PROTECTED: 'false' }, { GITHUB_ACTOR_ID: '7' },
      { GITHUB_WORKFLOW_REF: 'other' }, { GITHUB_TRIGGERING_ACTOR: 'other' },
      { GITHUB_RUN_ATTEMPT: '2' }, { GITHUB_SHA: 'main' }, { GITHUB_RUN_ID: 'untrusted' },
    ]) expect(() => checkContext({ ...context, ...change }, workflow)).toThrow();
    expect(() => checkContext(context, 'material-merge.yml')).toThrow();
  });

  it('requires both the independent update restriction and the original strict preview rules', () => {
    const original = ['deletion', 'non_fast_forward', 'pull_request'].map(type => ({ type, ruleset_id: 30390106 }));
    const boundary = { type: 'update', ruleset_id: 30408126 };
    const checks = { type: 'required_status_checks', ruleset_id: 30390106, parameters: {
      strict_required_status_checks_policy: true, required_status_checks: [{ context: 'preview', integration_id: 15368 }],
    } };
    const rules = [...original, boundary, checks];
    verifyMain(rules);
    for (const rule of rules) expect(() => verifyMain(rules.filter(item => item !== rule))).toThrow();
    for (const change of [{ strict_required_status_checks_policy: false },
      { required_status_checks: [{ context: 'preview', integration_id: 1 }] }]) {
      expect(() => verifyMain([...original, boundary, { ...checks, parameters: { ...checks.parameters, ...change } }])).toThrow();
    }
  });

  it('does not give the normal preview or inspector a signing identity', () => {
    const read = (name: string) => parse(readFileSync('.github/workflows/' + name, 'utf8'));
    const config = read(workflow);
    expect(Object.keys(config.on).sort()).toEqual(['schedule', 'workflow_dispatch']);
    checkContext({ ...context, OPERATION: 'maintain', GITHUB_EVENT_NAME: 'schedule' }, workflow);
    expect(() => checkContext({ ...context, OPERATION: 'repair', GITHUB_EVENT_NAME: 'schedule' }, workflow)).toThrow();
    expect(config.permissions).toEqual({});
    const writer = config.jobs.writer;
    expect(writer.if).toContain('github.run_attempt == 1');
    expect(writer.if).toContain('MATERIAL_WRITER_MODE');
    expect(writer.environment).toEqual({ name: 'material-writer', deployment: false });
    expect(writer.permissions).toEqual({ contents: 'read', actions: 'read', 'pull-requests': 'read', 'id-token': 'write' });
    const [checkout, setup, preflight, issuer, reserve] = writer.steps;
    for (const action of [checkout, setup, issuer]) expect(action.uses).toMatch(/@[a-f0-9]{40}$/);
    expect(checkout.with.ref).toBe('${{ github.sha }}');
    expect(checkout.with['persist-credentials']).toBe(false);
    expect(preflight.env.APP_TOKEN).toBeUndefined();
    expect(issuer.with).toEqual({ 'client-id': 'Iv23likZyuP8I12PhoFb', owner: 'retroSoC',
      repositories: 'material', 'permission-contents': 'write' });
    expect(reserve.env.APP_TOKEN).toBe('${{ steps.writer.outputs.token }}');
    for (const job of writer.steps) if (job.run) expect(job.run).not.toContain('${{');
    for (const name of ['check.yml', 'diagnose.yml', 'inspect.yml']) {
      const other = read(name);
      for (const item of [other, ...Object.values(other.jobs) as { permissions?: Record<string, string> }[]]) {
        expect(Object.values(item.permissions ?? {})).not.toContain('write');
      }
    }
  });
});

describe('one reservation per published task revision', () => {
  it('binds a fresh observation to the exact owner, PR, scope and expected head', () => {
    const evidence = { repository: repo, task: ticket.task, pr: ticket.pr, branch: pull.head.ref, owner: operator,
      base, head, scope: ticket.scope, requestedAttempts: 1, observedAt: new Date(at).toISOString(),
      ownerReleased: false, canWrite: false } as const;
    expect(prepareRelease(evidence, head, at)).toEqual(ticket);
    expect(() => prepareRelease(evidence, base, at)).toThrow();
    expect(() => prepareRelease({ ...evidence, observedAt: 'invalid' }, head, at)).toThrow();
    expect(() => prepareRelease(evidence, head, at + 61000)).toThrow();
    expect(() => prepareRelease({ ...evidence, branch: 'dev/other' }, head, at)).toThrow();
    expect(matchRelease(ticket, pull, at)).toBe('dev/agent-claim-17-' + head);
    expect(matchRelease({ ...ticket, attempts: 2 }, pull, at)).toBe(matchRelease(ticket, pull, at));
  });

  it('will not interpret free text or extra fields as authority', () => {
    expect(parseRelease(JSON.stringify(ticket), base, at)).toEqual(ticket);
    for (const change of [{ attempts: 0 }, { attempts: 3 }, { task: 'claim-fake' }, { task: 'probe-a' },
      { task: 'main/ref' }, { head: base }, { base: head }, { scope: 'all' }, { body: 'approved' },
      { expiresAt: at }, { expiresAt: at + 11 * 60000 }]) {
      expect(() => parseRelease(JSON.stringify({ ...ticket, ...change }), base, at)).toThrow();
    }
  });

  it('denies revoked or changed requests before creating a ref', () => {
    for (const change of [{ number: 18 }, { state: 'closed' }, { user: { id: 7 } },
      { base: { ...pull.base, sha: head } }, { head: { ...pull.head, sha: base } },
      { head: { ...pull.head, ref: 'main' } }, { head: { ...pull.head, repo: { full_name: 'fork/material' } } }]) {
      expect(() => matchRelease(ticket, { ...pull, ...change }, at)).toThrow();
    }
    expect(() => matchRelease(ticket, pull, ticket.expiresAt)).toThrow();
  });
});
