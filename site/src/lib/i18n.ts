import type { Language, Milestone, Source } from '../../../schemas/archive';

export const languageTags = { zh: 'zh-Hans', 'zh-tw': 'zh-Hant-TW', en: 'en', ja: 'ja' } as const;
export function languageFromTag(tag: string): Language {
  if (tag.toLowerCase().split('-')[0] === 'ja') return 'ja';
  return tag === 'zh' || tag === languageTags.zh ? 'zh' :
    tag === 'zh-tw' || tag === languageTags['zh-tw'] ? 'zh-tw' : 'en';
}

export const base = (import.meta.env?.BASE_URL ?? '/').replace(/\/$/, '');
export const href = (lang: Language, path = '') => base + '/' + lang + '/' + (path ? path + '/' : '');

export const nav = {
  home: { zh: '首页', 'zh-tw':'首頁', en: 'Overview', ja: 'ホーム' },
  news: { zh: '新闻', 'zh-tw':'新聞', en: 'News', ja: 'ニュース' },
  timeline: { zh: '时间线', 'zh-tw':'時間軸', en: 'Timeline', ja: '年表' },
  wiki: { zh: '百科', 'zh-tw':'百科', en: 'Wiki', ja: '事典' },
  landscape: { zh: '全景', 'zh-tw':'全景', en: 'Landscape', ja: 'プロジェクト' },
  tapeouts: { zh: '流片', 'zh-tw':'投片', en: 'Tapeouts', ja: 'シャトル' },
  atlas: { zh: '地图', 'zh-tw':'地圖', en: 'Atlas', ja: '地図' },
  statistics: { zh: '统计', 'zh-tw':'統計', en: 'Stats', ja: '統計' },
  sources: { zh: '来源', 'zh-tw':'來源', en: 'Sources', ja: '出典' },
};

export const kinds = {
  plan: { zh: '计划', 'zh-tw':'計畫', en: 'Proposal', ja: '計画' },
  opening: { zh: '开放投稿', 'zh-tw':'開放投稿', en: 'Opened', ja: '募集開始' },
  deadline: { zh: '截止投稿', 'zh-tw':'投稿截止', en: 'Closed', ja: '応募締切' },
  tapeout: { zh: '流片', 'zh-tw':'投片', en: 'Tapeout', ja: 'テープアウト' },
  return: { zh: '回片', 'zh-tw':'收到晶片', en: 'Chips received', ja: 'チップ受領' },
  launch: { zh: '启动', 'zh-tw':'啟動', en: 'Launch', ja: '始動' },
  release: { zh: '发布', 'zh-tw':'釋出', en: 'Release', ja: '公開' },
  results: { zh: '成果', 'zh-tw':'成果', en: 'Results', ja: '成果' },
} satisfies Record<Milestone['kind'], Record<Language, string>>;

// A meeting or a course can open without accepting chip submissions.
export function eventLabel(event: Milestone, lang: Language) {
  if (event.openingType==='registration') return ({ zh: '开放报名', 'zh-tw': '開放報名', en: 'Registration opens', ja: '参加登録開始' })[lang];
  if (event.openingType==='event')
    return ({ zh: '活动开始', 'zh-tw': '活動開始', en: 'Event start', ja: '開催初日' })[lang];
  return kinds[event.kind][lang];
}

export const grades = {
  S: { zh: '一手文档', 'zh-tw':'第一手文件', en: 'Primary document', ja: '一次資料' },
  A: { zh: '维护者自述', 'zh-tw':'維護者說明', en: 'Maintainer account', ja: 'メンテナーの投稿' },
  B: { zh: '媒体报道', 'zh-tw':'媒體報導', en: 'Press report', ja: '報道記事' },
  C: { zh: '社区动态', 'zh-tw':'社群動態', en: 'Community post', ja: 'コミュニティの投稿' },
} satisfies Record<Source['grade'], Record<Language, string>>;

