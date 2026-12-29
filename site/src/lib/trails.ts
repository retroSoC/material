import type { Language, Milestone } from '../../../schemas/archive';

const guides = [
  {id:'origins', zh:'从 OpenCores 到第一次 Tiny Tapeout', 'zh-tw':'從 OpenCores 到第一次 Tiny Tapeout', en:'From OpenCores to the first Tiny Tapeout', ja: 'OpenCores から初の Tiny Tapeout まで',
    ids:['opencores-start','leon-model','riscv-start','sky130-launch','open-mpw-start','tt01-opens','tt01-closes']},
  {id:'community', zh:'从指令集到开源芯片社区', 'zh-tw':'從指令集到開源晶片社群', en:'From an ISA to a community', ja: '命令セットからオープンソースチップのコミュニティへ',
    ids:['or1k-manual-public','opensparc-t1-rtl','or1k-linux-31','orconf-2012','pulp-start','fossi-kickoff','pulpino-eth-report']},
  {id:'china', zh:'从一生一芯到 55 nm 实测', 'zh-tw':'從一生一芯到 55 nm 實測', en:'From YSYX to 55 nm board tests', ja: '一生一芯から 55 nm チップの実測まで',
    ids:['ysyx-start','ysyx-guoke','ysyx-linux','ysyx-third-cohort','ieda-chip-001-tapeout','ieda-chip-002-tapeout','ics55-release','ecos-first-gds','ecos-first-results']},
];

export function trails(events:Milestone[],lang:Language) {
  const byId = new Map(events.map(e=>[e.id,e]));
  return guides.filter(p=>p.ids.every(id=>byId.has(id))).map(p=>({
    id:p.id, title:p[lang], stops:p.ids.map(id=>byId.get(id)!),
  }));
}
