import type {Language,DesignLink} from '../../../schemas/archive';

export function designLabels(lang:Language) {
  const t = (zh:string, tw:string, en:string, ja:string) => ({ zh, 'zh-tw':tw, en, ja })[lang];
  const roles:Record<DesignLink['role'],string>={
    intent:t('投稿意向','投稿意向','Submission intent', '応募の意向'),
    design:t('设计','設計','Design', '設計'),
    component:t('电路模块','電路模組','Circuit block', '回路ブロック'),
    demonstration:t('演示所用部件','示範所用元件','Demo component', '実演に使用した部品'),
  };
  const stages:Record<DesignLink['stage'],string>={
    planned:t('计划','計畫','Planned', '計画'),
    listed:t('目录收录','目錄收錄','Listed', '一覧に掲載'),
    submitted:t('已提交','已送件','Submitted', '提出済み'),
    fabricated:t('已制造','已製造','Fabricated', '製造済み'),
    returned:t('收到样片','收到樣片','Sample received', '試作チップを受領'),
    tested:t('有实测记录','有實測紀錄','Test reported', '実チップでの試験記録あり'),
  };
  return {roles,stages,
    follow:t('关注设计','追蹤設計','Follow design','設計をフォロー'),
    correct:t('建议更正','建議更正','Suggest a correction','訂正を提案'),
    compare:t('比较设计实例','比較設計實例','Compare designs','設計を比較'),
  };
}
