# 事件地图 · Phase 9 复核与验收（83–85）

第 95 版沿用 [第 94 版](phase9-geography.md) 的 507 个事件 ID。对 213 个未确认地区的事件逐条复查，分成互不重叠的 107 条和 106 条，分别交叉审阅。新确认 47 条，补全两项预告的日期，另有 164 条维持原判断。未将个人测试、报价、渲染和演示地点从班车运营机构倒推。

| 第 95 版分类 | 事件数 | 计入地区索引 |
| --- | ---: | --- |
| 已定位 | 341 | 具有明确角色和国家代码的地点 |
| 线上活动 | 21 | 不计入具体地区 |
| 仅计划会场 | 15 | 保留计划关联，排除未证实的会场 |
| 证据不足 | 130 | 无法核实或存在冲突 |
| 合计 | 507 | 37 个地区，376 组事件与地区组合 |

## 83　补证范围

- 49 项调整按 ID 排序，以 16、16、16、1 条分为四份校样。30 个相互引用的仓库批次共同签核。新增 28 个来源和 48 个地点对象，修改两项已有地点证据。双语周度及月度专题重新核对，年刊对应证据不变。
- [EHSM 会务记录](https://perso.m-labs.hk/sb/ehsm/2014/)确认 Baxter 报告的会址为德国汉堡。六月日期是会期，七月录像条目没有替代原事件的年精度。2019 年的 OpenROAD 账号动态只标牵头机构，不把它当作项目启动日。
- [VLSID 2020](https://dblp.org/db/conf/vlsid/vlsid2020.html) 与 [ZurichHW](https://zurich.tech/events/zurichhw-1) 补充预定安排。计划日期与公告日期各自保存。已有后续活动报道也不能把原预告改写成已经出席。
- [SSCS 入选名单](https://github.com/sscs-ose/sscs-ose-code-a-chip.github.io/blob/main/ISSCC27/README.md)只证实所列团队的单位及入选状态，资助仍待批准。SSCS 的同期执行办公室不能证明参赛者所在地。采用 [ISHI-KAI 项目记录](https://wafer.space/ws-run2/projects/ISHI.html) 匹配交付的批次，收件地址仍不详。
- 20 项候选关联经复核未采纳。例如 Mini MOSBius 改制地点不能由原型开发单位推断，个人演示不能由批次名录定位，只有计划投稿也不能证明主办单位实际收件。保留原有审核的社交来源与身份依据，部分外部资料仅可查到公开索引或视频条目。

## 84　地理查询约定

[中文地图](https://retrosoc.github.io/material/zh/atlas/?geo=all)和 [English atlas](https://retrosoc.github.io/material/en/atlas/?geo=all) 默认未指定 `geo` 时显示可定位事件。第一行按所选年份和主题显示各类事件数。选择分类保留年份与主题，重置国家和地点类型。国家、角色必须匹配同一地点。选中地区后可以预览关注，需手动保存。年份或主题不为空时不生成会放宽范围的地区关注链接。

| 参数 | 可选范围 |
| --- | --- |
| `geo` | `all`、`located`、`online`、`planned`、`insufficient`。百科按事件关联筛选 |
| `region` | 两位小写地区码。时间线、新闻、百科和 MCP 可用 `unknown` 查看无已核实地区的事件 |
| `placeRole` | `institution`、`venue`、`author`、`foundry`。地图继续沿用原有的 `role`，跳转时转为 `placeRole`，避免与百科功能标签冲突 |
| `year` | 事件起始年。新闻跳转显式指定 `yearBasis=event`，独立打开新闻时仍默认报道年 |

[匈牙利机构](https://retrosoc.github.io/material/en/atlas/?region=hu&role=institution)可以找到 HUNITY，发射场归属美国。换成匈牙利会场不应命中同一条。地区小计可交叠，全球合计、单地区合计和订阅动态按各自 ID 去重。RSS、Atom、JSON Feed 的地区目录只包含有对应报道的地区。浏览器的关注规则允许选择地区并限定地点类型，含地区的导出为版本 3，原版 1 和 2 继续可导入。

## 85　复算与恢复

1. 运行 `pnpm validate`、`pnpm insights:proof` 和 `pnpm check`，再用 `pnpm exec tsx tools/atlas-audit.ts --public` 对齐已签核快照、可操作地区、列表和索引。
2. 读取 [版本入口](https://retrosoc.github.io/material/api/v1/editions.json)。先验证版本清单，再校验同一版本的 `locations.json` 和 `archive.json`。按地区文件的事件 ID 集合逐一比对。对照浏览器和本地只读 MCP 的引用、角色及限定语。
3. 分别检查中英文桌面与手机模拟的键盘选择、链接、语言切换、返回焦点、纠错入口和空结果。覆盖 120 对原有问答与 12 对地理问答。抽查断网、版本变化、撤回和已失效的关注组合。
4. 合并后核验 main 对应检查、Pages 工作流、正式站点和在线文件的摘要。发现地点归因错误则保留签核历史，撤回受影响的记录或审定更正版本，重新核对引用与订阅。演练使用隔离数据。任务 39 和 45 的持续运营验收保持暂缓。

## English query examples

Read the current revision from `api/v1/editions.json`. Verify its manifest and the file hash before using `api/v1/editions/{revision}/locations.json`. Each event has a unique ID. The `pairs` array contains confirmed region and role combinations only. The `links` array also carries scheduled venues, dates and source IDs. Resolve citations in the same archive. The legacy single-place field remains absent for multi-place events.

Use `list_events` with `region=hu` and `placeRole=institution` in local MCP. For `search`, use `group=news` or `group=entities` with the same filters. In either the web or MCP question interface, try “Locations for spasics-launch”, “Planned venue openroad-vlsid” or “Fabrication site yanqihu-tapeout”. A partner's address cannot establish a fab site. To suggest a correction, open the event’s correction form. Nothing is submitted automatically.

## 第 96 版 · 列表出处补正

第 95 版的地理判断和数据索引在第 96 版保持不变。地图列表在涉及多种证据的说明旁增加补充链接。例如 UFJF 的海报展示是计划，活动日程与校方机构证据分开列出。TT01 的开放投稿记录可以回溯到公告、班车登记表和受理方地址。撤回后只保留仍有签核依据的事件。未定位的记录在“全部事件”可查，不生成国家标记。

Edition 96 retains the reviewed facts from edition 95. A location note may cite additional evidence, such as the schedule for a planned poster. The date remains separate from the documented institutional affiliation.