export function resultCount(count: number, lang: Language) {
  if (lang === 'en') return count + (count === 1 ? ' result' : ' results');
  if (lang === 'ja') return '全' + count + '件';
  return '共 ' + count + (lang === 'zh-tw' ? ' 筆紀錄' : ' 条记录');
}

export function formatDate(date: string | undefined, lang: Language): string {
  if (!date) return ({ zh: '未标明发布日期', 'zh-tw': '未標明發布日期', en: 'Publication date unknown', ja: '公開日不明' })[lang];
  const [year, month, day] = date.split('-');
  if (lang === 'ja') return year + '年' + (month ? Number(month) + '月' : '') + (day ? Number(day) + '日' : '');
  if (lang !== 'en')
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
  project: { zh: '项目', 'zh-tw':'專案', en: 'Projects', ja: 'プロジェクト' },
  organization: { zh: '组织', 'zh-tw':'組織', en: 'Organizations', ja: '組織' },
  person: { zh: '人物', 'zh-tw':'人物', en: 'People', ja: '人物' },
  technology: { zh: '技术', 'zh-tw':'技術', en: 'Technologies', ja: '技術' },
};
export const topicNames = {
  architecture: { zh: '指令集与架构', 'zh-tw':'指令集與架構', en: 'Architecture', ja: '命令セットとアーキテクチャ' },
  processor: { zh: '处理器与 SoC', 'zh-tw':'處理器與 SoC', en: 'Processors & SoCs', ja: 'プロセッサと SoC' },
  eda: { zh: '设计工具', 'zh-tw':'設計工具', en: 'Design tools', ja: '設計ツール' },
  pdk: { zh: '工艺与 PDK', 'zh-tw':'製程與 PDK', en: 'Processes & PDKs', ja: '製造プロセスと PDK' },
  fabrication: { zh: '流片与制造', 'zh-tw':'投片與製造', en: 'Fabrication', ja: 'テープアウトと製造' },
  education: { zh: '教育', 'zh-tw':'教育', en: 'Education', ja: '教育' },
  community: { zh: '社区', 'zh-tw':'社群', en: 'Community', ja: 'コミュニティ' },
};
export const regionRoles = {
  institution: { zh: '机构所在地', 'zh-tw':'機構所在地', en: 'Institution', ja: '機関の所在地' },
  venue: { zh: '活动地点', 'zh-tw':'活動地點', en: 'Venue', ja: '開催地' },
  foundry: { zh: '制造地', 'zh-tw':'製造地', en: 'Fabrication site', ja: '製造地' },
  author: { zh: '作者所在地', 'zh-tw':'作者所在地', en: 'Author location', ja: '著者の所在地' },
};
export const layerNames = {
  isa: { zh: '指令集 ISA', 'zh-tw':'指令集 ISA', en: 'Instruction set', ja: '命令セット（ISA）' },
  rtl: { zh: '设计源码 RTL', 'zh-tw':'設計原始碼 RTL', en: 'RTL source', ja: 'RTL ソース' },
  verification: { zh: '验证环境', 'zh-tw':'驗證環境', en: 'Verification', ja: '検証環境' },
  tools: { zh: '设计工具链', 'zh-tw':'設計工具鏈', en: 'Toolchain', ja: '設計ツールチェーン' },
  pdk: { zh: '工艺套件 PDK', 'zh-tw':'製程套件 PDK', en: 'Process design kit', ja: 'プロセスデザインキット（PDK）' },
  gds: { zh: '版图 GDS', 'zh-tw':'佈局 GDS', en: 'GDS layout', ja: 'GDS レイアウト' },
};
export const accessNames = {
  open: { zh: '开放', 'zh-tw':'開放', en: 'Open', ja: '公開' },
  partial: { zh: '部分开放', 'zh-tw':'部分開放', en: 'Partially open', ja: '一部公開' },
  restricted: { zh: '受限', 'zh-tw':'受限', en: 'Restricted', ja: '制限付き' },
  closed: { zh: '未开放', 'zh-tw':'未開放', en: 'Closed', ja: '非公開' },
};
export const stageNames = {
  proposed: { zh: '投稿意向', 'zh-tw':'投稿意向', en: 'Proposed', ja: '応募の意向' },
  submitted: { zh: '已提交设计', 'zh-tw':'已提交設計', en: 'Design submitted', ja: '設計提出済み' },
  fabricated: { zh: '已制造', 'zh-tw':'已製造', en: 'Fabricated', ja: '製造済み' },
  returned: { zh: '已回片', 'zh-tw':'已收到晶片', en: 'Silicon received', ja: 'チップ受領済み' },
  validated: { zh: '已实测', 'zh-tw':'已實測', en: 'Silicon tested', ja: '実チップで試験済み' },
};

