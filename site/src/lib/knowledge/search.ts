import { localizedAliases } from '../i18n';
import { normalizeJapanese } from '../japanese-query';
import { foldChinese } from '../chinese-query';
import type { Language, Milestone } from '../../../../schemas/archive';
import type { Group } from '../record-keys';
import type { Entry, Filters, Library } from './library';

export const normalize = (value: string) => foldChinese(normalizeJapanese(value)).toLowerCase()
  .replace(/[^\p{L}\p{N}.]+/gu, ' ').replace(/\s+/g, ' ').trim();
const compact = (s: string) => normalize(s).replace(/[ .]/g, '');
const parts = new Intl.Segmenter('zh', { granularity: 'word' });
const japanese = new Intl.Segmenter('ja', { granularity:'word' });
const ignore = new Set('when what was were is are did the a at on how much many does to do for of and in its from by have it first'.split(' '));
const tokens = (q: string) => [...new Set([...(/[ぁ-ヿ]/u.test(q) ? japanese : parts).segment(normalize(q))]
  .filter((s) => s.isWordLike && s.segment.length >= 2 && !ignore.has(s.segment))
  .map((s) => s.segment))];

export function title({ row }: Entry, lang: Language) {
  if ('title' in row) return row.title[lang];
  if ('name' in row) return typeof row.name === 'string' ? row.name : row.name[lang];
  return row.shuttle.toUpperCase() + (lang === 'ja' ? ' 応募件数' : lang === 'zh-tw' ? ' 投稿件數' : lang === 'zh' ? ' 投稿项目数' : ' submitted projects');
}

const intents: [RegExp, Milestone['kind']][] = [
  [/截止|关闭|deadline|clos/, 'deadline'], [/开放投稿|开放提交|征稿|open.*(call|submission)|start accepting/, 'opening'],
  [/回片|首批样片|return/, 'return'], [/计划|提议|propos|plan/, 'plan'],
  [/流片|tape.?out/, 'tapeout'], [/起源|启动|诞生|开始|成立|beg[ai]n|start|origin|found|form/, 'launch'],
  [/发布|release/, 'release'],
];

export function makeIndex(db: Library) {
  const aliases = new Map<string, string[]>();
  for (const e of db.data.entities) {
    aliases.set(e.id, [...new Set([e.id, ...Object.values(e.name), ...localizedAliases(e.aliases)].map(normalize))]);
  }
  const docs = [...db.entries.values()].map((entry) => {
    const { row } = entry;
    const name = normalize([title(entry, 'zh'), title(entry, 'en'), ...('title' in row ? Object.values(row.title) : 'name' in row && typeof row.name !== 'string' ? Object.values(row.name) : []), row.id].join(' '));
    const body = 'summary' in row ? Object.values(row.summary) :
      'intro' in row ? [...Object.values(row.intro), ...Object.values(db.data.wiki[row.id])] :
      'author' in row ? [row.author] : 'status' in row ? [row.status, row.process ?? ''] : [];
    const linked = 'on' in row ? [row] : 'events' in row ? row.events.map((id) => db.events.get(id)!) : [];
    const subjects = new Set([row.id, ...linked.flatMap((e) => [e.entity, ...(e.related ?? [])])]);
    const labels = [...subjects].flatMap((id) => aliases.get(id) ?? []);
    if ('shuttle' in row && row.shuttle) labels.push(row.shuttle);
    return { entry, name, labels, body: normalize(body.join(' ')) };
  });

  function rank(query: string, f: Filters = {}, group?: Group) {
    const q = normalize(query);
    if (!q) return [];
    const words = tokens(q.replace(/\bv(?=\d+\.)/g, ''));
    const version = q.match(/\bv?(\d+(?:\.\d+)+)\b/)?.[1];
    const intent = intents.find(([re]) => re.test(q))?.[1];
    const phrase = compact(q);
    const hits = [];
    for (const { entry, name, labels, body } of docs) {
      const { row } = entry;
      if ((group && entry.group !== group) || !db.matches(entry, f)) continue;
      const reasons: string[] = [];
      let score = 0;
      if (version && !name.split(' ').some((word) => word.replace(/^v/, '') === version)) continue;
      if (q === normalize(row.id)) { score += 250; reasons.push('id'); }
      const label = labels.find((term) => term.length >= 2 &&
        (/[ぁ-ヿ\u3400-\u9fff]/.test(term) ? q.includes(term) : (' ' + q + ' ').includes(' ' + term + ' ')));
      if (label) { score += 35; reasons.push('alias:' + label); }
      if (phrase && compact(name).includes(phrase)) { score += 55; reasons.push('title'); }
      for (const w of words) {
        if (name.includes(w)) { score += 12; reasons.push('title:' + w); }
        else if (body.includes(w)) { score += 3; reasons.push('text:' + w); }
      }
      if (!score) continue;
      if (/源码|源代码|open source|source code/.test(q) && /源码|源代码|source|open\b/.test(name)) {
        score += 18;
        reasons.push('topic:source');
      }
      if ('on' in row && intent && intent === row.kind) { score += 24; reasons.push('kind:' + intent); }
      if ('on' in row && row.shuttle && words.includes(row.shuttle)) score += 25;
      hits.push({ entry, score, reasons });
    }
    return hits.sort((a, b) => b.score - a.score || a.entry.row.id.localeCompare(b.entry.row.id, 'en'));
  }

  function describe(entry: Entry, lang: Language) {
    const { row, group } = entry;
    const locations = 'on' in row ? db.locations(row).map(place=>({
      id:place.id, role:place.role, region:place.region, name:place.name[lang], evidence:db.evidence(place.id,lang)
    })) : [];
    const regions = 'on' in row ? db.regions(row) : [];
    const newsDates = 'events' in row ? {
      published:db.evidence(row.id,lang)[0].published ?? null,
      eventDates:row.events.map(id=>{
        const {on,end}=db.events.get(id)!;
        return {id,on,...(end?{end}:{})};
      }),
    } : {};
    return { id: row.id, group, title: title(entry, lang), ...newsDates,
      on: 'on' in row ? row.on : undefined, end: 'end' in row ? row.end : undefined,
      region: regions.length===1 ? regions[0] : undefined,
      location: locations.length===1 ? locations[0] : undefined,
      ...('on' in row ? {geo:db.geo(row).geo,locations,placeNote:row.placeReview?.note[lang],
        planned:(row.placeLinks??[]).filter(l=>l.status==='planned').map(l=>({
          ...l,evidence:db.evidence(l.place,lang)
        }))} : {}),
      evidence: db.evidence(row.id, lang) };
  }
  return { rank, describe };
}
export type Index = ReturnType<typeof makeIndex>;
