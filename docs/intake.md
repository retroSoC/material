# 新闻采集试点 · Local news intake

本文记录四源试点。当前已扩至十个登记入口，后续流程见[四语采编与内容 PR](intake-editorial.md)和[运营与恢复手册](intake-operations.md)。

本地命令从[四个发布方](../editorial/feeds.yaml)发现线索，以已签核历史和原始素材索引作为比对基准。采集、候选报告和校样均与站点构建隔离。运行这些命令不会修改 data/、content/、editorial/history/ 或发布网站。

Use the pinned toolchain at the repository root. Collection is manual. There is no background job, model invocation, repository write permission or automatic publication in the collector.

## 本地操作

```sh
pnpm intake sources check
pnpm intake collect --since 2026-09-01 --until 2026-12-25 --dry-run
pnpm intake collect --since 2026-09-01 --until 2026-12-25
pnpm intake queue --status pending
pnpm --silent intake queue --json
pnpm intake report
pnpm intake replay --fixture pilot --twice
pnpm intake replay --fixture local --twice
```

- 日期为 UTC 日，包含两端。默认截至今天，从最早成功进度前六天开始，首次运行回看七天。指定 `--source tiny-news` 单独补采。需要补更早的缺口时明确给出日期。短订阅和有限索引无法证明历史覆盖完整。
- `--dry-run` 只读现有状态，不创建目录或保存候选。普通采集将元数据、内容指纹、修订、进度、待核项及最近 100 次运行摘要保存在 `.intake/state.json`。该目录受 Git 忽略，需单独备份。不要提交原文、草稿、凭据和私有运行记录。
- 一次只允许一名写入者。每个来源单独提交临时文件并原子替换。若进程崩溃，先核对 `.intake/writer.lock` 中的 PID 和运行状态，确认没有活动写入才清理过期锁。保留旧状态并重跑原时间窗口。
- 空响应、格式异常、超时或限流不推进该源进度。某源连续失败三次后暂停。检查入口与上游限制后用 `pnpm intake collect --source lowrisc-news --resume` 尝试恢复。禁用的来源不会被强行启用。部分失败返回非零退出码，其他成功来源照常保存。
- 只允许登记的固定入口、计算出的页码和站内文章链接。禁用重定向、外部 XML 声明和脚本执行。每个请求超时 15 秒，响应体上限 3 MiB。按顺序读取，部分短暂网关错误仅重试一次。限流时停止该源并记录提示。

## 识别与合并

| 来源 | 条目标识与限制 |
| --- | --- |
| Yosys | 仓库入口和 release ID。每页 100 条，最多十页，排除草稿，预发布单独标记。以发布日期或更新日期命中窗口。 |
| 香山 | 新增与修改 RSS 按标题回查博客索引，最多五页。缺链接或无法确定唯一原文时保留待核。期号、日期、语言路径一致才建议双语分组。 |
| Tiny Tapeout | 从新闻目录选出窗口内文章，最多 80 条。核对正文和目录日期。旧文更改需要回看其原始发布日期。 |
| lowRISC | 标准 RSS 或 Atom。优先使用 GUID、Atom ID，缺失时使用规范化链接。同一窗口按 ETag 检查变化。 |

一个候选保留多个内容版本。原标题、链接、原文发布日期、预发布状态或规范化内容发生改变时保留修订。纯更新时间变化不重复记稿。平台归属是线索，版本和项目归属由编辑核查。

报告中的 known-source 表示与公开出处匹配，historical-source 仅命中历史素材，possible-event 是待核的有关事件，unmatched 是暂未匹配，revision 表示原始材料有新版本。网址相同不能证明正文未改，关联相同批次也不能将计划、提交和回片合并。

## 四语校样

```sh
pnpm intake template --batch pilot-002
pnpm intake propose --batch pilot-002 --dry-run
pnpm intake propose --batch pilot-002
```

先生成 `.intake/pilot-002.yaml`，在两次命令之间对照队列与原文，删去暂不处理的组，完成每组 title、summary 和 review 的 zh/zh-tw/en/ja 文字。模板最多十组，不覆盖已有文件。可从队列 JSON 选择其他 group 和 version。四种语言、证据、日期、单位、术语和不确定性需一起核验。新稿默认待审，来源或基准变动后需重新比较。校样写入 `.intake/pilot-002.proof.md`，去重报告位于 `.intake/report.md`。

## 试点验收 · v63

2026-09-01 至 2026-12-25 首轮采得 42 条元数据，第二次新增和修订均为零。19 条香山记录中有 9 对双语报道。33 个分组含 6 个已收录出处、3 个可能相关的事件和 24 个尚未匹配的组。7 份双语校样中 2 份有日期疑点。该轮没有调用新付费模型。没有逐日人工真值清单，不能从这些数字推算发现率。

Offline replay uses a separate 32-item sample derived from reviewed sources and a bilingual example. Local replay uses the latest saved observation of each candidate in a fresh in-memory store. Neither writes to the live queue. The two sample sizes must not be added together.
