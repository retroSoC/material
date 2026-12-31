import {designRoles,designStages,type Language} from '../../../../schemas/archive';
import {designLabels} from '../design-labels';
import {foldChinese} from '../chinese-query';
import type {DesignFilter} from '../design-records';
import type {KnowledgeResult} from './answer';
import type {Library} from './library';

export function designQuestion(db:Library,question:string,lang:Language):KnowledgeResult|undefined {
  if(db.revision<109)return;
  const t=(zh:string,tw:string,en:string,ja:string)=>({zh,'zh-tw':tw,en,ja})[lang];
  function normalize(value:string){
    const raw=value.normalize('NFKC').trim().replace(/[?。!]+$/,'').trim().toLowerCase();
    return lang==='ja'?raw:foldChinese(raw).replace('篩选','筛选');
  }
  const q=normalize(question);
  const unknown=():KnowledgeResult=>({status:'insufficient',claims:[],candidates:[],
    note:t('未找到能确认该设计、版本和批次的记录。','找不到能確認該設計、版本與批次的紀錄。',
      'No verified record matches this design, revision and run.','該当する設計、リビジョン、シャトルの記録を確認できません。')});
  const filters:DesignFilter={};
  const compare=q.match(/^(?:compare designs|比较设计|对比设计|設計比較)\s+(.+)$/);
  const direct=q.match(/^(?:design|设计实例|設計情報)\s+([a-z0-9-]+)$/);
  const project=q.match(/^(.+?)\s*(?:参加了|参与了|出现于|收录于)(?:哪些|哪个)(?:流片)?批次$/)
    ??q.match(/^which (?:shuttles?|runs?) (?:included|listed) (.+)$/)
    ??q.match(/^(.+?)\s*はどのシャトルに収録されましたか$/);
  const shuttle=q.match(/^([a-z][a-z0-9-]*)\s*(?:收录了|有)哪些设计$/)
    ??q.match(/^which designs (?:are|were) (?:listed )?(?:on|in) ([a-z0-9-]+)$/)
    ??q.match(/^([a-z0-9-]+)\s*に収録された設計は何ですか$/);
  const entry=q.match(/^([a-z][a-z0-9-]*)\s*#([a-z0-9._-]+)(?:\s*(?:的设计版本|的提交版本|のリビジョン|revision))?$/);
  const command=q.match(/^(?:designs|设计筛选|設計検索)\s+(.+)$/);
  const returned=/^(?:哪些设计已收到样片|哪些设计已回片|which designs have received samples|試作チップを受け取った設計はどれですか)$/.test(q);
  const attempt=/^(?:retrosoc\s*(?:是否已在|是否在|在)\s*tt10\s*(?:成功)?(?:流片|提交|送制)(?:了吗|吗)?|did retrosoc (?:tape out|submit) (?:on|to) tt10|retrosoc\s*は\s*tt10\s*に提出されましたか)$/.test(q);
  const sample=/^(?:simproc\s*(?:回片|到货)是否代表整批交付|does simproc receipt mean the whole run was delivered|simprocの受領は全数納品を意味しますか)$/.test(q);
  if(compare||direct){
    const ids=compare?compare[1].split(/\s*(?:,|、|\band\b|和|与|と)\s*/):[direct![1]];
    if(ids.length<(compare?2:1)||ids.length>3||new Set(ids).size!==ids.length ||
        ids.some(id=>!db.designs().some(r=>r.id===id)))return unknown();
    filters.ids=ids;
  }else if(command){
    const args=new URLSearchParams();
    for(const token of command[1].split(/\s+/)){
      const part=token.match(/^(project|run|revision|role|stage)=([a-z0-9-]+)$/);
      if(!part||args.has(part[1]))return unknown();
      args.set(part[1],part[2]);
    }
    Object.assign(filters,Object.fromEntries(args));
    if(filters.revision && !/^[a-f0-9]{40}$/.test(filters.revision) ||
      filters.stage && !designStages.some(s=>s===filters.stage) ||
      filters.role && !designRoles.some(s=>s===filters.role))return unknown();
  }else if(project){
    const key=project[1].trim();
    const projects=db.data.entities.filter(p=>p.kind==='project');
    const exact=projects.find(p=>p.id===key);
    // Discovery keywords can name a collaborator, a process or another design.
    const named=projects.filter(p=>Object.values(p.name).some(n=>normalize(n)===key));
    if(exact)filters.project=exact.id;
    else if(named.length===1)filters.project=named[0].id;
    else if(named.length)return unknown();
    else {
      const shorthand=new Map([['simproc','ttsky25b-642-simproc'],['tt06 adc','tt-sdr-tt06-adc'],
        ['qtcore-a1','tt03-44-qtcore-a1'],['tinycgra','ttsky26b-206-tinycgra'],['pcs lite','ttsky26b-874-pcs-lite']]);
      const instances=db.designs().filter(r=>r.id===key || r.id===shorthand.get(key) ||
        r.claims.some(c=>Object.values(c.name).some(n=>normalize(n)===key)));
      if(instances.length!==1)return unknown();
      filters.ids=[instances[0].id];
    }
  }else if(shuttle||entry){
    filters.run=(shuttle??entry)![1];
    if(entry){
      const named=db.designs(filters).filter(r=>r.entry?.toLowerCase()===entry[2]);
      if(named.length!==1)return unknown();
      filters.ids=[named[0].id];
    }
  }else if(returned)filters.stage='returned';
  else if(attempt)Object.assign(filters,{project:'retrosoc',run:'tt10',role:'intent'});
  else if(sample)Object.assign(filters,{project:'uoft-asic',run:'ttsky25b',stage:'returned'});
  else return;

  const rows=db.designs(filters);
  if(!rows.length)return unknown();
  const params=new URLSearchParams();
  if(filters.ids)params.set('compareDesigns',filters.ids.join(','));
  else for(const [k,v] of Object.entries(filters))params.set('design'+k[0].toUpperCase()+k.slice(1),String(v));
  const {roles,stages}=designLabels(lang);
  const claims=rows.slice(0,5).flatMap(row=>row.claims.map(c=>{
    const run=db.runs.get(row.run)!;
    const refs=[...new Set([...c.sources,...(row.processSource?[row.processSource]:[])])];
    return {id:c.event,designId:row.id,revision:db.revision,
      text:[run.name+(row.entry?' #'+row.entry:''),c.name[lang],roles[c.role],stages[c.stage],row.process,
        row.revision?.slice(0,10),c.note[lang]].filter(Boolean).join(' · '),
      evidence:refs.flatMap(id=>db.evidence(id,lang))};
  }));
  const cancelled=rows.every(r=>db.runs.get(r.run)?.status==='cancelled');
  const uncertain=entry&&!rows[0].revision;
  const limited=rows.some(r=>r.claims.some(c=>c.stage==='planned')) || sample;
  const note=cancelled?t('该批次已取消，只有投稿意向。','該批次已取消，僅有投稿意向。','The run was cancelled. Only intent is documented.','このシャトルは中止され、応募の意向のみが記録されています。'):
    uncertain?t('未确认送制代码版本。','送製的程式碼版本待確認。','The submitted revision is unconfirmed.','提出したコードのリビジョンは未確認です。'):
    sample?t('单个样品无法证明整批交付。','單一樣品無法證明整批交付。','One sample does not establish delivery of the run.','個別の受領記録から全数納品は確認できません。'):
    t('仅限已核实的设计记录。事件日期不代表制造日。','僅限已核實的設計紀錄。事件日期不代表製造日。',
      'Only reviewed designs are shown. Event dates are not manufacturing dates.','確認済みの設計のみを表示します。出来事の日付は製造日を示すものではありません。');
  const count=rows.length;
  const scope=count>5?t(
    '共 '+count+' 个设计，以下展开前 5 个。','共 '+count+' 個設計，以下展開前 5 個。',
    'Showing the first 5 of '+count+' designs.',count+' 件中、最初の 5 件の設計を表示します。'
  ):'';
  return {status:cancelled&&attempt?'corrected':uncertain||limited?'qualified':'answered',
    total:rows.length,claims,candidates:claims.map(c=>c.id).slice(0,3),note:scope?scope+' '+note:note,
    designQuery:params.toString(),designIds:rows.map(r=>r.id),
    observations:rows.map(r=>({id:r.id,revision:r.revision,run:r.run,project:r.project,entry:r.entry,
      claims:r.claims.map(({event,role,stage,sources})=>({event,role,stage,sources}))}))};
}
