# Phase 10 工程验收 · v102

## 交付范围

| 任务 | 交付 | 复核路径 |
| --- | --- | --- |
| 86–88 | 项目基线、分层规则和 12 项试点 | [v100 清单](phase10-projects.md) |
| 89–91 | 102 个项目复核及 11 个子批次提交证据 | [v101 取舍](phase10-evidence.md) |
| 92 | 百科与全景比较 2–3 个项目，保留语言、筛选、分享和返回上下文 | [三语浏览器用例](../tests/e2e/project-compare.spec.ts) |
| 93 | 7 个对象在 11 个既有事件中的 13 条贡献，6 个新出处 | [双向链接检查](../tests/e2e/phase10-contributions.spec.ts) |
| 94 | 版本化项目索引、只读 MCP、三语问答、组合关注与旧规则兼容 | [跨接口对账](../tests/phase10-service.test.ts) · [订阅](../tests/phase10-follows.test.ts) |
| 95 | 历史与撤回回放、三语与性能验收、合并后部署核验 | [本地操作](developer-guide.md) · [站点核验](pages.md) |

## 补证结果

| 对象 | 可采信范围 | 保留的边界 |
| --- | --- | --- |
| CNX Software | 署名留言补充 Efabless 停业消息 | [留言](https://www.cnx-software.com/2022/02/08/open-source-fpga-asic-efabless-chipignite/?amp=1)在 2025 年，原报道在 2022 年 |
| 岡村淳一 | 在 [OpenSUSI 公告](https://prtimes.jp/main/html/rd/p/000000014.000182004.html)中谈首轮服务 | 公告日与征集截止日分开 |
| Johan Euphrosine | 两次 FSiC 报告和两项 Google 公告内容的共同撰稿 | 撰稿不能证明参与工艺开发 |
| VLSI System Design | 发布 [VSDOpen 2019 议程](https://www.vlsisystemdesign.com/vsdopen-2019-keynote-virtual-demo/) | 问题征集仍归原活动主体 |
| Zero ASIC | 开发会上演示的 [Switchboard](https://www.zeroasic.com/blog/switchboard-calling-all-hardware-models) | 未从社交账号推断组织责任 |
| Andreas Olofsson | 版本贡献名单、UMI 报告、关停讨论与 ORConf 议程 | [贡献名单](https://github.com/siliconcompiler/siliconcompiler/blob/caefdc4154737bd70bd2fcfc041b06924fe21095/siliconcompiler/_metadata.py)不等同于独自发布 |
| Parallax Software | OpenSTA [构建文件](https://github.com/parallaxsw/OpenSTA/blob/1154fb89fda0a7c68b616ddeb0c7bb4952f03361/configure.ac)版权署名 | 现行日志的 2.0.0 与当日配置标记 2.0 分列，未倒推 CMake 要求 |

184 个百科对象均有直接或参与事件。507 个事件、198 篇报道及地点记录未增加。114 个项目中，92 个有功能证据，82 个有技术层记录，78 个至少一层明确开放。26 个有硅片进度，其中 5 个有实测依据。684 个层次判断中 345 个仍未知，241 个不适用。34 个非母批次合计 43 条进度。投稿数仍为 5,568。

## 数据与复现

首问对版本入口读取两次，另读清单、精简档案、相邻变化、工艺及主体索引。v99 为 1,574,599 字节，v101 为 1,771,752，v102 为 1,415,250。简中、台湾繁中及英文分别以 1320 和 390 像素视口实测，均低于 1,500,000 字节。数字按未压缩的数据响应正文计，不含字体、脚本和协议头。手机视口使用模拟器。全站搜索和打开提问页不预取问答档案。

使用 `pnpm check` 验证当前版本，`pnpm dataset replay` 回放签核历史，`pnpm release:rehearse` 在隔离目录撤回共享出处并恢复原包。线上复核应从当前版本入口出发，确认清单与同一提交的通过产物一致。任务 39 与 45 的持续运营验收仍暂缓。
