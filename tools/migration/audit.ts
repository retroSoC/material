import type { Archive } from '../../schemas/archive';
import type { Library, RecordRow } from './parse';
import { postDay } from './dates';
import { type Catalog, nearMatches, rowText } from './consolidate';

type Issue = {
  code: string;
  status: 'hold' | 'gap' | 'explained';
  field: string;
  lines: number[];
  finding: string;
  action: string;
};

const similar: Record<string, string> = {
  '29/383': '2019 年捐赠与 2020 年再次捐赠。',
  '285/383': '前次与再次捐赠，不能复用前次金额。',
  '44/761': '获奖与竞赛征集是两件事。',
  '44/861': '首届获奖与第二届评委任命。',
  '347/437': '两年不同的 Dial-Up 主题。',
  '503/637': '同一教学系列的不同学期。',
  '684/689': '分享标题有差异，未取得同一目标链接。',
  '689/836': '分享标题有差异，未取得同一目标链接。',
  '888/891': '同一作者的验证结果与后续回顾。',
  '908/914': '批次开放与后续混合信号能力公告。',
  '914/1004': '不同作者的消息，未确认同一原始公告。',
};

// Interpret related claims in their own scopes. No automatic replacement
// of quoted numbers, historical statuses or publication dates.
const reviewed: Issue[] = [
  {
    code: 'echiphub-start',
    status: 'hold',
    field: 'launchDate',
    lines: [87, 1541, 2115],
    finding: '里程碑写 2026-10-15，详细记录称 FAQ 未标出日期，附录明确排除了仅见于搜索摘要的启动日。',
    action: '保留原说法，暂不采用精确启动日。需查有日期的首发公告。',
  },
  {
    code: 'ecos-cores',
    status: 'hold',
    field: 'coreCount',
    lines: [75, 119, 1421, 1448],
    finding:
      'ECOS 的 GDSII 提交回顾称 26 核，回片报道给出 C1、C2、C3 各 4、13、13 核。合计 30 个集成位置，无法据此确定独立设计数。',
    action: '保留两种口径，暂停该项汇总。需核对批次、复用和计数对象。',
  },
  {
    code: 'workshop-scope',
    status: 'explained',
    field: 'participants',
    lines: [115, 134, 1057, 1072],
    finding: '同一轮美国工作坊既有 250+ 也有约 250 的表述。',
    action: '按一项观察保存两个限定词，不能加成 500 人。',
  },
  {
    code: 'librelane-date',
    status: 'explained',
    field: 'publication',
    lines: [65, 1280, 1283, 2099],
    finding: 'FOSSi 正文署期为 2025-07-17，地址含 08-17，LinkedIn 发布于 08-18，账号索引写八月。',
    action: '保留官网署期及后续社交报道日期。网址日期不能覆盖正文。',
  },
  {
    code: 'tt10-state',
    status: 'explained',
    field: 'runStatus',
    lines: [57, 59, 156, 1122, 1200, 1346],
    finding: '开发者的投稿意向、截止提醒、暂停及最终取消是不同状态。',
    action: '仅在批次表保留最终取消，计划不计作已提交或已流片。',
  },
  {
    code: 'shenzhen-date',
    status: 'explained',
    field: 'eventDate',
    lines: [89, 120, 1460],
    finding: '活动在 11 月 11 日，回顾发布于 12 月 9 日。60+ 指报名人数。',
    action: '分列发生和报道时间，不推算到场人数。',
  },
  {
    code: 'gaber-location',
    status: 'explained',
    field: 'attribution',
    lines: [2041, 2097, 2099],
    finding: '同一人出现在欧洲和非洲索引中，分别涉及基金会和埃及高校。',
    action: '合并人物索引，保留机构及其各自归类。',
  },
  {
    code: 'kolos-country',
    status: 'gap',
    field: 'country',
    lines: [1019, 2032, 2123],
    finding: '项目页面未证实作者国籍。',
    action: '保留分区，人物国籍留空。',
  },
  {
    code: 'bolivia-year',
    status: 'hold',
    field: 'eventYear',
    lines: [1908, 2123],
    finding: '正文没有年份，2026 来自地点文字。',
    action: '保留推定区间，年份待活动方核实。',
  },
  {
    code: 'identity-chipfoundry',
    status: 'gap',
    field: 'account',
    lines: [8, 2057],
    finding: '无法确认两个候选 X 账号为官方身份。',
    action: '组织条目可归并，两账号均不设为官方。',
  },
  {
    code: 'identity-shalan',
    status: 'explained',
    field: 'account',
    lines: [8, 396, 2096],
    finding: '同名近似账号与 Mohamed Shalan 资料不符。',
    action: '不把 @mshalan 关联给该人物。',
  },
  {
    code: 'regional-roles',
    status: 'explained',
    field: 'geography',
    lines: [207, 215, 901, 1591, 2123, 2125, 2127],
    finding: '素材分区可能由现任机构、团队来源或作者位置决定。',
    action: '保留原始分区和说明，不自动写入活动地点或制造地。',
  },
];

