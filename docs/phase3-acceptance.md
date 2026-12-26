# 第三阶段试点验收 · Phase 3 pilot

本表记录 2026-12-26 的手动试点。维护者选择先交付调度代码与演练，实际运行环境另行指定。没有安装定时任务、启用付费模型或授权候选自行发布。

| 范围 | 证据 | 结果 |
| --- | --- | --- |
| 16–18 | [四源试点](https://github.com/retroSoC/material/pull/85) | 42 条输入归成 33 组。相同窗口复跑净新增与净修订均为 0。 |
| 19–21 | [编辑工作单与受限提交](https://github.com/retroSoC/material/pull/86) | 7 组双语校样，11 条逐项主张，2 条有日期疑点。仅一组进入本次发布。 |
| 首批发布 | [内容 PR](https://github.com/retroSoC/material/pull/87) · [原始版本](https://github.com/YosysHQ/yosys/releases/tag/v0.72) | 两次提交返回同一个 PR。第 64 版仅追加 1 个来源、1 个事件和 1 篇报道。 |
| 22 | [调度演练与停机手册](intake-operations.md) | 14 个模拟日，故意漏跑 1 日，模拟故障 3 次。15 个预期样本全部找回，每个只保留一个版本。自然调度次数为 0。 |
| 23 | [登记表](../editorial/feeds.yaml) · [批次口径](tapeouts.md) | 10 个入口，55 个流片记录。阶段与取消状态不由标题自动修改。 |
| 24 | [本地报告命令](intake-operations.md) | 从同一第 64 版生成中英文周报、月报、年度回顾和 Blit 选题，逐文件复算一致。 |
| 25 | [主分支检查](https://github.com/retroSoC/material/actions/runs/51900720485) · [线上验收](https://github.com/retroSoC/material/actions/runs/51901422946) | [中文报道](https://retrosoc.github.io/material/zh/news/yosys-072-news/)和[英文报道](https://retrosoc.github.io/material/en/news/yosys-072-news/)可追溯到事件、百科和正式版本。搜索、订阅与导出同步。 |

## 发现覆盖抽查

对 2026-09-01 至 2026-12-25 的候选逐项比对 5 个独立目录页面。以链接为单位，对照清单含 Yosys 的四个版本、香山的 19 个文章链接、Tiny Tapeout 的 13 个新闻链接、lowRISC 的 5 个新闻链接。41 个均命中，另有 1 条仅在 lowRISC 订阅中发现。中英文稿在此按两个链接计量，候选分组时再配对。这项回顾性样本没有证明未抽查时段的覆盖率或自动判断准确率。

后续对照可从 [Yosys](https://github.com/YosysHQ/yosys/releases)、[香山归档](https://docs.xiangshan.cc/zh-cn/latest/blog/archive/2026/)、[香山归档第二页](https://docs.xiangshan.cc/zh-cn/latest/blog/archive/2026/page/2/)、[Tiny Tapeout](https://tinytapeout.com/news/) 和 [lowRISC](https://lowrisc.org/news/) 建立新样本。页面会更新，历史对照清单只保存在运行机。ECOS 中文站和 FOSSi 扩展窗口均可解析。arXiv 的滚动订阅在抽查间发生更新，只有日期和频道标识的合法空日保留旧游标，不能据此宣称已完整回填。

## 运营决定

- 继续本地人工触发。批准过的单条内容不能转化为长期自动发布权限。
- 本次采集器新增外部模型调用为 0。审阅使用当前 Agent 辅助与独立复核。没有将缺失的人工作业时间和机器成本当成零。
- 另行指定运行环境后，核实持久卷、账户、预算和负责人。再独立观察至少 14 天的真实调度、漏跑、人工耗时和 48 小时积压情况。出现错误合并、无依据制造结论或未审核内容泄漏时暂停扩展并复核。
