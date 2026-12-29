import type { Language } from '../../../../schemas/archive';
import type { Library } from './library';
import { normalize } from './search';

// Recognize only whole requests. A missing target, qualifier or record
// must not silently turn an intersection into a broader lookup.
export function comparison(db: Library, question: string, lang: Language) {
  const ja=lang==='ja';
  const zh=lang==='zh'||lang==='zh-tw';
  const original=normalize(question).replace(/\.$/,'');
  const pdkOnly=/是哪些案例实际使用的工艺$/.test(original);
  const q=original
    .replace(/^which (designs|projects|cases) have (?:direct )?evidence of using (.+)$/,'which $1 use $2')
    .replace(/^which (designs|projects|cases) have (?:direct )?evidence of implementing (.+)$/,'which $1 implement $2')
    .replace(/^哪些(?:设计|项目|案例)有(使用|实现)\s*(.+?)\s*的(?:直接)?证据$/,'哪些案例$1 $2')
    .replace(/^(.+?)\s*是哪些案例实际使用的工艺$/,'哪些案例使用 $1');
  const revision=db.revision;
  const claim=(id:string,text:string,refs?:string[])=>({
    id,text,revision,evidence:db.evidence(id,lang).filter(s=>!refs || refs.includes(s.id)),
  });
  const done=(claims:ReturnType<typeof claim>[],note='')=>{
    if (!claims.length || claims.some(c=>!c.evidence.length)) return {
      status:'insufficient' as const,claims:[],candidates:[],
      note:ja?'この版には同じ条件で比較できる資料がありません。':lang === 'zh-tw' ? '本版缺少可依相同標準比較的證據。' : lang === 'zh' ? '本版没有足以比较的同口径证据。' : 'This edition lacks enough evidence for a fair comparison.',
    };
    return {status:note?'qualified' as const:'answered' as const,claims,note,
      candidates:[...new Set(claims.map(c=>c.id))].slice(0,3)};
  };
  const subject=q.match(/^(?:(?:有)?哪些(?:设计|项目|案例)\s*(?:同时|共同)?|which (?:designs|projects|cases) )(.+)$/)?.[1];
  if (subject && /^(?:采用|使用|用到|实现|use |implement )/.test(subject)) {
    const clauses=subject.replace(/ together$/,'').split(/\s*(?:并且?|且|\band\b)\s*(?=实现|implement )/);
    const requested=new Map<string,boolean>();
    for (const clause of clauses) {
      const part=clause.match(/^(使用了?|采用了?|用到|实现了?|use |implement )\s*(?:both )?(.+)$/);
      if (!part) return done([]);
      const isa=/^(实现|implement)/.test(part[1]);
      for(const word of part[2].split(/\s*(?:和|与|及|\band\b)\s*/)) {
        const targets=db.data.entities.filter(e=>[e.id,...Object.values(e.name)].some(name=>normalize(name)===word.trim()));
        const target=targets.length===1 ? targets[0] : undefined;
        if (!target || requested.has(target.id)) return done([]);
        requested.set(target.id,isa);
      }
    }
    const cases=db.findCases([...requested.keys()],lang);
    const result=done(cases.flatMap(item=>{
      const edges=item.edges.filter(e=>(!pdkOnly || e.relation==='uses-pdk') &&
        requested.get(e.target)===(e.relation==='implements-isa'));
      if (new Set(edges.map(e=>e.target)).size!==requested.size) return [];
      const links=edges.map(e=>{
        const verb=e.relation==='implements-isa'?(ja?'実装した命令セット：':lang === 'zh-tw' ? '實作 ' : lang === 'zh' ? '实现 ' : 'implements '):
          e.relation==='uses-pdk'?(ja?'使用した PDK：':lang === 'zh-tw' ? '使用製程套件 ' : lang === 'zh' ? '使用工艺套件 ' : 'uses PDK '):(ja?'使用ツール：':zh?'使用工具 ':'uses tool ');
        const target=db.data.entities.find(t=>t.id===e.target)!;
        return verb+target.name[lang];
      });
      return [claim(item.eventId,[item.version,...links].join(' · '),edges.flatMap(e=>e.sources))];
    }));
    return result.claims.length ? {...result,total:result.claims.length,selection:{key:'uses' as const,ids:[...requested.keys()]}} : result;
  }

  const runs=q.match(/\btt(?:ihp|sky|gf|boat)?\d+[a-z]?\b/g)??[];
  // Normalize strips @ from user input, so only a matched shuttle can fill a slot.
  const request=q.replace(/\btt(?:ihp|sky|gf|boat)?\d+[a-z]?\b/g,'@');
  if (runs.length>=2) {
    const metric=/^@(?:\s*[和与]\s*@){1,2}\s*(?:分别|各)有多少(?:个)?投稿项目$|^compare submissions for @(?: and @){1,2}$/.test(request);
    const process=/^@(?:\s*[和与]\s*@){1,2}\s*(?:使用的|的)?工艺有什么不同$|^compare (?:the )?(?:processes|pdks) (?:of|for) @(?: and @){1,2}$/.test(request);
    if ((!metric&&!process) || new Set(runs).size!==runs.length || runs.some(id=>!db.runs.has(id))) return done([]);
    const {items}=db.compareRuns(runs,lang);
    if(items.some(r=>metric?!r.metric:!r.process)) return done([]);
    const result=done(items.map(row=>metric?
      claim(row.metric!.id,row.name+(ja?' 応募件数 · ':lang === 'zh-tw' ? ' 投稿專案 · ' : lang === 'zh' ? ' 投稿项目 · ' : ' submissions · ')+row.metric!.value):
      claim(row.id,row.name+' · '+row.process,row.processSource?[row.processSource]:row.sources)));
    return result.claims.length ? {...result,selection:{key:'compare' as const,ids:runs}} : result;
  }
  if (runs.length===1) {
    const id=runs[0];
    const counts=request.match(/^@\s*的?\s*(\d+)\s*(?:和|与)\s*(\d+)\s*(?:有何区别|有什么区别|有什么不同|为什么不同)$/)
      ?? request.match(/^why do @ counts differ between (\d+) and (\d+)$/)
      ?? request.match(/^why does @ list both (\d+) and (\d+)$/);
    if (counts || /^@\s*的投稿数与送制设计数有何区别$|^how do @ submissions differ from designs sent for fabrication$/.test(request)) {
      const metric=db.data.metrics.find(m=>m.shuttle===id);
      const stage=db.runs.get(id)?.progress?.find(s=>s.stage==='submitted' && /版图/.test(s.note.zh) && /fabrication|manufacture/.test(s.note.en));
      if (!metric || !stage) return done([]);
      if (counts) {
        // Check both supplied numbers. Never promote a number in prose to
        // a new metric, or accept an arbitrary pair from the question.
        const layout=stage.note.en.match(/\b(\d+) designs (?:in|on) the layout\b/)?.[1];
        if (!layout || [layout,String(metric.value)].sort().join()!==counts.slice(1).sort().join()) return done([]);
      }
      return done([claim(metric.id,(ja?'応募件数 · ':lang === 'zh-tw' ? '投稿專案 · ' : lang === 'zh' ? '投稿项目 · ' : 'Submissions · ')+metric.value),
        claim(id,(ja?'資料で確認できる時点 · ':zh?'截至 ':'By ')+stage.asOf+' · '+stage.note[lang],[stage.source])],
        ja?'一方は応募件数、もう一方は製造用に提出したレイアウトに含まれる設計数です。集計対象が異なるため、両者を足し合わせることはできません。':lang === 'zh-tw' ? '送交製造的設計數與投稿數分開列示，不能相加。' : lang === 'zh' ? '送制记录与投稿指标分别列示，不能相加。' : 'One count covers submissions. The other covers designs included in the layout sent for fabrication. Do not add the two counts.');
    }
    if (/^@\s*的(?:投稿)?截止日和报道日(?:期)?分别(?:是什么|是哪天)$|^what were the @ deadline and report date$|^when was the @ deadline and when was it reported$/.test(request)) {
      const deadlines=db.data.events.filter(e=>e.shuttle===id && e.kind==='deadline');
      if (deadlines.length!==1) return done([]);
      const [event]=deadlines;
      const articles=db.data.news.filter(n=>n.events.includes(event.id));
      if(articles.length!==1) return done([]);
      const [report]=articles;
      const publication=db.evidence(report.id,lang)[0].published;
      if (!publication) return done([]);
      return done([claim(event.id,(ja?'応募締切 · ':zh?'截止 · ':'Deadline · ')+event.on),
        claim(report.id,(ja?'記事公開日 · ':lang === 'zh-tw' ? '原文發布 · ' : lang === 'zh' ? '原文发布 · ' : 'Published · ')+publication)]);
    }
  }
  const number=q.match(/^(?:risc ?v\s*技术报告\s*(20\d\d \d+)\s*何时发布|when was risc v (?:technical )?report (20\d\d \d+) published)$/);
  if (number) {
    const key=(number[1]??number[2]).replace(' ','-');
    const reports=db.data.events.filter(e=>e.entity==='risc-v' && e.kind==='release' &&
      e.summary.en.match(/\b20\d\d-\d+\b/)?.[0]===key);
    return done(reports.length===1?[claim(reports[0].id,reports[0].on+' · '+reports[0].title[lang])]:[]);
  }
}
