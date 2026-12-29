# 设计与批次证据清点 · 任务 96

[固定清单](../tests/design-v102.json)来自[第 102 版签核历史](../editorial/history/000102.json)及同版公开数据包。两条路径独立读取，核对内容摘要和逐项清单后冻结。后续补证只改变当前清单和差异，不更新这份基线。

## 复算

在仓库根目录运行。工具将 JSON 写入标准输出，不更改档案、签核或基线。历史模式读取整个签核历史目录，仅回放指定版及之前的记录，适用于本地公开包已经更新的情况。公开包模式使用 `api/v1` 目录，从可信的交付记录取得版号。跨版本或文件校验失败时停止，不回退到草稿。

```powershell
pnpm exec tsx tools/design-audit.ts --history 102
pnpm exec tsx tools/design-audit.ts --api .cache/editorial/public/api/v1 --revision 102
pnpm test:unit tests/design-audit.test.ts
```

第二条命令适用于仍保存第 102 版的目录。指定其他目录时也要提供对应版号。省略所有参数时检查默认的本地公开包，并要求它与本地签核历史的最新版号一致。可以在 PowerShell 中直接选取需要核对的行。

```powershell
$audit = pnpm exec tsx tools/design-audit.ts --history 102 | ConvertFrom-Json
$audit.current.counts
$audit.current.withoutSubjectRun
$audit.current.missingProcessSource
$audit.current.projects | Where-Object id -eq 'tinyqv'
$audit.current.cases | Where-Object subject -eq 'tinyqv'
$audit.current.pins | Where-Object projects -Contains 'tinyqv'
$audit.sources | Where-Object id -eq 'tinyqv-039-pin'
$audit.delta.candidates | Where-Object group -eq 'A'
```

## 第 102 版的分母

| 核对项 | 数量 | 取值方法 |
| --- | ---: | --- |
| 项目 | 114 | 只取 `entities.kind = project`，每个 ID 计一次 |
| 批次 | 56 | 22 个母批次与 34 个非母批次。非母批次中有 32 个有父级，`tt10` 和 `ecos-55-first` 无父级 |
| 既有技术案例与关系 | 13 个案例，24 条关系 | 先按事件和版本分组。同一目标、同一关系类型的多份引文只计一条边 |
| 原事件与批次 | 42 个事件 | 只读 `events[].shuttle`。项目须为该事件主体，参与者不继承批次 |
| 有硅片阶段记录的项目 | 26 | `disclosure.silicon` 有值，含意向。22 个无主体批次，4 个有主体批次 |
| 缺工艺专门出处 | 18 | 已列工艺但没有 `processSource` 的非母批次。另有已取消的 `tt10` 未列工艺 |
| 仓库收录记录 | 5 | 按来源 ID 清点 URL 路径以 `/commit_id.json` 结尾的资料 |
| 显式设计记录 | 0 | 旧案没有 `designLinks`。后续按设计 ID 去重，同时保留每次事件中的角色、阶段及证据 |

4 个原有主体批次关联项目为 `retrosoc`、`tiny-platform`、`tiny-tapeout`、`ysyx`。例如 retroSoC 仅有 TT10 投稿意向，TT10 已取消。TTSKY25b 的回片证据仅涵盖 SimProc 样品。批次状态、技术使用或仓库提交编号均不能单独证明某个设计已制造或通过实测。

18 个缺专门工艺出处的 ID 为 `tt01` 至 `tt09`、`ttgf0p2`、`ttgf0p3`、`ttihp0p2`、`ttihp25a`、`ttihp25b`、`ttihp26a`、`ttsky25a`、`ttsky25b`、`ttsky26a`。5 个原有收录记录涉及 TinyQV、Mini MOSBius、多伦多大学 ASIC 团队、IIT Delhi 和 VCO ADC。核对具体版本时应沿 `current.pins` 中的原文链接查明实际收录版本。

## 31 个候选项目

候选范围固定为 26 个有硅片阶段的项目，加上 5 个有其他线索的项目。分组只安排核对顺序，不能用来认定流片或交付。各组 ID 按原计划排列。

| 组 | 数量 | 项目 ID |
| --- | ---: | --- |
| A | 10 | `tinyqv`、`mini-mosbius`、`uoft-asic`、`iitd-neuro`、`vco-analog-agent`、`aion`、`tt-sdr`、`retrosoc`、`ysyx`、`ecos-factory-ip` |
| B | 10 | `tiny-platform`、`tiny-tapeout`、`jku-gallery-project`、`kianv`、`chipalooza`、`greyhound`、`sg13-pll`、`open-mpw`、`opensusi`、`wafer-space` |
| C | 11 | `basilisk`、`chip-chat`、`core-v-devkit`、`croc`、`dtu-teaching`、`ieda`、`shakti-iris`、`tropic01`、`utfsm-rv`、`xiangshan`、`opentitan` |

### 对照后续版本

- `current.projects` 和 `current.runs` 保留当前来源 ID。按 `sources[].id` 查链接、等级和日期。项目的 `subjectEvents` 只列带批次的主体事件，`current.shuttleEvents` 可查原主体、参与者及出处。技术关系与设计证据分别见 `current.cases` 和 `current.designs`。
- `delta.candidates` 对每个固定候选保留原批次 ID、当前是否存在及当前显式设计 ID。对象撤回后仍占原分母，当前证据中不会恢复其原文。查看具体旧出处请单独回放原版。
- `delta` 按 ID 列出新增、移除和字段变化。技术案例的变化按事件 ID 汇总。`addedProcessEvidence` 仅列原有缺口中现已取得专门出处的批次，移除一条记录不算补齐。
- 一个设计 ID 在多个事件中出现时，`designInstances` 计一次，`designStatements` 按事件中的记录分别计数。保留 `entry` 的前导零和原始日期精度。投稿指标仍按原批次统计，不能把设计关联数加到投稿数中。

### Reproduction

Use `--history 102` to replay the fixed edition. For another local publication, supply its `api/v1` directory and trusted revision together. The reader verifies the package against its manifest. The v102 history ID, content hash and archive checksum are pinned in the fixture. Compare direct event links, versioned technology cases and explicit design evidence separately. A shared run, code revision or sample test does not establish another design’s status.
