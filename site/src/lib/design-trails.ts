import type { Archive, Language } from '../../../schemas/archive';
import { designIndex } from './designs';

type Words = Record<Language,string>;
type Chapter = {
  event: string;
  source: string;
  report?: string;
  designs?: string[];
  question: Words;
};

// Editorial questions are part of the reviewed interface. Dates, observations,
// publication links and citations are resolved from the active edition.
const guides: {id:string; title:Words; lead:Words; chapters:Chapter[]}[] = [
  {
    id:'tt-designs',
    title:{
      zh:'Tiny Tapeout · 从投稿到点亮屏幕',
      'zh-tw':'Tiny Tapeout · 從投稿到點亮螢幕',
      en:'Tiny Tapeout · From submission to a working display',
      ja:'Tiny Tapeout · 応募から画面表示まで',
    },
    lead:{
      zh:'从初次征集读起，再对照同一批次里的两个设计。屏幕上的图案能证明哪一个电路工作了？',
      'zh-tw':'從首次徵件讀起，再對照同一批次的兩項設計。螢幕上的圖案能證明哪一個電路正常運作？',
      en:'Start with the first call for designs. Then compare two entries on a later chip. Which circuit did the image on the screen actually test?',
      ja:'最初の募集を振り返り、その後の同じシャトルに載った二つの設計を比べます。画面の映像から動作を確認できるのは、どちらの回路でしょうか。',
    },
    chapters:[
      {
        event:'tt01-closes',source:'tt01-report',report:'tt01-on-mpw7',
        question:{zh:'征集截止和报道发布相隔多久？','zh-tw':'徵件截止與報導發布相隔多久？',en:'How long after the deadline did the report appear?',ja:'募集の締め切りから報告の公開まで何日あった？'},
      },
      {
        event:'tinyqv-gf02',source:'tinyqv-layout',designs:['ttgf0p2-039-tinyqv'],
        question:{zh:'如何从版图目录找到处理器的代码版本？','zh-tw':'如何從佈局目錄找到處理器的程式碼版本？',en:'Which processor revision does the layout entry point to?',ja:'レイアウトの一覧からプロセッサのどのリビジョンを特定できる？'},
      },
      {
        event:'tt-wafer-test',source:'tt-wafer-vga',report:'tt-wafer-vga-news',designs:['ttgf0p2-033-vga'],
        question:{zh:'VGA 演示验证了哪一项设计？','zh-tw':'VGA 示範驗證了哪一項設計？',en:'Which design produced the VGA output?',ja:'VGA出力を実演したのはどの設計？'},
      },
    ],
  },
  {
    id:'ecos-designs',
    title:{
      zh:'ECOS · 追踪首轮 55 nm 芯片的测试结果',
      'zh-tw':'ECOS · 追蹤首輪 55 nm 晶片的測試結果',
      en:'ECOS · Reading the first 55 nm test results',
      ja:'ECOS · 初回の55 nmチップの試験結果を読む',
    },
    lead:{
      zh:'先查工艺套件的使用范围，再按芯片编号读实测报告。哪些问题出现在板级测试中？单独测试一个模块又能说明什么？',
      'zh-tw':'先查製程套件的使用範圍，再依晶片編號閱讀實測報告。板級測試發現哪些問題？單獨測試一個模組又能說明什麼？',
      en:'Check the process kit’s intended use, then follow the chip IDs through the report. What did the board tests reveal? What can an isolated block test tell us?',
      ja:'まずプロセス設計キットの用途を確認し、チップの番号を手掛かりに試験報告を読みます。基板上の試験と単一の回路ブロックの試験から、それぞれ何が分かるでしょうか。',
    },
    chapters:[
      {
        event:'ics55-release',source:'ics55-docs',report:'ics55-news',
        question:{zh:'ICS55 适合哪些试制场景？','zh-tw':'ICS55 適用於哪些試製情境？',en:'What kinds of prototypes does ICS55 support?',ja:'ICS55はどのような試作に使える？'},
      },
      {
        event:'ecos-first-results',source:'ecos-results',report:'ecos-news',designs:['ysyx-8-c2','ysyx-8-c3'],
        question:{zh:'哪些处理器样片出现了接口异常？','zh-tw':'哪些處理器樣片出現介面異常？',en:'Which processor samples showed interface faults?',ja:'どの試作チップでインターフェースの異常が見つかった？'},
      },
      {
        event:'factory-ip-tools',source:'ecos-results',designs:['ecos-55-t2-pll'],
        question:{zh:'T2 对照芯片测试了什么？','zh-tw':'T2 對照晶片測試了什麼？',en:'What did the team test on its T2 control chip?',ja:'比較用のT2チップで試験したのは何か？'},
      },
    ],
  },
];

export function designTrails(data:Archive,lang:Language){
  const index=designIndex(data);
  const sources=new Map(data.sources.filter(s=>s.verification==='checked').map(s=>[s.id,s]));
  function chapter(step:Chapter){
    const event=data.events.find(e=>e.id===step.event);
    const source=sources.get(step.source);
    if(!event || !source || !event.sources.includes(source.id))return;
    const subject=data.entities.find(p=>p.id===event.entity);
    const run=data.tapeouts.find(t=>t.id===event.shuttle);
    if(!subject || (event.shuttle && !run))return;
    const report=data.news.find(n=>n.id===step.report && n.events.includes(event.id) && n.source===source.id);
    if(step.report && !report)return;
    const designs=(step.designs??[]).flatMap(id=>{
      const row=index.forEvent(event.id).find(d=>d.id===id);
      const link=row?.claims[0]?.link;
      if(!row || !link || !link.sources.includes(source.id))return [];
      return [{id,run:row.run,project:row.project,link}];
    });
    if(designs.length!==(step.designs?.length??0))return;
    return {event,source,report,subject,run,designs,question:step.question[lang]};
  }
  return guides.flatMap(guide=>{
    const stops=guide.chapters.map(chapter).filter(stop=>stop!==undefined);
    if(stops.length!==guide.chapters.length)return [];
    const ids=stops.flatMap(stop=>stop.designs.map(d=>d.id));
    if(new Set(stops.flatMap(stop=>stop.designs.map(d=>d.run.id))).size!==1)return [];
    return [{id:guide.id,title:guide.title[lang],lead:guide.lead[lang],stops,ids}];
  });
}

export type DesignTrail=ReturnType<typeof designTrails>[number];
