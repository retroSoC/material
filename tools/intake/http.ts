import { setTimeout as sleep } from 'node:timers/promises';
import type { Feed } from '../../schemas/intake';

export type Reply = { text: string; etag?: string; next?: boolean; unchanged?: boolean };
export type Read = (url: string, etag?: string) => Promise<Reply>;

export function articleUrl(feed: Feed, raw: string, base = feed.url as string) {
  const url = new URL(raw, base);
  if (url.username || url.password || url.port || url.protocol !== 'https:')
    throw Error('Unsafe article URL');
  const allowed = {
    ecos: /^https:\/\/openecos\.com\/news\/[\w-]+\/?$/,
    papers: /^https:\/\/arxiv\.org\/abs\/\d{4}\.\d{4,5}(?:v\d+)?$/,
    github: /^https:\/\/github\.com\/[\w-]+\/[\w-]+\/releases\/tag\/[^?#]+$/,
    website: /^https:\/\/tinytapeout\.com\/news\/[\w-]+(?:\.[\w-]+)*\/?$/,
    xiangshan: /^https:\/\/docs\.xiangshan\.cc\/zh-cn\/latest\/blog\/\d{4}\/\d{2}\/\d{2}\/[\w%-]+\/?$/,
    rss:
      feed.url === 'https://riscv.org/feed/'
        ? /^https:\/\/riscv\.org\/blog\/[\w-]+\/?$/
        : feed.url === 'https://fossi-foundation.org/feed.xml'
          ? /^https:\/\/(?:main--fossi-foundation\.netlify\.app|fossi-foundation\.org)\/blog\/[\w.-]+\/?$/
          : /^https:\/\/lowrisc\.org\/news\/[\w-]+\/?$/,
  };
  url.hash = '';
  for (const name of [...url.searchParams.keys()]) if (name.startsWith('utm_')) url.searchParams.delete(name);
  if (
    feed.adapter === 'github' &&
    !url.pathname.startsWith(new URL(feed.url).pathname.slice('/repos'.length) + '/tag/')
  )
    throw Error('Wrong release repository');
  if (!allowed[feed.adapter].test(url.href)) throw Error('Article outside registered scope');
  return url.href;
}

const maxBytes = 3 * 1024 * 1024;

// The collectors supply only registered endpoints, computed page numbers and
// validated Tiny Tapeout articles. Never follow a redirect or an upstream Link URL.
export function reader(request = fetch, wait: (ms: number) => Promise<void> = sleep): Read {
  return async (url, etag) => {
    for (let attempt = 0; ; attempt++) {
      await wait(attempt ? 1500 : 350);
      const headers: Record<string, string> = {
        'User-Agent': 'Material-Intake/1.0 (+https://github.com/retroSoC/material)',
      };
      if (etag) headers['If-None-Match'] = etag;
      const res = await request(url, { headers, redirect: 'error', signal: AbortSignal.timeout(15_000) });
      if (res.status === 304 && etag) return { text: '', unchanged: true };
      if (!res.ok || !res.body) {
        await res.body?.cancel();
        if (!attempt && [502, 503, 504].includes(res.status) && !res.headers.has('retry-after')) continue;
        const delay = res.headers.get('retry-after');
        throw Error('HTTP ' + res.status + (delay ? ' Retry-After ' + delay.slice(0, 64) : ''));
      }
      const stream = res.body.getReader();
      const decoder = new TextDecoder('utf-8', { fatal: true });
      let text = '',
        size = 0;
      try {
        for (;;) {
          const chunk = await stream.read();
          if (chunk.done) break;
          size += chunk.value.byteLength;
          if (size > maxBytes) throw Error('Response too large');
          text += decoder.decode(chunk.value, { stream: true });
        }
      } finally {
        await stream.cancel();
      }
      return {
        text: text + decoder.decode(),
        etag: res.headers.get('etag') ?? undefined,
        next: /rel="next"/.test(res.headers.get('link') ?? ''),
      };
    }
  };
}
