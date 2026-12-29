import type { Archive, Language } from '../../../schemas/archive';
import {placeIndex,eventRegions} from './places';
import { topicNames } from './i18n';

export const formats = [
  { name: 'RSS', file: 'feed.xml', type: 'application/rss+xml' },
  { name: 'Atom', file: 'atom.xml', type: 'application/atom+xml' },
  { name: 'JSON Feed', file: 'feed.json', type: 'application/feed+json' },
] as const;

// One feed item per report, even when several of its events match the scope.
export function channels(data: Archive, lang: Language) {
  const dates = new Map(data.sources.map((s) => [s.id, s.published]));
  const news = [...data.news].sort(
    (a, b) => (dates.get(b.source) ?? '').localeCompare(dates.get(a.source) ?? '') || a.id.localeCompare(b.id),
  );
  const byId = new Map(data.events.map((event) => [event.id, event]));
  const index=placeIndex(data);
  function channel(type: 'project' | 'topic' | 'region', id: string, label: string) {
    const reports = news.filter((report) =>
      report.events.some((eventId) => {
        const event = byId.get(eventId)!;
        if(type==='region')return eventRegions(event,index).includes(id);
        return type === 'project'
          ? event.entity === id || event.related?.includes(id)
          : event.topics?.some((topic) => topic === id);
      }),
    );
    return { type, id, label, reports, directory: `feeds/${type}/${id}/`, path: `news/?${type}=${id}` };
  }
  return [
    {
      type: 'all',
      id: 'all',
      label: ({ zh: '全部新闻', 'zh-tw': '全部新聞', en: 'All news', ja: 'ニュース一覧' })[lang],
      reports: news,
      directory: '',
      path: 'news/',
    },
    ...[...new Map(data.geography.flatMap(p=>p.region?[[p.region,p.name[lang]] as const]:[]))]
      .map(([code,name])=>channel('region',code,name)),
    ...data.entities
      .filter((item) => item.kind === 'project')
      .map((item) => channel('project', item.id, item.name[lang])),
    ...Object.entries(topicNames)
      .filter(([id]) => data.events.some((e) => e.topics?.some((topic) => topic === id)))
      .map(([id, name]) => channel('topic', id, name[lang])),
  ].filter((scope) => scope.type === 'all' || scope.reports.length > 0);
}
