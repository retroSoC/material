import type { ReviewService } from './independent-review.ts';
import { requireState } from './authority.ts';

// Only the trusted review worker supplies these values. There is no fallback
// to the inspection key, a PR-supplied endpoint, or an unpinned model alias.
export function responsesTransport(
  project: string, key: string, snapshot: string, send: typeof fetch = fetch,
): ReviewService['respond'] {
  requireState(/^proj_[A-Za-z0-9_-]+$/.test(project) && !!key && !/\s/.test(key) &&
    /^[a-z0-9.-]+-\d{4}-\d{2}-\d{2}$/.test(snapshot), 'Missing dedicated review configuration');
  return async (request, id, signal) => {
    requireState(request.model === snapshot && request.store === false &&
      request.max_output_tokens === 640 && request.text.format.strict === true &&
      /^[a-f0-9-]{36}$/.test(id), 'Untrusted review request');
    const { instructions, input, text, max_output_tokens } = request;
    // No redirects, automatic retries, tools, conversations, or previous responses.
    const result = await send('https://api.openai.com/v1/responses', {
      method: 'POST', redirect: 'error', signal,
      headers: {
        'content-type': 'application/json', 'OpenAI-Project': project,
        'X-Client-Request-Id': id, authorization: 'Bearer ' + key,
      },
      body: JSON.stringify({ model: snapshot, instructions, input, text, max_output_tokens, store: false }),
    });
    requireState(result.ok && result.headers.get('content-type')?.split(';')[0].trim() === 'application/json',
      'Review request failed. Reconcile the reservation before retrying.');
    return result.json();
  };
}
