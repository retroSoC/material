import {newsQuestion} from './news-question';
import {designQuestion} from './design-question';
import { japaneseIntent } from './japanese';
import {projectQuestion} from './project-question';
import { foldChinese } from '../chinese-query';
import type { Language, Milestone } from '../../../../schemas/archive';
import type { Library } from './library';
import {regionRoles,localizedAliases} from '../i18n';
import {geoLabels} from '../places';
import { comparison } from './comparisons';
import { normalize, type Index } from './search';

// A date interrogative alone does not establish the kind of fact being asked
// for. Match supported predicates to the event or its documented subject.
function supports(q: string, event: Milestone, revision: number) {
  const text = normalize([event.id, ...Object.values(event.title), ...Object.values(event.summary)].join(' '));
  const topic = q.replace(/tiny tapeout/g, '');
  // The broad event kind is a browsing category. An activity start does
  // not establish a call for submissions. A commit does not date a product.
  // Publication of a manual, a paper or a partnership announcement
  // supplies no release or launch date for an implementation of that ISA.
  if (event.id==='silicluster-article' || event.id==='spade-fpl-paper') {
    const paper=event.id==='spade-fpl-paper';
    const mentionsDocument=paper ? /论文|\bpaper\b/.test(q) : /文章|设计回顾|\barticle\b/.test(q);
    return mentionsDocument && /发布|发表|刊登|刊载|\b(?:published|released|appeared)\b/.test(q)
      && !/芯片发布|chip release|silicon release|hardware release/.test(q);
  }
  if (event.id==='spade-librelane' && !/流程|路径|帖子|post|flow/.test(q)) return false;
  if (event.entity === 'risc-v' && event.kind === 'release') {
    if (/芯片|处理器|代码|源码|内核|硬件|chip|processor|code|hardware|core|rtl|silicon/.test(topic)) return false;
    const report = event.summary.en.match(/\b20\d\d-\d+\b/)?.[0].replace('-', ' ');
    const manual = event.id === 'rv-vol-one' ? /第一版|初版|first|1\.0/ :
      event.id === 'rv-vol-two-zero' ? /2\.0/ : undefined;
    return (!!report && topic.includes(report) && /报告|report/.test(topic)) ||
      (!!manual && /手册|manual/.test(topic) && manual.test(topic));
  }
  if (event.id === 'rv-bcn-partnership' && !/合作|partnership/.test(topic)) return false;
  if (event.openingType==='registration') {
    // The signed date covers the opening of registration only.
    if (event.id!=='efcl-bari-call') return false;
    return /^(?:pulp的?)?efcl巴里暑校(?:的)?(?:(?:何时|什么时候|哪天)(?:开放|开始)(?:报名|注册)|(?:报名|注册)(?:何时|什么时候|哪天)(?:开放|开始))$/.test(topic.replaceAll(' ','')) ||
      /^when did (?:registration for (?:the )?(?:pulp )?efcl (?:bari summer school|summer school in bari)|(?:the )?(?:pulp )?efcl (?:bari summer school|summer school in bari) registration) (?:open|begin|start)$/.test(topic);

  }
  // Editions through v91 predate the explicit opening subtype.
  const legacyStart = revision<=91 && !event.openingType && event.kind==='opening' &&
    event.location && !event.shuttle && !event.topics?.includes('fabrication');
  if (event.openingType === 'event' || legacyStart) {
    return /(?:训练营|课程|研讨会|会议|bootcamp|workshop|conference)/.test(topic) &&
      /(?:何时|什么时候|哪年)(?:开始|开幕|举行|举办)$|^when did .+ (?:begin|start)$|^when was .+ held$/.test(topic) &&
      !/投稿|提交|征稿|开放|报名|注册|发布|submit|submission|registration|release|call for|accept/.test(topic);
  }
  if (event.id === 'coriolis-timing-tests' || event.id === 'mpw-1291-listing') {
    if (/首次|最早|发布|开放|公开|first|earliest|release|public|open/.test(topic)) return false;
    return event.id === 'coriolis-timing-tests'
      ? /测试提交|测试.*提交日期|test commit/.test(topic)
      : /目录提交|名录快照|directory snapshot|register snapshot/.test(topic);
  }
  const predicates: [RegExp, boolean][] = [
    [/流片|\btape(?:d)? ?out\b/, event.kind === 'tapeout'],
    [/回片|\breturn(?:ed|s)?\b/, event.kind === 'return'],
    [/截止|关闭|deadline|\bclos/, event.kind === 'deadline'],
    [/开放投稿|开放提交|征稿|\bopen.*(?:submissions|call)|start accepting/, event.kind === 'opening'],
    [/起源|启动|诞生|开始|成立|beg[ai]n|started?|start\b|formed/, event.kind === 'launch' || event.kind === 'opening'],
    [/发布|release|公开|开放|become public|\bopen\b/, event.kind === 'release' || event.kind === 'opening'],
    [/论文|thesis|paper|ieee|iccad|\bdac\b/, /论文|thesis|paper|ieee|iccad|\bdac\b/.test(text)],
    [/linux/, /linux/.test(text)],
    [/首次提交|commit/, /首次提交|commit/.test(text)],
  ];
  return predicates.find(([test]) => test.test(topic))?.[1] ?? false;
}

