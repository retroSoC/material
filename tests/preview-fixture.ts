import { prerequisiteStep } from '../tools/workflow/preview-jobs';

const steps = (...names: string[]) => names.map(name => ({ name, conclusion: 'success' }));
const complete = 'Record successful revision and attempt';

export function parallelJobs() {
  const browser = (id: number) => ({
    id, name: 'browser_' + id, conclusion: 'success',
    steps: steps('Validate data and build the draft', 'Run browser tests', complete),
  });
  return [
    { id: 40, name: 'quality', conclusion: 'success', steps: steps('Check types', 'Run unit tests', complete) },
    browser(1), browser(2),
    { id: 42, name: 'preview', conclusion: 'success',
      steps: steps(prerequisiteStep, 'Run full preview checks', 'Stage the browser-tested public files', 'Keep verified Pages bundle') },
  ];
}
