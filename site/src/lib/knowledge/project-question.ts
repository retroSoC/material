import {layers,type Language} from '../../../../schemas/archive';
import {foldChinese} from '../chinese-query';
import {layerNames,stageNames,localizedAliases} from '../i18n';
import {accessOptions,purposeNames} from '../project-facts';
import type {ProjectFilter,ProjectRow} from '../project-index';
import {roleKeys} from '../functions';
import type {Library} from './library';
import type {KnowledgeResult} from './answer';

const layerKey='(isa|rtl|pdk|gds|tools|verification)';
const statusKey='(open|partial|restricted|closed|na|unknown)';
const norm=(s:string)=>foldChinese(s).normalize('NFKC').toLowerCase().trim()
   .replace('篩选','筛选').replaceAll('顆','颗').replace(/[?。！!]+$/,'').replace(/\s+/g,' ').trim();

export function projectQuestion(db:Library,raw:string,lang:Language):KnowledgeResult|undefined {
  if(db.revision<102)return;
  const q=norm(raw);
  const tr=(zh:string,tw:string,en:string,ja:string)=>lang==='ja'?ja:lang==='zh'?zh:lang==='zh-tw'?tw:en;
  const unknown=(note=tr('证据不足，请核对项目 ID、版本和技术层。','證據不足，請核對專案 ID、版本與技術層。','Insufficient evidence. Check the project ID, revision and layer.','資料からは確認できませんでした。プロジェクトID、バージョン、技術レイヤーをご確認ください。')):KnowledgeResult=>
    ({status:'insufficient',claims:[],candidates:[],note});
  const resolve=(label:string)=>{
    const exact=db.data.entities.find(e=>e.kind==='project' && e.projectReview && e.id===norm(label));
    if(exact)return exact.id;
    const matches=db.data.entities.filter(e=>e.kind==='project' && e.projectReview &&
      [e.id,...Object.values(e.name),...localizedAliases(e.aliases,true)].some(n=>norm(n)===norm(label)));
    return matches.length===1?matches[0].id:undefined;
  };
  const comparison=q.match(/^(?:compare projects|compare project evidence|比较项目|对比项目)\s+(.+)$/);
  const allLayers=q.match(/^(.+?)\s*(?:是否|是)?(?:整颗|整片|整个|全)?芯片(?:都|完全|全部)?(?:开源|开放(?:源码)?)(?:吗)?$/)
    ??q.match(/^is (?:the )?(?:entire |whole )?(.+?) (?:chip )?(?:fully |entirely )?open(?: source|-source)?$/);
  const one=q.match(new RegExp('^(.+?)\\s*(?:的)?\\s*'+layerKey+'\\s*(?:层)?(?:是否开放|是否开源|开放吗|开放程度|开放状态)$'))
    ??q.match(new RegExp('^is (.+?)(?:’s|\\x27s)? '+layerKey+' (?:layer )?open(?: source|-source)?$'))
    ??q.match(new RegExp('^(.+?) '+layerKey+' (?:access|status)$'));
  const whole=one?undefined:allLayers;
  const stage=q.match(/^(.+?)\s*(?:的)?\s*(?:硅片进展|芯片进度|实测阶段)$/)??q.match(/^silicon stage (?:for|of) (.+)$/);
  const natural=q.match(new RegExp('^which projects (?:have|offer) (?:only (?=partially open ))?(partially open|open|restricted|closed|undocumented) '+layerKey+'(?: layers?)?$'));
  const zh=q.replaceAll(' ','');
  const cn=zh.match(new RegExp('^哪些项目(?:的|有)?'+layerKey+'(?:层)?(?:是|为|仅(?=部分))?(部分开放|部分开源|开放|开源|受限|未开放|未记录|不适用)$'))
    ??zh.match(new RegExp('^哪些项目(?:只有|仅有|有)?部分'+layerKey+'(?:开放|开源)$'));
  const command=q.match(/^(?:projects|项目筛选|项目证据) (.+)$/);
  const run=q.match(/^(tt[a-z0-9]+)\s*(?:是否|是)?(?:已)?(?:全部|全数|整批)(?:都)?(?:交付|回片|发货)(?:了|吗)?$/)
    ??q.match(/^(?:was|has) (?:all of )?(tt[a-z0-9]+) (?:been )?(?:fully |entirely )?(?:delivered|shipped)$/);
  if(run){
    const item=db.runs.get(run[1]);
    const sample=item?.progress?.find(p=>p.stage==='returned' && p.sample);
    if(!sample)return unknown();
    return {status:'qualified',note:tr('现有样品记录不能证明整批交付。','現有樣品紀錄無法證實整批交付。','Sample receipt does not establish delivery of the whole run.','個別の試作チップの受領記録だけでは、全参加者への納品を確認できません。'),
      candidates:[item!.id],claims:[{id:item!.id,revision:db.revision,text:sample.note[lang],evidence:db.evidence(sample.source,lang)}]};
  }
  if(!cn&&!natural && (/^which projects /.test(q)||zh.startsWith('哪些项目')) &&
      /(?:rtl|isa|tools|pdk|gds|verification)/.test(q) && /(?:only|只有|仅有|仅开放)/.test(q))return unknown();
  const f:ProjectFilter={};
  if(comparison){
    const names=comparison[1].split(/\s*(?:[,、]|\band\b|和|与)\s*/);
    const ids=names.map(resolve);
    if(ids.length<2||ids.length>3||ids.some(id=>!id)||new Set(ids).size!==ids.length)return unknown();
    f.ids=ids as string[];
  }else if(one||whole||stage){
    const id=resolve((one??whole??stage)![1]);
    if(!id)return unknown();
    f.ids=[id];
  }else if(cn||natural){
    f.layer=cn?.[1]??natural![2];
    const names:Record<string,string>={'部分开放':'partial','部分开源':'partial','开放':'open','开源':'open','受限':'restricted','未开放':'closed','未记录':'unknown','不适用':'na','partially open':'partial','undocumented':'unknown'};
    const word=cn?(cn[2]??'部分开放'):natural![1];
    f.access=names[word]??word;
  }else if(command){
    // Keep compound predicates explicit. Do not silently ignore a typo or a duplicate.
    for(const part of command[1].split(' ')){
      const match=part.match(/^(layer|access|purpose|role)=([a-z,-]+)$/);
      if(!match||Object.hasOwn(f,match[1]))return unknown();
      const [,key,val]=match;
      if(key==='layer' && layers.some(k=>k===val))f.layer=val;
      else if(key==='access' && new RegExp('^'+statusKey+'$').test(val))f.access=val;
      else if(key==='purpose' && Object.hasOwn(purposeNames,val))f.purpose=val;
      else if(key==='role' && val==='unclassified')f.role=val;
      else if(key==='role' && val.split(',').every(id=>roleKeys.some(k=>k===id)) &&
        new Set(val.split(',')).size===val.split(',').length)f.role=val;
      else return unknown();
    }
    if(!!f.layer!==!!f.access)return unknown();
  }else return;
  const rows=db.projectEvidence(f);
  if(!rows.length)return unknown();
  const params=new URLSearchParams();
  if(comparison)params.set('compareProjects',f.ids!.join(','));
  if(!f.ids)for(const [key,val] of Object.entries(f))params.set(key,String(val));
  const access=(s:string)=>accessOptions[s as keyof typeof accessOptions][lang];
  function describe(row:ProjectRow){
    // Scope can qualify layers, licenses and stages together. Include every cited source.
    const refs=new Set<string>();
    const evidence=row.layers.filter(cell=>comparison||whole||cell.layer===(one?.[2]??f.layer));
    const facts=evidence.map(cell=>{
      if(cell.source)refs.add(cell.source);
      return layerNames[cell.layer][lang]+' · '+access(cell.access);
    });
    if(row.silicon && (stage||comparison)){
      refs.add(row.silicon.source);
      facts.push(stageNames[row.silicon.stage][lang]);
    }
    for(const claim of row.functions)if(f.role?.split(',').includes(claim.role))refs.add(claim.source);
    for(const ref of row.sourceIds)refs.add(ref);
    const repository=row.repository && tr('代码版本 ','程式碼版本 ','Code revision ','コードのリビジョン ')+row.repository.revision.slice(0,10);
    const version=row.version && row.repository && row.silicon
      ?tr('硅进度范围 ','晶片進度範圍 ','Silicon scope ','試作・検証の対象 ')+row.version:row.version;
    return {id:row.id,revision:db.revision,
      text:[repository,version,row.purpose&&purposeNames[row.purpose][lang],...facts,row.scope?.[lang]].filter(Boolean).join(' · '),
      evidence:[...refs].flatMap(id=>db.evidence(id,lang))};
  }
  const missing=one && rows[0].layers.find(l=>l.layer===one[2])?.access==='unknown' || stage&&!rows[0].silicon;
  const summary=whole?tr('分层证据无法确认整颗芯片开源。','分層證據無法確認整顆晶片開放原始碼。','The layer evidence does not establish whole-chip openness.','個別のレイヤーに関する資料だけではチップ全体が公開されているとは判断できません。'):
    missing?tr('该项缺少证据。','此項缺少證據。','The requested fact is undocumented.','この項目の根拠となる資料がありません。'):
    tr('仅适用于所列版本与范围。','僅適用於所列版本與範圍。','Findings apply only to the stated versions and scope.','この回答は、資料に記載されたバージョンと範囲に限ります。');
  const note=rows.length<=5?summary:tr('共 '+rows.length+' 项，列出前 5 项。','共 '+rows.length+' 項，列出前 5 項。','Showing 5 of '+rows.length+'. ','全'+rows.length+'件のうち最初の5件を表示します。')+summary;
  return {status:missing?'insufficient':whole?'qualified':'answered',claims:rows.slice(0,5).map(describe),
    candidates:rows.slice(0,3).map(r=>r.id),total:rows.length,note,
    projectQuery:params.toString(),projectIds:rows.map(r=>r.id)};
}
