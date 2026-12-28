import type { Language, Milestone, Source } from '../../../schemas/archive';

export const base = (import.meta.env?.BASE_URL ?? '/').replace(/\/$/, '');
export const href = (lang: Language, path = '') => base + '/' + lang + '/' + (path ? path + '/' : '');

export const nav = {
  home: { zh: '首页', en: 'Overview' },
  news: { zh: '新闻', en: 'News' },
  timeline: { zh: '时间线', en: 'Timeline' },
  wiki: { zh: '百科', en: 'Wiki' },
  landscape: { zh: '全景', en: 'Landscape' },
  tapeouts: { zh: '流片', en: 'Tapeouts' },
  atlas: { zh: '地图', en: 'Atlas' },
  statistics: { zh: '统计', en: 'Stats' },
  sources: { zh: '来源', en: 'Sources' },
};

export const kinds = {
  plan: { zh: '计划', en: 'Proposal' },
  opening: { zh: '开放投稿', en: 'Opened' },
  deadline: { zh: '截止投稿', en: 'Closed' },
  tapeout: { zh: '流片', en: 'Tapeout' },
  return: { zh: '回片', en: 'Silicon' },
  launch: { zh: '启动', en: 'Launch' },
  release: { zh: '发布', en: 'Release' },
  results: { zh: '成果', en: 'Results' },
} satisfies Record<Milestone['kind'], Record<Language, string>>;

// A meeting or a course can open without accepting chip submissions.
export function eventLabel(event: Milestone, lang: Language) {
  if (event.openingType==='registration') return lang==='zh'?'开放报名':'Registration opens';
  if (event.openingType==='event')
    return lang==='zh'?'活动开始':'Event start';
  return kinds[event.kind][lang];
}

export const grades = {
  S: { zh: '一手文档', en: 'Primary document' },
  A: { zh: '维护者自述', en: 'Maintainer account' },
  B: { zh: '媒体报道', en: 'Press report' },
  C: { zh: '社区动态', en: 'Community post' },
} satisfies Record<Source['grade'], Record<Language, string>>;

export function formatDate(date: string | undefined, lang: Language): string {
  if (!date) return lang === 'zh' ? '未标明发布日期' : 'Publication date unknown';
  const [year, month, day] = date.split('-');
  if (lang === 'zh')
    return year + ' 年' + (month ? ' ' + Number(month) + ' 月' : '') + (day ? ' ' + Number(day) + ' 日' : '');
  if (!month) return year;
  const names = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  return (day ? Number(day) + ' ' : '') + names[Number(month) - 1] + ' ' + year;
}

export const entityKinds = {
  project: { zh: '项目', en: 'Projects' },
  organization: { zh: '组织', en: 'Organizations' },
  person: { zh: '人物', en: 'People' },
  technology: { zh: '技术', en: 'Technologies' },
};
export const topicNames = {
  architecture: { zh: '指令集与架构', en: 'Architecture' },
  processor: { zh: '处理器与 SoC', en: 'Processors & SoCs' },
  eda: { zh: '设计工具', en: 'Design tools' },
  pdk: { zh: '工艺与 PDK', en: 'Process & PDK' },
  fabrication: { zh: '流片与制造', en: 'Fabrication' },
  education: { zh: '教育', en: 'Education' },
  community: { zh: '社区', en: 'Community' },
};
export const regionRoles = {
  institution: { zh: '机构所在地', en: 'Institution' },
  venue: { zh: '活动地点', en: 'Venue' },
  foundry: { zh: '制造地', en: 'Fabrication site' },
  author: { zh: '作者所在地', en: 'Author location' },
};
export const layerNames = {
  isa: { zh: '指令集 ISA', en: 'Instruction set' },
  rtl: { zh: '设计源码 RTL', en: 'RTL source' },
  verification: { zh: '验证环境', en: 'Verification' },
  tools: { zh: '设计工具链', en: 'Toolchain' },
  pdk: { zh: '工艺套件 PDK', en: 'Process kit' },
  gds: { zh: '版图 GDS', en: 'GDS layout' },
};
export const accessNames = {
  open: { zh: '开放', en: 'Open' },
  partial: { zh: '部分开放', en: 'Partially open' },
  restricted: { zh: '受限', en: 'Restricted' },
  closed: { zh: '未开放', en: 'Closed' },
};
export const stageNames = {
  proposed: { zh: '投稿意向', en: 'Proposed' },
  submitted: { zh: '已提交设计', en: 'Design submitted' },
  fabricated: { zh: '已制造', en: 'Fabricated' },
  returned: { zh: '已回片', en: 'Silicon received' },
  validated: { zh: '已实测', en: 'Silicon tested' },
};
