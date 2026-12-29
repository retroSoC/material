import type { Language } from '../../../schemas/archive';
import type { RunRecord } from '../../../tools/tapeouts';
import { windowState } from './browse';

export const runLabels = {
  submitted: { zh: '已提交', 'zh-tw':'已提交', en: 'Submitted', ja: '提出済み' },
  cancelled: { zh: '已取消', 'zh-tw':'已取消', en: 'Cancelled', ja: '中止' },
  host: { zh: '母批次', 'zh-tw':'母批次', en: 'Host', ja: '親シャトル' },
  open: { zh: '开放投稿', 'zh-tw':'開放投稿', en: 'Open', ja: '受付中' },
  deadline: { zh: '今日截止', 'zh-tw':'今日截止', en: 'Due today', ja: '本日締切' },
  upcoming: { zh: '即将开放', 'zh-tw':'即將開放', en: 'Upcoming', ja: 'まもなく受付開始' },
  closed: { zh: '已截止', 'zh-tw':'已截止', en: 'Closed', ja: '受付終了' },
  schedule: { zh: '征集日程', 'zh-tw':'徵稿時程', en: 'Submission window', ja: '募集日程' },
};
export type RunState = keyof typeof runLabels;

export function displayState(status: RunRecord['run']['status'], opens: string, deadline: string, today: string): RunState {
  if (status !== 'open') return status;
  return today ? windowState(opens, deadline, today) : 'schedule';
}

// Group by published shuttle codes, without inferring a foundry or process.
export function series({run, host}: RunRecord) {
  if (run.id === 'ecos-55-first') return 'ECOS';
  const code = (host ?? run).name.match(/^(CI-|IHP-|WS-|w\.s |Google MPW)/)?.[1];
  switch (code) {
    case 'CI-': return 'CI';
    case 'IHP-': return 'IHP';
    case 'w.s ':
    case 'WS-': return 'WS';
    case 'Google MPW': return 'Google MPW';
    default: return '';
  }
}

export function stageNames(lang: Language) {
  return {
    planned:({ zh: '计划', 'zh-tw': '計畫', en: 'Plan', ja: '計画' })[lang], submitted:({ zh: '提交', 'zh-tw': '提交', en: 'Submission', ja: '提出' })[lang], fabricated:({ zh: '制造', 'zh-tw': '製造', en: 'Fabrication', ja: '製造' })[lang],
    returned:({ zh: '回片', 'zh-tw': '收到晶片', en: 'Chips received', ja: 'チップ受領' })[lang], tested:({ zh: '实测', 'zh-tw': '實測', en: 'Testing', ja: '実機試験' })[lang], shipped:({ zh: '发货', 'zh-tw': '出貨', en: 'Shipping', ja: '出荷' })[lang], cancelled:({ zh: '取消', 'zh-tw': '取消', en: 'Cancellation', ja: '中止' })[lang],
  };
}

export function processLabel({run}: Pick<RunRecord,'run'>, lang: Language) {
  if (run.process) return run.process;
  if (run.status === 'host') return ({ zh: '不适用', 'zh-tw': '不適用', en: 'N/A', ja: '対象外' })[lang];
  return ({ zh: '未注明', 'zh-tw': '未註明', en: 'Unknown', ja: '記載なし' })[lang];
}
