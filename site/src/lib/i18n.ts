import type { Language, Milestone, Source } from '../../../schemas/archive';

export const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const href = (lang: Language, path = '') => base + '/' + lang + '/' + (path ? path + '/' : '');

export const nav = {
  home: { zh: '首页', en: 'Overview' },
  timeline: { zh: '时间线', en: 'Timeline' },
  news: { zh: '新闻', en: 'News' },
  wiki: { zh: '项目百科', en: 'Wiki' },
  sources: { zh: '来源', en: 'Sources' },
};

export const kinds = {
  plan: { zh: '计划', en: 'Proposal' },
  opening: { zh: '开放投稿', en: 'Opened' },
  deadline: { zh: '截止投稿', en: 'Closed' },
  tapeout: { zh: '流片', en: 'Tapeout' },
  return: { zh: '回片', en: 'Silicon' },
} satisfies Record<Milestone['kind'], Record<Language, string>>;

export const grades = {
  S: { zh: '一手文档', en: 'Primary document' },
  A: { zh: '维护者自述', en: 'Maintainer account' },
  B: { zh: '媒体报道', en: 'Press report' },
  C: { zh: '社区动态', en: 'Community post' },
} satisfies Record<Source['grade'], Record<Language, string>>;

export function formatDate(date: string | undefined, lang: Language): string {
  if (!date) return lang === 'zh' ? '未标明发布日期' : 'Publication date unknown';
  const [year, month, day] = date.split('-');
  if (lang === 'zh') return year + ' 年' + (month ? ' ' + Number(month) + ' 月' : '') + (day ? ' ' + Number(day) + ' 日' : '');
  if (!month) return year;
  const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return (day ? Number(day) + ' ' : '') + names[Number(month) - 1] + ' ' + year;
}
