import { parse } from 'yaml';
import { registrySchema, type Feed } from '../../schemas/intake';
import { read } from '../editorial/batch';
import { history, replay } from '../editorial/history';

export function registry(input: unknown, entities: Iterable<string>): Feed[] {
  const known = new Set(entities);
  const feeds = registrySchema.parse(input);
  for (const feed of feeds) {
    if (feed.entity !== null && !known.has(feed.entity))
      throw new Error(feed.id + ': unknown published entity ' + feed.entity);
  }
  return feeds;
}

export function sources() {
  const edition = replay(history('.'));
  return registry(
    parse(read('editorial/feeds.yaml')),
    edition.data.entities.map((e) => e.id),
  );
}
