// Trusted workflows read job metadata from GitHub, never candidate files or logs.
// Use plain Node types so the sparse checkouts need no dependency installation.
export type PreviewJob = {
  name: string;
  conclusion: string;
  steps: { name: string; conclusion: string }[];
};

export const prerequisiteStep = 'Require all checks from this revision and attempt';
const full = 'Run full preview checks';
const complete = 'Record successful revision and attempt';
const browser = ['Validate data and build the draft', 'Run browser tests'];
const checks = new Map([
  ['quality', ['Check types', 'Run unit tests']],
  ['browser_1', browser],
  ['browser_2', browser],
]);

function succeeded(job: PreviewJob, names: string[]) {
  return job.conclusion === 'success' && names.every(name => {
    const steps = job.steps.filter(step => step.name === name);
    return steps.length === 1 && steps[0].conclusion === 'success';
  });
}

function exactJobs<T extends PreviewJob>(jobs: T[]) {
  const byName = new Map(jobs.map(job => [job.name, job]));
  if (jobs.length !== checks.size + 1 || byName.size !== jobs.length ||
      !byName.has('preview') || [...checks.keys()].some(name => !byName.has(name))) return;
  return byName;
}

export function passedPreview<T extends PreviewJob>(jobs: T[]): T | undefined {
  const byName = exactJobs(jobs);
  if (!byName) return;
  for (const [name, steps] of checks) {
    if (!succeeded(byName.get(name)!, [...steps, complete])) return;
  }
  const preview = byName.get('preview')!;
  if (succeeded(preview, [prerequisiteStep, full])) return preview;
}

// An infrastructure failure, stale attempt or a failed gate alone cannot start
// generated-output repair. Only a failure in the original check commands qualifies.
export function failedPreviewChecks(jobs: PreviewJob[]) {
  const byName = exactJobs(jobs);
  if (!byName) return false;
  const failedAt = (job: PreviewJob, names: string[]) => {
    const failures = job.steps.filter(s => s.conclusion === 'failure');
    return job.conclusion === 'failure' && failures.length === 1 && names.includes(failures[0].name);
  };
  let failed = false;
  for (const [name, steps] of checks) {
    const job = byName.get(name)!;
    if (succeeded(job, [...steps, complete])) continue;
    if (!failedAt(job, steps)) return false;
    failed = true;
  }
  const preview = byName.get('preview')!;
  return failedAt(preview, [failed ? prerequisiteStep : full]) &&
    (failed || preview.steps.some(s => s.name === prerequisiteStep && s.conclusion === 'success'));
}

// For historical diagnostics and manual restores only. Never use this fallback
// for merge, automatic publication, maintenance or generated-output repair.
export function historicalPreview<T extends PreviewJob>(jobs: T[]) {
  if (jobs.length === 1 && jobs[0].name === 'preview' &&
      !jobs[0].steps.some(step => step.name === prerequisiteStep) && succeeded(jobs[0], [full])) return jobs[0];
  return passedPreview(jobs);
}

export function verifiedPagesJob(jobs: PreviewJob[], manual: boolean) {
  const job = manual ? historicalPreview(jobs) : passedPreview(jobs);
  return !!job && succeeded(job, [full, 'Stage the browser-tested public files', 'Keep verified Pages bundle']);
}