// Keep the recorded spellings available to search and evidence consumers.
const aliasLabels: Record<string,string> = {
  '雁栖湖':'雁棲湖', '开源 IP 社区':'開源 IP 社群', '指令集架构':'指令集架構',
  '多项目晶圆':'多專案晶圓', '工艺设计套件':'製程設計套件', '国科大':'國科大',
  '共享流片':'共乘投片', '浙江创芯':'浙江創芯', 'Verilog 仿真器':'Verilog 模擬器',
  'Python RTL 验证':'Python RTL 驗證', 'SRAM 编译器':'SRAM 編譯器',
  'OpenROAD 项目':'OpenROAD 專案', 'OpenROAD 非营利组织':'OpenROAD 非營利組織',
  '量产签核':'量產簽核', '东海理化':'東海理化', '硅信任根':'矽信任根', 'ISHI会':'ISHI會', '三模冗余':'三重模組冗餘',
};
export function taiwanAlias(value:string) {
  return Object.hasOwn(aliasLabels, value) ? aliasLabels[value] : value;
}

const japaneseAliases: Record<string, string> = {
  '雁栖湖': '雁栖湖', '开源 IP 社区': 'オープンソース IP コミュニティ', '指令集架构': '命令セットアーキテクチャ',
  '多项目晶圆': 'マルチプロジェクトウェハ', '工艺设计套件': 'プロセスデザインキット', '国科大': '中国科学院大学',
  '共享流片': '相乗り試作', '浙江创芯': '浙江創芯', 'Verilog 仿真器': 'Verilog シミュレーター',
  'Python RTL 验证': 'Python による RTL 検証', 'SRAM 编译器': 'SRAM コンパイラ',
  'OpenROAD 项目': 'OpenROAD プロジェクト', 'OpenROAD 非营利组织': 'OpenROAD 非営利団体',
  '量产签核': '量産サインオフ', '东海理化': '東海理化', '硅信任根': 'シリコンルートオブトラスト',
  'ISHI会': 'ISHI会', '三模冗余': '三重化（TMR）',
};

export function displayAlias(value: string, lang: Language) {
  if (lang === 'zh-tw') return taiwanAlias(value);
  return lang === 'ja' && Object.hasOwn(japaneseAliases, value) ? japaneseAliases[value] : value;
}

// An affiliated institution can locate a record without naming the project itself.
export function localizedAliases(aliases: readonly string[], forDefinition = false) {
  return [...new Set(aliases.flatMap(alias =>
    forDefinition && alias === '国科大' ? [] : [alias, displayAlias(alias, 'ja'), taiwanAlias(alias)]
  ))];
}

// Preserve the credited byline in the archive. Localize only known institution names in reader views.
const institutionNames: Record<string, string> = {
  '韩国国会图书馆': '韓國國會圖書館',
  '南方日报': '南方日報',
};

export function displayAuthor(author: string, lang: Language) {
  if (lang === 'ja') return author.split(' · ').map(name =>
    name === '韩国国会图书馆' ? '韓国国会図書館' : name === '南方日报' ? '南方日報' : name).join(' · ');
  if (lang !== 'zh-tw') return author;
  return author.split(' · ').map(name => Object.hasOwn(institutionNames, name) ? institutionNames[name] : name).join(' · ');
}
