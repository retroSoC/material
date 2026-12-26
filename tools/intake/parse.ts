import { parse, type DefaultTreeAdapterMap } from 'parse5';
import { SaxesParser } from 'saxes';
import { z } from 'zod';
import { articleUrl } from './http';
import type { Feed } from '../../schemas/intake';

type Node = DefaultTreeAdapterMap['node'];
type Element = DefaultTreeAdapterMap['element'];

export const clean = (s: string) => s.normalize('NFC').replace(/\s+/g, ' ').trim();
export function day(raw: string) {
  const value = clean(raw);
  if (/^\d{4}-\d\d-\d\d$/.test(value)) return z.iso.date().parse(value);
  if (/^\d{4}-\d{2}-\d{2}T/.test(value)) {
    z.iso.datetime({ offset: true }).parse(value);
    return new Date(value).toISOString().slice(0, 10);
  }
  const parts = value.match(
    /^(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), )?(\d{1,2}) ([a-z]+) (\d{4})(?: (\d{2}:\d{2}(?::\d{2})?) (GMT|UTC|[+-]\d{2}:?\d{2}))?$/i,
  );
  if (!parts) throw Error('Unsupported source date');
  const names = 'january february march april may june july august september october november december'.split(
    ' ',
  );
  const month =
    names.findIndex((n) => n === parts[2].toLowerCase() || n.slice(0, 3) === parts[2].toLowerCase()) + 1;
  const date = z.iso
    .date()
    .parse([parts[3], String(month).padStart(2, '0'), parts[1].padStart(2, '0')].join('-'));
  if (!parts[4]) return date;
  const zone = /^(GMT|UTC)$/i.test(parts[5]) ? 'Z' : parts[5].replace(/([+-]\d{2})(\d{2})$/, '$1:$2');
  const time = z.iso.datetime({ offset: true }).parse(date + 'T' + parts[4] + zone);
  return new Date(time).toISOString().slice(0, 10);
}

export function xmlItems(xml: string, header: { id?: string; updated?: string } = {}) {
  const parser = new SaxesParser();
  const fields = new Set([
    'title',
    'guid',
    'id',
    'link',
    'category',
    'pubdate',
    'published',
    'updated',
    'description',
    'content:encoded',
    'content',
    'summary',
  ]);
  const rows: Record<string, string>[] = [];
  const stack: string[] = [];
  let current: Record<string, string> | undefined;
  let start = 0;
  let root = '';
  parser.on('doctype', () => {
    throw Error('DTD disallowed');
  });
  parser.on('opentag', (tag) => {
    const key = tag.name.toLowerCase();
    stack.push(key);
    if (stack.length === 1) root = key;
    if (stack.length > 64) throw Error('XML too deep');
    if ((stack.join('/') === 'rss/channel/item' || stack.join('/') === 'feed/entry') && !current) {
      current = Object.create(null) as Record<string, string>;
      start = stack.length;
    } else if (
      current &&
      stack.length === start + 1 &&
      key === 'link' &&
      tag.attributes.href &&
      (!tag.attributes.rel || tag.attributes.rel === 'alternate')
    )
      current.link = tag.attributes.href;
  });
  const append = (s: string) => {
    const field = stack[1];
    if (stack.length === 2 && stack[0] === 'feed' && (field === 'id' || field === 'updated')) {
      header[field] = (header[field] ?? '') + s;
    }
    if (current && stack.length > start && fields.has(stack[start])) {
      const key = stack[start];
      current[key] = (current[key] ?? '') + s;
    }
  };
  parser.on('text', append);
  parser.on('cdata', append);
  parser.on('closetag', () => {
    if (current && stack.length === start) {
      rows.push(current);
      current = undefined;
    }
    stack.pop();
  });
  parser.write(xml).close();
  if (root !== 'feed' && root !== 'rss') throw Error('Unrecognized XML root');
  return rows;
}

function attr(el: Element, key: string) {
  return el.attrs.find((a) => a.name === key)?.value ?? '';
}
function find(root: Node, selector: string) {
  const found: Element[] = [];
  const pending = [root];
  while (pending.length) {
    const n = pending.pop()!;
    if ('tagName' in n) {
      const hit = selector.startsWith('.')
        ? attr(n, 'class').split(/\s+/).includes(selector.slice(1))
        : selector.startsWith('#')
          ? attr(n, 'id') === selector.slice(1)
          : n.tagName === selector;
      if (hit) found.push(n);
    }
    if ('childNodes' in n) for (let i = n.childNodes.length - 1; i >= 0; i--) pending.push(n.childNodes[i]);
  }
  return found;
}
function required(n: Node, selector: string) {
  const el = find(n, selector)[0];
  if (!el) throw Error('Missing HTML element ' + selector);
  return el;
}
function text(node: Node, depth = 0): string {
  if (depth > 80) throw Error('HTML too deep');
  if ('value' in node) return node.value;
  if ('tagName' in node && ['script', 'style', 'nav', 'template', 'noscript'].includes(node.tagName))
    return '';
  return 'childNodes' in node ? node.childNodes.map((c) => text(c, depth + 1)).join(' ') : '';
}
export function tinyList(feed: Feed, raw: string) {
  const entries = find(required(parse(raw), '#news-entries'), '.news-entry');
  if (!entries.length) throw Error('Empty Tiny Tapeout list');
  return entries.map((node) => {
    const a = node.parentNode;
    if (!a || !('tagName' in a) || a.tagName !== 'a') throw Error('Missing article anchor');
    const date = text(required(node, '.news-metadata')).split('•').at(-1)!;
    return { url: articleUrl(feed, attr(a, 'href')), published: day(date) };
  });
}
export function tinyArticle(raw: string) {
  const root = required(parse(raw), '#body-inner');
  const title = clean(text(required(root, 'h1')));
  const body = clean(text(required(root, '.news-content')));
  const published = day(text(required(root, '.news-published-info')).split('•').at(-1)!);
  if (!body) throw Error('Empty article');
  return { title, body, published };
}

export function blogPage(feed: Feed, raw: string, page: string) {
  const doc = parse(raw);
  const posts = find(doc, '.md-post').map((post) => {
    const anchor = required(required(post, 'h2'), 'a');
    return {
      snippet: clean(text(find(post, '.md-post__content')[0] ?? post)),
      title: clean(text(anchor)),
      url: articleUrl(feed, attr(anchor, 'href'), page),
      published: day(attr(required(post, 'time'), 'datetime').slice(0, 10)),
    };
  });
  if (!posts.length) throw Error('Empty blog index');
  return posts;
}