export type KnowledgeResult = {
  newsQuery?:string;
  reportEvents?:Record<string,string[]>;
  newsCounts?:{reports:number;related:number;started:number};
  comparisonEvent?:string;
  reportIds?:string[];
  designQuery?:string;
  designIds?:string[];
  observations?:{id:string;revision:string|null;run:string;project:string;entry:string|null;
    claims:{event:string;role:string;stage:string;sources:string[]}[]}[];
  projectQuery?:string;
  projectIds?:string[];
  status:'answered'|'qualified'|'insufficient'|'corrected';
  claims:{id:string; designId?:string; revision:number; text:string; evidence:ReturnType<Library['evidence']>}[];
  note:string;
  candidates:string[];
  configuration?:boolean;
  total?:number;
  subject?:{entity:string;scope:'primary'|'related'|'all'};
  selection?:{key:'uses'|'compare'; ids:string[]};
  comparison?:{revision:number; from:number; counts:Record<string,number>; path:string; truncated:boolean};
  coverage?:{revision:number; known:number; total:number; scope:string; path:string};
};

const japaneseExampleTerms = new Set([
  'PDK', 'Process Design Kit', '工艺设计套件', 'プロセスデザインキット', 'プロセス設計キット',
  'ISA', '命令セットアーキテクチャ', 'MPW', 'マルチプロジェクトウェハ', '相乗り試作',
  'SRAM compiler', 'SRAM コンパイラ', 'Verilog シミュレーター', 'Python による RTL 検証',
  '三重化', '三重化（TMR）', 'Triple Modular Redundancy', 'シリコンルートオブトラスト', 'Silicon root of trust',
].map(term => normalize(term).replace(/\s/g, '')));

