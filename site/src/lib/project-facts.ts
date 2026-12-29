import type { Project, Language } from '../../../schemas/archive';
import {accessNames,layerNames} from './i18n';

type Review=NonNullable<Project['projectReview']>;
export const purposeNames={
  design:{zh:'芯片与电路设计','zh-tw':'晶片與電路設計',en:'Chip & circuit design', ja: 'チップ・回路設計'},
  tool:{zh:'软件工具','zh-tw':'軟體工具',en:'Software tool', ja: 'ソフトウェアツール'},
  platform:{zh:'服务平台','zh-tw':'服務平台',en:'Service platform', ja: 'サービス基盤'},
  course:{zh:'教学课程','zh-tw':'教學課程',en:'Course', ja: '教育課程'},
  conference:{zh:'会议','zh-tw':'研討會',en:'Conference', ja: '会議'},
  model:{zh:'研究模型','zh-tw':'研究模型',en:'Research model', ja: '研究モデル'},
  batch:{zh:'流片批次','zh-tw':'投片批次',en:'Shuttle run', ja: 'シャトル'},
  program:{zh:'项目与社群计划','zh-tw':'專案與社群計畫',en:'Community program', ja: 'プロジェクト・コミュニティ活動'},
  study:{zh:'研究实验','zh-tw':'研究實驗',en:'Research study', ja: '研究・実験'},
  resource:{zh:'资料与评测集','zh-tw':'資料與評測集',en:'Resources', ja: '資料・評価用データ'},
  'predictive-pdk':{zh:'预测性工艺套件','zh-tw':'預測性製程套件',en:'Predictive PDK', ja: '予測モデルに基づく PDK'},
} satisfies Record<Review['purpose'],Record<Language,string>>;
export const accessOptions={
  ...accessNames,
  unknown:{zh:'资料未说明','zh-tw':'資料未說明',en:'Not documented', ja: '資料に記載なし'},
  na:{zh:'不适用','zh-tw':'不適用',en:'Not applicable', ja: '対象外'},
};

export const projectFilters=['layer','access','purpose'] as const;
export function projectFacts(entity:Project){
  const review=entity.projectReview;
  const levels:Record<string,string>={};
  for(const claim of entity.disclosure?.layers??[])levels[claim.layer]=claim.access;
  for(const key of review?.notApplicable??[])levels[key]='na';
  return {purpose:review?.purpose,levels};
}

export type ProjectFacts=ReturnType<typeof projectFacts>;
export function matchesProject(profile:ProjectFacts|undefined, params:URLSearchParams) {
  const layer=params.get('layer'), access=params.get('access'), purpose=params.get('purpose');
  if(!layer&&!access&&!purpose)return true;
  if(!profile || (purpose && purpose!==profile.purpose))return false;
  const levels=profile.levels;
  if(layer==='unknown'){
    if(Object.values(levels).some(v=>v!=='na'))return false;
    return !access || Object.keys(layerNames).some(key=>(levels[key]??'unknown')===access);
  }
  if(!layer&&!access)return true;
  // Join both predicates on the same layer. An absent layer is never closed.
  return Object.keys(layerNames).some(key=>{
    if(layer && key!==layer)return false;
    const status=levels[key]??'unknown';
    return access?status===access:status!=='unknown' && status!=='na';
  });
}

export function retainProjectFilters(input:URLSearchParams, output:URLSearchParams){
  for(const key of projectFilters){
    const values=input.getAll(key);
    if(!values.length)continue;
    const options=key==='purpose'?purposeNames:key==='layer'?layerNames:accessOptions;
    const valid=Object.hasOwn(options,values[0]) || (key==='layer' && values[0]==='unknown');
    output.set(key,values.length===1 && valid?values[0]:'invalid');
  }
}
