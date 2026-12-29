import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { loadArchive, readWiki, reviewKey, validateArchive } from '../tools/archive';
import { schemaText } from '../schemas/archive';
import { events, reports, runDetails, relatedEvents, source } from '../site/src/lib/catalog';

describe('input contract', () => {
  it('generates the committed JSON Schema from the runtime rules', () => {
    expect(readFileSync('schemas/archive.schema.json','utf8').replaceAll('\r\n','\n')).toBe(schemaText());
  });

  it('reports the file, row and field for a duplicate or broken reference', () => {
    const data = loadArchive();
    data.entities[1].id = data.entities[0].id;
    data.events[0].entity = 'missing-project';
    data.news[0].events.push('unrelated');
    data.events[1].sources = ['missing-source'];
    expect(() => validateArchive(data)).toThrow('data/entities.yaml[1].id: duplicate ID');
    expect(() => validateArchive(data)).toThrow('data/events.yaml[0].entity: unknown entities');
    expect(() => validateArchive(data)).toThrow('data/news.yaml[0].events: unknown events');
    expect(() => validateArchive(data)).toThrow('data/events.yaml[1].sources: unknown sources');
  });

  it.each(['2022-00', '2022-13', '2021-02-29', '2022-04-31', '2022-8'])('rejects %s', value => {
    const data = loadArchive();
    data.events[1].on = value;
    expect(() => validateArchive(data)).toThrow('data/events.yaml[1].on');
  });

  it('rejects a cyclic parent or duplicated quantity', () => {
    const data = loadArchive();
    data.tapeouts[0].parent = 'tt01';
    data.metrics.push({ ...data.metrics[0], id: 'same-count' });
    expect(() => validateArchive(data)).toThrow('circular shuttle');
    expect(() => validateArchive(data)).toThrow('duplicate measure');
  });

  it('requires four-language text and changes the review revision when facts or translations change', () => {
    const data = loadArchive();
    const wiki = readWiki(data);
    const before = reviewKey(data, wiki);
    expect(Object.keys(wiki)).toHaveLength(4 * data.entities.length);
    expect(reviewKey(data, { ...wiki, 'retrosoc/ja.md': '改訂' })).not.toBe(before);
    expect(reviewKey(data, { ...wiki, 'retrosoc/en.md': 'Revised' })).not.toBe(before);
    data.metrics[0].value++;
    expect(reviewKey(data, wiki)).not.toBe(before);
    data.events[1].title.en = ' ';
    expect(() => validateArchive(data)).toThrow('data/events.yaml[1].title.en');
  });
});

describe('archive samples', () => {
  it('represents the submission window, report, host and single count separately', () => {
    const item = reports.find(n => n.id === 'tt01-on-mpw7')!;
    const related = relatedEvents(item);
    expect(related.map(e => e.on).sort()).toEqual(['2022-08-17', '2022-09-01']);
    expect(source(item.source).published).toBe('2022-09-04');
    expect(runDetails(related)).toMatchObject([{ id: 'tt01', host: {id:'mpw7'}, count: 152 }]);
  });

  it('keeps the two Yanqihu dates at month precision without assigning a publication date', () => {
    const item = reports.find(n => n.id === 'yanqihu-silicon')!;
    expect(source(item.source).published).toBeUndefined();
    expect(relatedEvents(item).map(e => e.on)).toEqual(['2022-01','2021-07']);
  });

  it('distinguishes the checked social proposal from the cancelled run', () => {
    const plan = events.find(e => e.id === 'retrosoc-plan')!;
    expect(plan.kind).toBe('plan');
    expect(source(plan.sources[0])).toMatchObject({grade:'A', verification:'checked', authorUrl:'https://github.com/maksyuki'});
    expect(runDetails([plan])).toMatchObject([{ status: 'cancelled', count: undefined }]);
    const data = loadArchive();
    data.metrics[0].shuttle = 'tt10';
    expect(() => validateArchive(data)).toThrow('only submitted');
  });
});
