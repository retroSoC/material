import type { Language } from '../../../schemas/archive';
import type { RunRecord } from '../../../tools/tapeouts';
import { windowState } from './browse';

export const runLabels = {
  submitted: { zh: '已提交', 'zh-tw':'已提交', en: 'Submitted' },
  cancelled: { zh: '已取消', 'zh-tw':'已取消', en: 'Cancelled' },
  host: { zh: '母批次', 'zh-tw':'母批次', en: 'Host' },
  open: { zh: '开放投稿', 'zh-tw':'開放投稿', en: 'Open' },
  deadline: { zh: '今日截止', 'zh-tw':'今日截止', en: 'Due today' },
  upcoming: { zh: '即将开放', 'zh-tw':'即將開放', en: 'Upcoming' },
  closed: { zh: '已截止', 'zh-tw':'已截止', en: 'Closed' },
  schedule: { zh: '征集日程', 'zh-tw':'徵稿時程', en: 'Submission window' },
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
  const zh = lang !== 'en';
  return {
    planned:lang === 'zh-tw' ? '計畫' : lang === 'zh' ? '计划' : 'Plan', submitted:zh?'提交':'Submission', fabricated:lang === 'zh-tw' ? '製造' : lang === 'zh' ? '制造' : 'Fabrication',
    returned:lang === 'zh-tw' ? '收到晶片' : lang === 'zh' ? '回片' : 'Chips received', tested:lang === 'zh-tw' ? '實測' : lang === 'zh' ? '实测' : 'Testing', shipped:lang === 'zh-tw' ? '出貨' : lang === 'zh' ? '发货' : 'Shipping', cancelled:zh?'取消':'Cancellation',
  };
}

export function processLabel({run}: Pick<RunRecord,'run'>, lang: Language) {
  if (run.process) return run.process;
  if (run.status === 'host') return lang === 'zh-tw' ? '不適用' : lang === 'zh' ? '不适用' : 'N/A';
  return lang === 'zh-tw' ? '未註明' : lang === 'zh' ? '未注明' : 'Unknown';
}
