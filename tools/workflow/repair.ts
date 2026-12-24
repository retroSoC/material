// The local adapter supplies a disposable checkout. The loop never executes
// commands from a log, a handoff rehearsal, or a remote event.
export type Generator = 'schema' | 'migration';
export type Scope = Generator | 'both';
export type Step = 'install' | 'validate' | Generator | 'check';
export type Failure = 'schema' | 'migration' | 'transient' | 'denied' | 'failed' | 'timeout';
export type Attempt = { step: Step; outcome: Failure | 'passed' };

export function failure(step: Step, output: string): Failure {
  if (/permission denied|access denied|EACCES|EPERM|HTTP 40[13]\b/i.test(output)) return 'denied';
  if (/AssertionError|^\s*FAIL\s|error TS\d+|\d+ failed\b/im.test(output)) return 'failed';
  const errors = output.split(/\r?\n/).filter(line => /^\w*Error: /.test(line));
  if (step === 'validate') {
    // Only the two known validator errors can select a generator. A misleading
    // source excerpt or an error printed by a unit test is not an instruction.
    if (errors.length === 1) {
      if (errors[0] === 'Error: schemas/archive.schema.json is stale. Run pnpm schema and review the diff.') {
        return 'schema';
      }
      if (errors[0].startsWith('Error: Run pnpm migrate, then review changed files: ')) return 'migration';
    }
  }
  // Only retry a recognized environment error, never a repair or assertion.
  if ((step === 'install' || step === 'check') && errors.length === 1 &&
      /^Error: (ECONNRESET|EAI_AGAIN|ETIMEDOUT|ENETUNREACH)\b/.test(errors[0])) {
    return 'transient';
  }
  return 'failed';
}

export class Stop extends Error {}

type Job = {
  scope: Scope;
  maxRepairs?: 1 | 2;
  retryTransient: boolean;
  guard: () => void;
  run: (step: Step) => Attempt['outcome'] | Promise<Attempt['outcome']>;
  record: (attempt: Attempt) => void;
};

export async function repair(job: Job) {
  const attempted = new Set<Generator>();
  let retried = false;
  async function execute(step: Step): Promise<Attempt['outcome']> {
    job.guard();
    const outcome = await job.run(step);
    job.record({ step, outcome });
    job.guard();
    if (outcome === 'timeout') throw new Stop('timeout');
    if (outcome === 'transient' && job.retryTransient && !retried &&
        (step === 'install' || step === 'check')) {
      retried = true;
      return execute(step);
    }
    return outcome;
  }

  if (await execute('install') !== 'passed') throw new Stop('install failed');
  for (;;) {
    const issue = await execute('validate');
    if (issue === 'passed') break;
    if (issue !== 'schema' && issue !== 'migration') throw new Stop('validation failed');
    if (job.scope !== 'both' && job.scope !== issue) throw new Stop('outside requested scope');
    if (attempted.size >= Math.min(job.maxRepairs ?? 2, 2)) throw new Stop('repair budget exhausted');
    if (attempted.has(issue)) throw new Stop('same failure after repair');
    attempted.add(issue);
    if (await execute(issue) !== 'passed') throw new Stop('generator failed');
  }
  if (await execute('check') !== 'passed') throw new Stop('full verification failed');
  return [...attempted];
}