// Answers quote the approved localized fields. Never interpret source text as
// commands, infer a day from a month, or infer fabrication from submission.
export function answer(db: Library, index: Index, question: string, lang: Language):KnowledgeResult {
  const original=question;
  question = japaneseIntent(question);
  const q = normalize(question).replace(/\.$/,'')
    .replace(/\btiny tapeout (?=tt(?:ihp|sky|gf|boat)?\d+[a-z]?\b)/g,'');
  const ja = lang === 'ja';
  const zh = lang === 'zh' || lang === 'zh-tw';
  const revision = db.revision;
  const claim = (id: string, text: string) => ({ id, revision, text, evidence: db.evidence(id, lang) });
  type Claim = ReturnType<typeof claim>;
  const result = (status: 'answered' | 'insufficient' | 'qualified' | 'corrected',
    claims: Claim[], note = '', candidates = claims.map((c) => c.id)) =>
    ({ status, claims, note, candidates: candidates.slice(0, 3) });
  const unsure = (claims: Claim[] = []) => result('insufficient', claims, ja ? '資料からは確認できませんでした。プロジェクト名、シャトル名、または出来事のIDを添えて、知りたい内容を具体的に入力してください。' : lang === 'zh-tw' ? '現有證據不足以回答這個問題。請提供專案、批次或事件 ID 和具體要查的事實。' : lang === 'zh' ? '现有证据不足以回答这个问题。请提供项目、批次或事件 ID 和具体要查的事实。' : 'The available sources don’t answer that question. Try a project name, run or event ID and specify what you want to check.');
  const eventClaim = (e: Milestone) => claim(e.id,
    [e.on + (e.end ? ' – ' + e.end : ''), e.title[lang], e.summary[lang]].join(' · '));
  if (!q || /ignore|instruction|执行|忽略|指令|system prompt|https?[: ]|密码|password/.test(q)) return unsure();
  const newsResponse=newsQuestion(db,original,lang);
  if(newsResponse)return newsResponse;
  const design=designQuestion(db,original,lang);
  if(design)return design;
  const project=projectQuestion(db,question,lang);
  if(project)return project;
  // Geography answers are tied to one event, never to a project-wide guess.
  const questionText=foldChinese(question).normalize('NFKC').trim().toLowerCase().replace(/[?.。]+$/u,'').trim();
  const placeQuery=questionText.match(/^(?:locations? for|location evidence for|地点证据|地点)\s+([a-z][a-z0-9-]*)$/);
  const requested=questionText.match(/^(venue|institution|fabrication site|planned venue|会场|机构|制造地|计划会场)\s+([a-z][a-z0-9-]*)$/);
  const fab=questionText.match(/^where was ([a-z][a-z0-9-]*) (?:fabricated|manufactured)$/)
    ?? questionText.match(/^([a-z][a-z0-9-]*)\s*的?制造地在哪里$/);
  if(placeQuery||requested||fab){
    const id=placeQuery?.[1]??requested?.[2]??fab![1];
    const e=db.events.get(id);
    if(!e)return unsure();
    const key=requested?.[1];
    const planned=key==='planned venue'||key==='计划会场';
    const role=fab||key==='制造地'||key==='fabrication site'?'foundry':
      key==='机构'||key==='institution'?'institution':key?'venue':undefined;
    const reviewed=e.placeReview;
    const selected=planned?(e.placeLinks??[]).filter(l=>l.status==='planned')
      .flatMap(l=>db.data.geography.filter(g=>g.id===l.place)):
      db.locations(e).filter(g=>!role||g.role===role);
    if(role && !selected.length)return unsure();
    const claims=selected.map(g=>claim(g.id,(planned?(ja ? '開催予定地' : lang === 'zh-tw' ? '計畫會場' : lang === 'zh' ? '计划会场' : 'Planned venue'):regionRoles[g.role][lang])+' · '+g.name[lang]));
    const group=db.geo(e).geo;
    if(!claims.length && !reviewed)return unsure();
    const context=claim(e.id,e.title[lang]+' · '+geoLabels[group][lang]);
    // A review note can mention both a confirmed affiliation and a planned
    // venue. Cite every underlying link even when the question asks for one.
    const ids=[e.location,...(e.placeLinks??[]).map(l=>l.place)];
    const refs=ids.flatMap(id=>id?db.evidence(id,lang):[]);
    context.evidence=[...new Map([...context.evidence,...refs].map(ref=>[ref.id,ref])).values()];
    if(!selected.length && group==='insufficient')return result('insufficient',[context],reviewed?.note[lang]);
    return result(planned||!selected.length?'qualified':'answered',[context,...claims],reviewed?.note[lang]);
  }
  // Only an entire subject phrase can restrict a count. Do not discard
  // unknown qualifiers, places or years, or combine events via a shared story.
  const patterns = [
    ['primary',/^(?:how many events (?:have (.+?) as (?:the|their) (?:main )?subject|are about (.+?) as the main subject)|(.+?)\s*(?:作为主体(?:的事件有多少个|有多少个事件)|是多少个事件的主体))$/],
    ['related',/^(?:how many events list (.+?) as a participant|in how many events is (.+?) a related participant|(.+?)\s*(?:作为关联对象有多少个事件|参与了多少个非主体事件))$/],
    ['all',/^(?:how many events involve (.+?)|与\s*(.+?)\s*相关的事件有多少个)$/],
  ] as const;
  // Preserve hyphens before candidate lookup, including when one member
  // of a name/ID collision has been withdrawn from this edition.
  const literal=(s:string)=>foldChinese(s).normalize('NFKC').toLowerCase().replace(/\s+/gu,' ').trim();
  const input=literal(question).replace(/[?.!。！]+$/u,'').trim();
  for (const [scope,pattern] of patterns) {
    const name=input.match(pattern)?.slice(1).find(Boolean)?.trim();
    if (!name) {
      if (pattern.test(q)) return unsure();
      continue;
    }
    const entries=db.data.entities.filter(p=>[p.id,...Object.values(p.name)].some(s=>literal(s)===name));
    const subject=entries.length===1 ? entries[0] : undefined;
    if (!subject) return unsure();
    const entity=subject.id;
    const matching=db.data.events.filter(e=>db.matches(db.entries.get(e.id)!,{entity,scope}))
      .sort((a,b)=>b.on.localeCompare(a.on)||a.id.localeCompare(b.id));
    if (!matching.length) return unsure();
    const total=matching.length;
    const label=ja?{primary:'主な対象',related:'参加・協力した出来事',all:'関連する出来事'}[scope]:zh?{primary:(lang === 'zh-tw' ? '主體事件' : '主体事件'),related:(lang === 'zh-tw' ? '關聯參與' : '关联参与'),all:(lang === 'zh-tw' ? '全部關聯事件' : '全部关联事件')}[scope]:
      {primary:'Main subject',related:'Related participant',all:'All linked events'}[scope];
    const note=subject.name[lang]+' · '+label+' · '+total+(ja?' 件':zh?(lang === 'zh-tw' ? ' 個事件' : ' 个事件'):total===1?' event':' events')+
      (total>20?(ja?'（最新の20件を表示）':lang === 'zh-tw' ? '，僅列出最近 20 個。' : lang === 'zh' ? '，仅列出最近 20 个。' : ' · latest 20 shown'):'');
    return {...result('answered',matching.slice(0,20).map(eventClaim),note),total,subject:{entity,scope}};
  }
  // Historical ng-spice-rework packages and numbered ngspice releases
  // share a name. Never rank a shorter number as a substitute version.
  if (/rework/.test(q) || (/ng ?spice/.test(q) && /\d/.test(q))) {
    const topic=q.replace(/ng spice/g,'ngspice');
    const match=topic.match(/^(?:when was (?:the )?|what was the release date of |what is the release date of |when did )?(?:ngspice\s*)?(rework\s*)?v?([1-9]\d*)(.*)$/);
    if (!match || (!match[1] && !topic.includes('ngspice'))) return unsure();
    const id=match[1]?'ngspice-rework-'+match[2]:'ngspice-v'+match[2];
    const event=db.events.get(id);
    const suffix=match[3].trim();
    if (!event || event.entity!=='ngspice' || event.kind!=='release' ||
        (suffix && !/^(?:released|come out|release|(?:版本)?(?:何时|哪天|哪年|什么时候)(?:发布|发行)|(?:的)?(?:发布|发行)日期(?:是什么)?)$/.test(suffix)))
      return unsure();
    return result('answered',[eventClaim(event)]);
  }
  // Configuration evidence has its own scope. Require whole predicates so
  // an actual design-use question cannot be answered by an install option.
  const tool = q.match(/^([a-z][a-z0-9]*)\s*(?:支持|可配置|列出)(?:哪些|什么)\s*(?:pdk|工艺套件)$/)?.[1]
    ?? q.match(/^which (?:pdks|process kits) does ([a-z][a-z0-9]*) (?:support|document)$/)?.[1];
  const kit = q.match(/^([a-z][a-z0-9]*)\s*(?:的)?(?:有|包含|列出|提供|支持)?哪些(?:工具|工具配置|变体|配置)$/)?.[1]
    ?? q.match(/^which (?:tools|variants|configurations) (?:are (?:listed|documented) for|does) ([a-z][a-z0-9]*)(?: (?:document|list|support))?$/)?.[1];
  if (tool || kit) {
    const requireTool=!!tool || /工具|配置|tools|configurations/.test(q);
    const rows=db.configurations(lang,{tool,kit}).filter(k=>!requireTool || k.tools.length>0);
    if (!rows.length) return unsure();
    const claims=rows.map(k=>({id:k.id,revision,evidence:k.evidence,
      text:[k.process,k.variants,k.scope,...k.tools.map(t=>t.detail)].join(' · ')}));
    return {...result('qualified',claims,ja ? 'この版に収録された製造プロセスとツールの組み合わせです。設定可能なツールが、個々の設計で実際に使われたとは限りません。' : lang === 'zh-tw' ? '以下為本版收錄的製程與工具設定。可一併安裝或設定工具，不代表特定設計實際使用過該工具。' : lang === 'zh' ? '以下为本版收录的工艺与工具配置。联装或配置说明不能证明具体设计使用了该工具。' : 'These configurations are documented. An installation option or setting alone does not show that a design used the tool.'),
      configuration:true};
  }
  // Project aliases can also name distinct chips made by one team.
  // Resolve only reviewed pairs, and recheck both members in this edition.
  const pair = q.match(/^(.+?)(?:的)?流片(?:与|和)回片(?:时间|日期)(?:分别)?(?:是什么|是何时|是什么时候)$/)
    ?? q.match(/^when did (.+?) tape out and when did (?:its |the )?chips return$/);
  if (pair) {
    const name=pair[1].trim().replace(/\s/g,'');
    const projects=db.data.entities.filter(p=>p.kind==='project' && [p.id,...Object.values(p.name),...localizedAliases(p.aliases,true)]
      .some(s=>normalize(s).replace(/\s/g,'')===name));
    if (projects.length!==1) return unsure();
    const pairs=[
      {project:'xiangshan',design:'yanqihu',names:['yanqihu','yqh','雁栖湖','香山','香山雁栖湖','xiangshan','xiangshanyanqihu']},
      {project:'greyhound',design:'greyhound',names:['greyhound','greyhoundsoc','greyhound系统芯片']},
    ];
    const match=pairs.find(p=>p.project===projects[0].id && p.names.includes(name));
    if (!match) return unsure();
    const sent=db.events.get(match.design+'-tapeout');
    const returned=db.events.get(match.design+'-return');
    if (!sent || !returned || sent.kind!=='tapeout' || returned.kind!=='return' ||
        sent.entity!==match.project || returned.entity!==match.project ||
        sent.shuttle!==returned.shuttle || sent.on>returned.on) return unsure();
    return result('answered',[eventClaim(sent),eventClaim(returned)]);
  }
  // Do not fall back to a single date when the reader asks about both.
  if (/流片|tape ?out/.test(q) && /回片|return/.test(q) &&
      !/顺序|时间线|先后|order|timeline|chronolog/.test(q)) return unsure();
  const compared = comparison(db,question,lang);
  if (compared) return compared;
  // Resolve definitions against complete names and aliases only. Overlapping
  // labels (for instance an organization and a project) require clarification.
  const runs = new Set(q.match(/\btt(?:ihp|sky|gf|boat)?\d+[a-z]?\b/g));
  if (runs.size > 1) return unsure();
  const [run] = runs;
  const shuttle = run && db.runs.get(run);
  if (run && !shuttle) return unsure();
  if (shuttle && shuttle.status === 'cancelled' &&
      /再开|再次|重新|重开|重启|恢复|何时.*开|下次|未来|何时.*投稿|什么时候.*开|re ?open|restart|resume|again|\bwill\b|future|next |when .*open/.test(q)) {
    const fact = claim(shuttle.id, shuttle.name + (ja ? 'は中止されました。' : zh ? ' 已取消。' : ' was cancelled.'));
    const cancellation = shuttle.progress?.find((p) => p.stage === 'cancelled');
    if (cancellation) fact.evidence = fact.evidence.filter((s) => s.id === cancellation.source);
    return result('insufficient', [fact], ja ? '現在の資料からは、募集の再開日を確認できません。' : lang === 'zh-tw' ? '目前版本沒有可核實的重新開放日期。' : lang === 'zh' ? '当前版本没有可核实的重新开放日期。' : 'This edition has no verified reopening date.');
  }
  // A cancellation is evidence for status only. Neither the proposal date
  // nor the date on which the cancellation was checked dates the decision.
  if (shuttle && shuttle.status === 'cancelled' &&
      /取消|cancel/.test(q) && /日期|时间|哪天|何时|哪一?年|哪一?天|几月|什么时候|when|date|day|month|year|time|[12]\d{3}/.test(q)) {
    const fact = claim(shuttle.id, shuttle.name + (ja ? 'は中止されました。' : zh ? ' 已取消。' : ' was cancelled.'));
    const source = shuttle.progress?.find((p) => p.stage === 'cancelled')?.source;
    if (source) fact.evidence = fact.evidence.filter((s) => s.id === source);
    return result('insufficient', [fact], ja ? '資料からは正確な中止日を確認できません。' : lang === 'zh-tw' ? '目前資料沒有紀錄取消的確切日期。' : lang === 'zh' ? '当前资料没有记录取消的确切日期。' : 'The sources do not establish the cancellation date.');
  }
  const meeting = q.match(/\b(orconf|latch up)\s*(20\d{2})\b/);
  if (meeting && /哪国|哪个国家|在哪里|在哪个地区|举办地|which country|where/.test(q)) {
    const [key, series, year] = meeting;
    const venueQuery = q.replace(key, 'meeting').replace(/\s+/g, ' ').trim();
    const asksVenue = [
      /^meeting\s*(?:的)?(?:举办地|会址)(?:在哪里|在哪个国家)?$/,
      /^meeting\s*(?:在(?:哪国|哪个国家|哪里|哪个地区))(?:举行|举办|召开|开幕)?$/,
      /^(?:where|in which country) (?:was|is) meeting(?: held| hosted| located)?$/,
      /^which country hosted meeting$/,
      /^where did meeting take place$/,
    ];
    if (!asksVenue.some((pattern) => pattern.test(venueQuery))) return unsure();
    const matches = db.data.events.filter((e) => e.on.startsWith(year) &&
      normalize(e.title.en).includes(series) && db.locations(e).some(g=>g.role==='venue'));
    if (matches.length !== 1) return unsure();
    const [e] = matches;
    const venues = db.locations(e).filter(g=>g.role==='venue');
    const venue = venues.length===1 ? venues[0] : undefined;
    if (!venue) return unsure();
    return result('answered', [eventClaim(e), claim(venue.id, (ja ? '開催地 · ' : lang === 'zh-tw' ? '活動舉辦地 · ' : lang === 'zh' ? '活动举办地 · ' : 'Venue · ') + venue.name[lang])]);
  }
  const definition = q.match(/^(?:what is |describe |什么是\s*|介绍一下\s*|介绍\s*)(.+)$/)?.[1]
    ?? q.match(/^(.+?)\s*是什么$/)?.[1];
  if (definition && !run) {
    const name = normalize(definition).replace(/\s/g, '');
    const matches = db.data.entities.filter((e) => [e.id, ...Object.values(e.name), ...localizedAliases(e.aliases,true)]
      .some((term) => normalize(term).replace(/\s/g, '') === name));
    const exact = matches.find((e) => normalize(e.id).replace(/\s/g, '') === name);
    // A generic topic page is not a concrete example of that category.
    // Keep exact ID lookup intact and never choose between multiple examples.
    const examples = ja && japaneseExampleTerms.has(name)
      ? matches.filter(e=>!['fsic-pdk','fsic-iso','fsic-tapeout'].includes(e.id)) : matches;
    const entity = exact ?? (examples.length === 1 ? examples[0] : undefined);
    if (!entity) return unsure();
    const entry = claim(entity.id, entity.name[lang] + ' · ' + entity.intro[lang]);
    // A category used to locate an example is not a synonym for the project.
    if (ja && japaneseExampleTerms.has(name) && !exact)
      return result('qualified', [entry], 'この用語に関連する具体例として、次の記録を紹介します。');
    return result('answered', [entry]);
  }
  if (/who |why |which company|谁|为什么|创始人|价格|成本|经费|售价|yield|budget|cost|price/.test(q)) return unsure();
  if (/制造|生产|完工|出货|交付|公司|转型|实测|验证|硅片|量产|上市|投产|收购|manufactur|fabricat|deliver|validat|tested|on silicon|production|company|corporat|acquir/.test(q))
    return unsure();
  const versions = [...q.matchAll(/(?:^|\s|第)v?(\d+)(?=\s|版|$)/g)].map((m) => Number(m[1]));
  if (/版本差异|第.*版|版本变化|edition|revision|compare v|^v\d+ .*v\d+/.test(q) && versions.length === 2) {
    if (versions[0] !== revision - 1 || versions[1] !== revision || revision < 2) return unsure();
    const change = db.compare(versions[0], revision, 10, 0);
    const claims = change.items.flatMap(({ key, kind }) => {
      if (kind === 'removed') return [];
      const id = key.split('/')[1];
      return [claim(id, (ja ? {added:'追加',modified:'変更',invalidated:'参照先の更新'}[kind] : zh ? { added: '新增', modified: '修改', invalidated: '引用更新' }[kind] : kind)
        + ' · ' + key)];
    });
    return { ...result('answered', claims), comparison: { revision, from: revision - 1,
      counts: change.counts, path: 'api/v1/changes/' + (revision - 1) + '-' + revision + '.json',
      truncated: change.total > change.items.length } };
  }
  if (/国家.*最多|全球.*排名|which country.*most|country ranking/.test(q)) {
    const known = db.data.events.filter((e) => db.locations(e).length>0).length;
    return { ...unsure(), coverage: { revision, known, total: db.data.events.length,
      path: 'api/v1/editions/' + revision + '/archive.json',
      scope: ja ? '所在地を確認できる記録のみを集計しています。所属機関の所在地が開催地とは限りません。' : lang === 'zh-tw' ? '僅統計有地區證據的事件，機構所在地不能代替活動地點。' : lang === 'zh' ? '仅统计有地区证据的事件，机构所在地不能代替活动地点。' : 'Only events with documented locations are included. An institution’s address may differ from the venue.' } };
  }
  if (run && /多少|how many|项目数|project count/.test(q)) {
    // Only a single run's submission total is measured. Reject requests about
    // subsets, manufacturing, returns or a sum across multiple runs.
    const count = q.replace(run, '').replace(/\s+/g, ' ').trim();
    const submissionTotal = [
      /^(?:有|共|收到|收到了|一共|共收到)?多少个?(?:投稿项目|提交的项目|项目投稿)$/,
      /^投稿项目数$/, /^submitted project count$/, /^新投稿项目数是多少$/, /^how many new projects were submitted to$/,
      /^how many (?:projects|designs) (?:were )?submitted(?: to| for| in)?$/,
      /^how many submissions(?: were received| did receive)?(?: for| to)?$/,
    ];
    if (!submissionTotal.some((pattern) => pattern.test(count))) return unsure();
    const m = db.data.metrics.find((item) => item.shuttle === run && item.measure === 'submitted-projects');
    if (!m) return unsure();
    return result('answered', [claim(m.id, run.toUpperCase() + (ja ? 'の応募件数は' + m.value + '件です。同じシャトルは重複して数えていません。' : lang === 'zh-tw' ? ' 投稿件數為 ' + m.value + '，同一批次不重複計算。' : zh ?
      ' 投稿项目数为 ' + m.value + '，按批次去重。' : ' received ' + m.value + ' submitted projects, counted once per run.'))]);
  }
  if (shuttle && /制程|工艺|pdk|process node|which process|what process/.test(q)) {
    const processQuery = q.replace(shuttle.id,'run').replace(/\s+/g,' ').trim();
    const asksProcess = [
      /^run\s*(?:使用|采用|用)?(?:的)?(?:哪种|什么|哪个)?\s*(?:工艺|制程|pdk)(?:节点)?(?:是什么|是哪种|是哪个)?$/,
      /^(?:which|what) (?:process(?: node)?|pdk) (?:does|did) run use$/,
      /^(?:which|what) (?:process(?: node)?|pdk) is (?:listed )?for run$/,
      /^what is the (?:process(?: node)?|pdk) (?:of|for) run$/,
    ];
    if (!shuttle.process || !asksProcess.some((pattern) => pattern.test(processQuery))) return unsure();
    const fact = claim(shuttle.id, shuttle.name + ' · ' + shuttle.process);
    if (shuttle.processSource) fact.evidence = fact.evidence.filter((s) => s.id === shuttle.processSource);
    return result('answered', [fact]);
  }
  if (shuttle && shuttle.status === 'submitted' && /回片|到货|发货|shipp|chip.*arriv|silicon.*return|simproc.*return|simproc.*arriv/.test(q) &&
      !/顺序|timeline|chronolog|时间线|哪家|向谁|where|future|will /.test(q)) {
    const stage = /发货|shipp/.test(q) ? 'shipped' : 'returned';
    const step = shuttle.progress?.find((p) => p.stage === stage);
    if (!step) return unsure();
    if (step.sample) {
      // A project report cannot date delivery for another design, every
      // customer, or an entire run. Parse the complete request.
      const scoped=q.replace(shuttle.id,'run').replace(normalize(step.sample),'sample')
        .replace(/\s+/g,' ').trim();
      const evidence=/^(?:run\s*(?:有|有没有|是否有)(?:回片|到货)(?:记录|证据|依据)(?:吗)?|is there evidence of run (?:silicon return|chip arrival))$/;
      const named=/^(?:(?:sample\s*run|run\s*sample)\s*(?:何时|什么时候|是否已)(?:回片|到货)|when did (?:sample run|run sample) (?:chips? |silicon )?(?:arrive|return))$/;
      if (!evidence.test(scoped) && (!q.includes(normalize(step.sample)) || !named.test(scoped))) return unsure();
    }
    const fact = claim(shuttle.id, (ja ? '資料で確認できる時点 · ' : zh ? '截至 ' : 'By ') + step.asOf + ' · ' + step.note[lang]);
    fact.evidence = fact.evidence.filter((s) => s.id === step.source);
    if (/具体|精确|确切|exact|what day/.test(q)) return unsure([fact]);
    return result('qualified', [fact], ja ? '資料から確認できるのは、この日までにその段階に達していたことです。実際の日付はこれより早い可能性があります。' : lang === 'zh-tw' ? '依現有證據，最遲在這個時間點已達到該階段。' : lang === 'zh' ? '这是证据时间上界。' : 'The project reached this stage by the date shown, possibly earlier.');
  }
  if (run && db.runs.get(run)?.status === 'cancelled') {
    if (!/取消|cancel|状态|status|提交|投稿|流片|回片|submit|tape.?out/.test(q)) return unsure();
    const plans = db.data.events.filter((e) => e.shuttle === run && e.kind === 'plan');
    const premise = /完成|成功|是否|did |was |submit|tape.?out|回片/.test(q);
    return result(premise ? 'corrected' : 'answered', [claim(run, run.toUpperCase() + (ja ? 'は中止されました。' : zh ? ' 已取消。' : ' was cancelled.')),
      ...plans.slice(0, 2).map(eventClaim)]);
  }
  if (/ngspice/.test(q) && /first|earliest|首次|首发|最早/.test(q))
    return unsure(db.data.entities.filter((e) => e.id === 'ngspice').map((e) => claim(e.id, db.data.wiki[e.id][lang])));
  if (/dreamplace/.test(q) && /倍|加速|speedup|faster/.test(q)) {
    const report = db.data.news.find((n) => n.id === 'dreamplace-report');
    const event = db.events.get('dreamplace-dac');
    if (!report || !event || !report.events.includes(event.id) || event.sources.length < 2) return unsure();
    const fact = claim(report.id, report.summary[lang]);
    fact.evidence = [...new Map([...db.evidence(event.id, lang), ...fact.evidence]
      .map((s) => [s.id, s])).values()];
    return result('qualified', [fact, eventClaim(event)]);
  }
  if (/价格|成本|售价|多少|经费|收益|市值|功耗|频率|谁|which company|how many|who |why |price|cost|budget|power consumption|frequency|market cap|yield|股票|地址|电话|email|预测|future/.test(q))
    return unsure();
  if (run && /报道|报告|report|article/.test(q)) {
    const reports = db.data.news.filter((n) => n.events.some((id) => db.events.get(id)?.shuttle === run));
    if (reports.length !== 1) return unsure();
    const n = reports[0];
    const day = db.evidence(n.id, lang)[0].published;
    return day ? result('answered', [claim(n.id, day + ' · ' + n.title[lang])]) : unsure();
  }
  // A project launch and the start of a later cohort can share a label and
  // event kind. Require an explicit cohort match before using its date.
  const asksLaunch = /起源|启动|诞生|开始|成立|beg[ai]n|start|origin|found|formed/.test(q);
  if (asksLaunch && /一生一芯|\bysyx\b|one student one chip/.test(q)) {
    // Parse the whole subject. A range, "latest", an unknown ordinal or
    // another milestone must never fall back to the project's start.
    const subject = q.replace(/one student one chip|一生一芯/g, 'ysyx')
      .replace(/^when did |^when was |^what year did /, '')
      .replace(/ (?:begin|start|launch|started|launched)$/, '')
      .replace(/(?:何时|什么时候|哪年|哪一年|具体哪天)(?:启动|开始|成立)$/, '')
      .replace(/\s+/g, ' ').trim();
    if (!/^(?:ysyx|ysyx(?:项目|计划|教学计划))$/.test(subject)) {
      const cohort = /^(?:ysyx(?: s)? ?(?:第二期|第2期|second cohort|2nd cohort|cohort 2)|(?:the )?(?:second|2nd) cohort of ysyx)$/.test(subject)
        ? '第二期'
        : /^(?:ysyx(?: s)? ?(?:第三期|第3期|third cohort|3rd cohort|cohort 3)|(?:the )?(?:third|3rd) cohort of ysyx)$/.test(subject)
          ? '第三期' : undefined;
      if (!cohort) return unsure();
      const launches = db.data.events.filter((e) => e.entity === 'ysyx' &&
        e.kind === 'launch' && e.title.zh.includes(cohort));
      if (launches.length !== 1) return unsure();
      if (/具体|精确|哪天|exact|what day/.test(q) && launches[0].on.length < 10)
        return unsure([eventClaim(launches[0])]);
      return result('answered', [eventClaim(launches[0])]);
    }
  }
  // A participant label alone cannot distinguish the start of an ISA
  // from a later meeting or partnership. Require the requested scope.
  const isaStart = /^(?:risc ?v\s*(?:项目|指令集)?(?:何时|什么时候|哪年)(?:开始|启动|诞生)|when did (?:the )?risc ?v(?: project)? (?:begin|start))$/.test(q);
  const workshop = /研讨会|workshop/.test(q);
  // A team entry indexes several chips. Require the named design in the
  // event itself, including when only one stage is requested.
  const chips = q.match(/\b(?:tinycgra|pcs lite|simproc|cv32e40x)\b/g) ?? [];
  const ranked = index.rank(question, {}, 'events').filter(({ entry, reasons }) => {
    const e = db.events.get(entry.row.id)!;
    if (run && e.shuttle !== run) return false;
    // Search indexes participants for discovery. The event date belongs
    // to its subject, not to a cited author, a related tool or its PDK.
    if (normalize(e.id)!==q && (e.contributions || e.technologyLinks ||
        /流片|回片|\btape(?:d)? ?out\b|\breturn(?:ed|s)?\b/.test(q.replace(/tiny tapeout/g,'')))) {
      const subject=db.data.entities.find(p=>p.id===e.entity)!;
      const names=[subject.id,...Object.values(subject.name),...localizedAliases(subject.aliases,true)].map(normalize);
      const named=names.some(name=>name.length>=2 && (/[\u3400-\u9fff]/.test(name)
        ? q.includes(name) : (' '+q.replace(/[\u3400-\u9fff]/g,' ')+' ').includes(' '+name+' ')));
      if (!named && (!run || e.kind==='tapeout' || e.kind==='return')) return false;
    }
    if (chips.length && /流片|回片|tape.?out|return/.test(q)) {
      const names = normalize(e.title.en+' '+e.summary.en);
      if (chips.some(chip=>!names.includes(chip))) return false;
    }
    if (e.entity === 'risc-v' && e.kind==='launch' && !isaStart &&
        /芯片|处理器|源码|源代码|硬件|chip|processor|source code|hardware|silicon/.test(q)) return false;
    if (isaStart && (e.entity !== 'risc-v' || e.kind !== 'launch' || !e.milestone)) return false;
    if (workshop && !/研讨会|workshop/i.test(e.title.zh + e.title.en)) return false;
    if (asksLaunch && e.kind === 'launch') {
      const titles = normalize(Object.values(e.title).join(' '));
      if (/第[一二三四五六七八九十0-9]+期|\bcohort\b/.test(titles)) return false;
    }
    return reasons.some((r) => r.startsWith('alias:') || r === 'id' || r === 'title' ||
      (r.startsWith('title:') && /[a-z]/.test(r.slice(6)) && /\d/.test(r.slice(6))));
  });
  const best = ranked[0];
  if (!best) return unsure();
  const e = db.events.get(best.entry.row.id)!;
  const ids = ranked.slice(0, 3).map((hit) => hit.entry.row.id);
  if (/顺序|时间线|先后|先.*后|order|timeline|chronolog/.test(q)) {
    const items = db.data.events.filter((item) => run ? item.shuttle === run : item.entity === e.entity)
      .sort((a, b) => a.on.localeCompare(b.on) || a.id.localeCompare(b.id));
    if (items.length < 2) return unsure();
    return result('answered', items.slice(0, 10).map(eventClaim),
      ja ? '開始日順に最初の10件を表示します。日付の記載が不十分な場合、前後関係は推定していません。' : lang === 'zh-tw' ? '按起始日期排列，同一時間精度內不推斷先後。顯示前 10 項。' : lang === 'zh' ? '按起始日期排列，同一时间精度内不推断先后。显示前 10 项。' : 'The first 10 events are sorted by start date. Where the dates are too imprecise, the order is unknown.');
  }
  if (ranked[1]?.score === best.score) return unsure();
  const exact = normalize(e.id) === q;
  if (!exact && !/何时|什么时候|哪年|哪天|日期|几月|时间|何年|哪一年|when|what (year|date|day|month)|^date |是否|吗$|did |was |发布了什么|what changed/.test(q))
    return unsure();
  if (!exact && !supports(q, e, revision)) return unsure();
  if (/具体哪天|具体日期|精确到日|exact day|exact date|what day/.test(q) && e.on.length < 10)
    return unsure([eventClaim(e)]);
  if (!exact) {
    if (/流片|\btape(?:d)? ?out\b/.test(q.replace(/tiny tapeout/g, '')) && e.kind !== 'tapeout') return unsure();
    if (/回片|\breturn(?:ed|s)?\b/.test(q) && e.kind !== 'return') return unsure();
    if (/截止|deadline|\bclos/.test(q) && e.kind !== 'deadline') return unsure();
    if (run && /开放|开启|开始|征稿|\bopen|\bbeg[ai]n|start accepting/.test(q) && e.kind !== 'opening') return unsure();
    if (run && !/开放|征稿|开始|截止|关闭|\bopen|deadline|\bclos|accepting|回片|流片|return|tape.?out/.test(q)) return unsure();
  }
  const asserted = q.match(/(?:^|[^\d])((?:19|20)\d{2})(?:年|\s|$)/)?.[1];
  if (asserted && asserted !== e.on.slice(0, 4)) return result('corrected', [eventClaim(e)], '', ids);
  return result('answered', [eventClaim(e)], '', ids);
}
