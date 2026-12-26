# 新闻持续运营手册 · News operations

[采集与回放](intake.md) · [工作单与内容 PR](intake-editorial.md) · [现有编辑审核](editorial.md) · [站点恢复](pages.md)

[任务 36–38 的四源范围、修订队列和本地提案](phase5-intake.md)

## 22　调度代码与演练

当前交付单次调度入口和本地演练。没有注册系统任务、云定时器、后台进程或新增模型调用。实际运行机、账户、源范围和付费预算由维护者指定。演练使用隔离的临时目录和合成时间，naturalRuns 恒为 0。

```sh
pnpm intake tick
pnpm intake drill
```

第一条仅显示当前决策、运行摘要与优先工作单，不联网。第二条模拟 14 天，含单源连续三次失败、暂停和恢复、漏跑、停止开关、同日重复调用以及写入后中断。审阅输出中的 missing、失败源、恢复后总量和重复修订数。

**部署时的操作约定。** 仅在另行批准的受控主机上，由外部排程器以仓库根目录为工作目录，每天北京时间 08:00 之后调用一次 `pnpm intake tick --scope pilot --scheduled --execute`。本命令不会自行安装或注册排程。只给采集身份公开站点的只读访问与专用 .intake/ 的读写权限。工程目录只读，不提供仓库推送凭据、审核权限或模型密钥。把人工编辑与 PR 提交放在独立会话。日报查看状态码和 JSON 结果，失败时由值班人员处理，不能把手工执行当作自然调度证明。

- 每次运行前核对分支、来源启用情况和持久卷。工作日历按 UTC+8。当天已记录的来源不重复启动。通常回看七个日历日，周一回看三十天，落后的成功游标还会扩大窗口。短订阅可能缺失早期条目。
- `.intake/operations.json` 保留运行日、耗时、异常源和数量。`.intake/state.json` 保存候选、版本和逐源进度。两者均需备份，工作单和人工判断另行留存。只在写入者退出、锁已释放后做同一时点的备份。
- 每日优先检查更正、截止与撤回信号。最多建议 20 组待核材料，单个内容 PR 仅处理一个符合条件的新版本，保持人工控制发送频率。记录超过 48 小时的积压。当前代码没有调用付费模型，modelCalls 为零。后续若引入服务，先确定配额、成本上限和数据范围。
- 临时停机时在专用状态目录建立空文件 `.intake/STOP`，并停用外部触发器。停止开关在每次调度开始时检查，不会杀掉正在写入的进程。普通手动 collect 仍可用于补采。先检查日志和文件版本，等待现有任务退出。恢复前使用 tick 预览并核对故障源。
- 修复单一来源后，运行 `pnpm intake collect --source lowrisc-news --resume --since 2026-12-01 --until 2026-12-25`，将源和日期替换为实际缺口。需要恢复时先在隔离目录还原状态副本，核对最近一条成功记录与当日摘要，再重新回放原窗口。writer.lock 只在确认原进程已退出后清理。不得用重置进度掩盖历史漏跑。已发布内容出现错误另走正式更正或撤回。

## 23　扩源与批次复核

登记表包含 Yosys、香山、Tiny Tapeout、lowRISC、FOSSi、RISC-V International、ECOS 中文新闻、arXiv cs.AR、LibreLane 和 SiliconCompiler。除四源试点外，新来源先单独 dry-run。登记数、可访问数、窗口内有更新数和核实可报道数分开记录。

```sh
pnpm intake sources check
pnpm intake collect --source ecos-cn --since 2026-01-01 --until 2026-12-25 --dry-run
pnpm intake watch --until 2026-12-25
pnpm intake leads --batch reader-001
```

- ECOS 保留中文索引标题和摘要指纹，编辑须回看全文。FOSSi 部分链接指向发布镜像，先确认对应的正式文章。RISC-V International 与 arXiv 会返回广泛主题，需核对开源芯片相关性。arXiv 的论文标识与版本分开保存。同一论文修订不增加论文数量。
- watch 对照签核快照，输出截止日、已登记阶段和需复核信号。过期的窗口不会变成已提交。作者计划、提交、制造、回片及实测分别核验。取消与回片等冲突需要人工复核。TT01 的 152 份投稿只计算一次。
- 社交和会议线索为人工输入。将以下格式的列表保存为 `.intake/reader-001.leads.yaml`，先预演，确认后才加 `--apply`。链接只用于记录与人工核查，采集器不会请求这些地址。身份链接字段存在不代表核验通过。不得保存第三方原文或隐私信息。

```yaml
- channel: conference
  author: Example conference
  identity: https://example.org/organizers
  url: https://example.org/program
  title: Example programme
  published: "2026-12-15"
  language: en
```

社交条目将 channel 设为 social。只使用直接的 X/Twitter 或 LinkedIn 帖子地址、署名及独立身份参考。未查原帖或身份未确认时保留待审。

## 24　双语报告

```sh
pnpm intake digest --period week --revision 64 --until 2026-12-26
pnpm intake digest --period month --revision 64 --until 2026-12-31
pnpm intake digest --period year --revision 64 --until 2026-12-31
pnpm intake digest --period blit --revision 64 --until 2026-12-31
```

只读取所选签核版本，产物位于 `.intake/digests/`，内容含历史指纹、稳定 ID 与证据链接。加 --dry-run 仅显示统计和文件摘要。默认截至所选版本日期。周报涵盖截至日及之前六天，月报、年报分别从月初、年初算起。只有完整落在窗口内的日期精度才计入。未标日和边界不确定分开统计。报道按来源日、事件按开始日、历史补录和更正按版本日分别计数。Blit 选题按当月里程碑和来源数量提取最多五项，供编辑进一步核查。报告不自动对外发送。

对已撤回或更正记录的旧版导出采取保守拒绝。使用最新版本重建，并隔离失效的旧草稿。不要把 .intake/ 作为站点目录或分享整个工作区。

## 25　验收

在本地准备人工抽查清单 `.intake/pilot-001.sample.yaml`，包括 since、until、indices 与 urls。indices 是独立对照的官网目录，urls 是逐项核对后纳入分母的原文链接。不得拿采集结果本身充当对照清单。

```sh
pnpm intake audit --batch pilot-001
pnpm intake replay --fixture pilot --twice
pnpm intake replay --fixture local --twice
pnpm intake drill
pnpm check
pnpm release:rehearse
```

覆盖率按规范 URL 样本计量。重复链接拒绝入样，少于 30 条显示不足，目标至少 95%。另记录漏项与额外条目。检查日期、单位、作者与版本误合并，未审核泄漏和错误制造状态目标为零。自然运行环境指定后，单独观察至少 14 天，核对调度器触发记录、漏跑、积压、人工用时与资源预算。未取得实测结果前不默认扩大无人值守运行范围。

**English.** No background schedule is installed. Tick is read-only by default. Dry-run new feeds and audit the original URLs before enabling an approved runner. The 14-day drill is a simulation. Periodic digests and Blit briefs stay local, use reviewed editions, and require editorial review before distribution.
