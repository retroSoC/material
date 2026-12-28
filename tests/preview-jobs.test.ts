import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { failedPreviewChecks, passedPreview, verifiedPagesJob } from '../tools/workflow/preview-jobs';
import { parallelJobs } from './preview-fixture';

describe('parallel preview evidence', () => {
  it('matches real job and step names, with the verifier available to sparse checkouts', () => {
    const workflow = (name: string) => parse(readFileSync('.github/workflows/' + name + '.yml', 'utf8'));
    const jobs = workflow('check').jobs;
    for (const { name, steps } of parallelJobs()) {
      const labels = jobs[name].steps.map((s: {name: string}) => s.name);
      for (const step of steps) expect(labels.filter((n: string) => n === step.name)).toHaveLength(1);
    }
    expect(workflow('diagnose').jobs.diagnose.steps[0].with['sparse-checkout']).toContain('tools/workflow/preview-jobs.ts');
    for (const job of Object.values(workflow('inspect').jobs) as {steps: {with?: Record<string,string>}[]}[]) {
      const files = job.steps[0].with?.['sparse-checkout'];
      if (files?.includes('/tools/workflow/inspection.ts')) expect(files).toContain('/tools/workflow/preview-jobs.ts');
    }
    for (const name of ['material-writer', 'material-merge']) {
      for (const job of Object.values(workflow(name).jobs) as {steps: {with?: Record<string,string>}[]}[]) {
        const files = job.steps[0].with?.['sparse-checkout'];
        if (files?.includes('/tools/workflow/authority.ts')) expect(files).toContain('/tools/workflow/preview-jobs.ts');
      }
    }
  });

  it('requires a unique successful job for each partition, independent of completion order', () => {
    const jobs = parallelJobs();
    expect(passedPreview(jobs.toReversed())?.id).toBe(42);
    expect(verifiedPagesJob(jobs, false)).toBe(true);
    for (const job of jobs) {
      for (const invalid of [jobs.filter(j => j !== job), [...jobs, job], jobs.map(j => j === job ? { ...j, name: 'unexpected' } : j)]) {
        expect(passedPreview(invalid)).toBeUndefined();
        expect(verifiedPagesJob(invalid, false)).toBe(false);
      }
      for (const conclusion of ['cancelled', 'skipped', 'failure', 'timed_out']) {
        const invalid = jobs.map(j => j === job ? { ...j, conclusion } : j);
        expect(passedPreview(invalid)).toBeUndefined();
        expect(verifiedPagesJob(invalid, false)).toBe(false);
      }
      for (const step of job.steps) {
        const steps = job.steps.filter(s => s !== step);
        for (const changed of [steps, [...steps, step, step], [...steps, { ...step, conclusion: 'skipped' }]]) {
          const invalid = jobs.map(j => j === job ? { ...j, steps: changed } : j);
          expect(verifiedPagesJob(invalid, false)).toBe(false);
          if (job.name !== 'preview' || job.steps.indexOf(step) < 2) expect(passedPreview(invalid)).toBeUndefined();
        }
      }
    }
  });

  it('allows a verified old single-job package only for manual restoration', () => {
    const legacy = parallelJobs().slice(-1);
    legacy[0].steps.shift();
    expect(passedPreview(legacy)).toBeUndefined();
    expect(verifiedPagesJob(legacy, false)).toBe(false);
    expect(verifiedPagesJob(legacy, true)).toBe(true);
    expect(verifiedPagesJob(parallelJobs().slice(-1), true)).toBe(false);
    legacy[0].steps.pop();
    expect(verifiedPagesJob(legacy, true)).toBe(false);
  });

  it('keeps stale results and non-check failures outside generated repair', () => {
    const jobs = parallelJobs();
    const gate = jobs[3];
    gate.conclusion = 'failure';
    gate.steps[1].conclusion = 'failure';
    expect(failedPreviewChecks(jobs)).toBe(true);
    gate.steps[1].conclusion = 'skipped';
    gate.steps[0].conclusion = 'failure';
    expect(failedPreviewChecks(jobs)).toBe(false);
    jobs[1].conclusion = 'failure';
    jobs[1].steps[0].conclusion = 'failure';
    jobs[1].steps[1].conclusion = jobs[1].steps[2].conclusion = 'skipped';
    expect(failedPreviewChecks(jobs)).toBe(true);
    expect(failedPreviewChecks([...jobs, jobs[2]])).toBe(false);
    jobs[1].steps[0].name = 'Install locked dependencies';
    expect(failedPreviewChecks(jobs)).toBe(false);
  });
});