export function audit(library: Library, catalog: Catalog, preview: Archive) {
  const issues: Issue[] = [...reviewed];
  const byId = new Map(catalog.sources.map((s) => [s.id, s]));
  const byLine = new Map(catalog.records.map((row) => [row.start, row]));
  const seen = new Map<string, number>();
  const runs = new Map<string, Extract<RecordRow, { kind: 'tapeout' }>>();
  let checkedPosts = 0;
  for (const row of catalog.records) {
    const lines = [row.start];
    if (row.kind === 'tapeout') {
      const prior = runs.get(row.name);
      if (prior) throw new Error('duplicate shuttle: ' + row.name);
      runs.set(row.name, row);
      if (row.status === 'undated')
        issues.push({
          code: 'missing-deadline',
          status: 'gap',
          field: 'deadline',
          lines,
          finding: row.name + ' 缺截止日期及母批次。',
          action: '不按其他班车的日期补齐。',
        });
      if (row.starred)
        issues.push({
          code: 'marked-designs',
          status: 'gap',
          field: 'designs',
          lines: [...lines, 181],
          finding: row.name + ' 的设计数附有星号。',
          action: '保留标注，使用前核对原表注释。',
        });
      if (
        (row.status === 'cancelled' && (row.designs !== null || row.deadline)) ||
        (row.status === 'open' && (!row.deadline || row.deadline < row.asOf))
      ) {
        issues.push({
          code: 'run-inconsistent',
          status: 'hold',
          field: 'runStatus',
          lines,
          finding: row.name + ' 状态与日期或数量不一致。',
          action: '对照相应版本的批次表。',
        });
      }
    }
    if (row.kind !== 'detail') continue;
    const years = row.date.parts.map((d) => Number(d.from.slice(0, 4)));
    if (!years.length)
      issues.push({
        code: 'undated',
        status: 'gap',
        field: 'date',
        lines,
        finding: row.date.raw,
        action: '不使用分区年份或虚构月日。',
      });
    const periodYear = Number(row.period.slice(0, 4));
    if (
      years.length &&
      !(row.period.includes('以前') ? years.some((y) => y < periodYear) : years.includes(periodYear))
    ) {
      issues.push({
        code: 'section-year',
        status: 'hold',
        field: 'period',
        lines,
        finding: row.period + ' / ' + row.date.raw,
        action: '核对事件与报道所属年份。',
      });
    }
    if (row.date.parts.some((d) => d.from > library.collection)) {
      issues.push({
        code: 'after-collection',
        status: 'hold',
        field: 'collectedAt',
        lines: [5, ...lines],
        finding: `记录 ${row.date.raw} 晚于素材库标注的采集日 ${library.collection}。`,
        action: '先核对采集批次和新加坡时区，不回填采集日。',
      });
    }
    for (const id of row.sources) {
      const source = byId.get(id)!;
      const derived = postDay(source.key);
      const dates = row.date.parts.filter((d) => d.precision === 'day');
      if (derived && dates.length) {
        checkedPosts++;
        if (!dates.some((d) => d.from === derived))
          issues.push({
            code: 'post-day',
            status: 'hold',
            field: 'sourceDate',
            lines: [6, row.start, ...(source.channel === 'linkedin' ? [2121] : [])],
            finding: `${source.channel === 'x' ? 'X' : 'LinkedIn'} 原字段为 ${row.date.raw}，按链接 ID 换算的 UTC+8 候选日为 ${derived}。`,
            action: '复核时区及发布日期语义。ID 提示不能替代原始证据。',
          });
      }
      const personal = row.author.match(/^@([a-z0-9_]+)/i)?.[1];
      if (
        source.channel === 'x' &&
        row.sources.length === 1 &&
        personal &&
        !source.urls.some((u) => new URL(u).pathname.split('/')[1].toLowerCase() === personal.toLowerCase())
      ) {
        issues.push({
          code: 'post-author',
          status: 'hold',
          field: 'author',
          lines,
          finding: row.author + ' 与原帖路径中的账号不同。',
          action: '核对改名、转发或归属。',
        });
      }
    }
  }

  for (const row of library.records) {
    if (seen.has(row.hash))
      issues.push({
        code: 'identical',
        status: 'explained',
        field: 'record',
        lines: [seen.get(row.hash)!, row.start],
        finding: '原文完全相同。',
        action: '保留两个出处。',
      });
    seen.set(row.hash, row.start);
  }

  // Compare like-for-like design counts, never slots, units or workshop attendees.
  const checks: [string, number[], RegExp][] = [
    ['TT01', [39, 113, 556], /(\d+) 个项目/],
    ['TT02', [40], /(\d+) 个项目/],
    ['TT09', [57, 115, 1057], /(\d+) 个设计/],
    ['TTIHP25a', [60], /(\d+) 个项目/],
    ['TTIHP26b', [1709], /(\d+) 个项目/],
  ];
  let comparisons = 0;
  for (const [name, rows, pattern] of checks) {
    const run = runs.get(name)!;
    for (const line of rows) {
      const count = rowText(byLine.get(line)!).match(pattern)?.[1];
      if (!count) throw new Error('missing comparison value at ' + line);
      comparisons++;
      if (Number(count) !== run.designs)
        issues.push({
          code: 'designs',
          status: 'hold',
          field: 'designs',
          lines: [line, run.start],
          finding: `${name} 的设计数为 ${count} 与 ${run.designs}。`,
          action: '暂停合计并核对原始批次表。',
        });
    }
  }
  for (const sample of preview.events) {
    const match = catalog.entries.find((entry) => entry.id === sample.id);
    if (match?.date && match.date !== sample.on) throw new Error('preview event date mismatch: ' + sample.id);
  }
  for (const metric of preview.metrics) {
    const run = runs.get(metric.shuttle.toUpperCase());
    if (run && run.designs !== metric.value) throw new Error('preview measurement mismatch: ' + metric.id);
  }
  const candidates = nearMatches(catalog.records).map((pair) => ({
    ...pair,
    decision: similar[pair.lines.join('/')] ?? null,
  }));
  return { issues, candidates, comparisons, checkedPosts };
}
