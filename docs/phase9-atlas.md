# 事件地图 · 任务 76–79

基线为 [v91 对应代码](https://github.com/retroSoC/material/tree/a4c0eca4e3648cc3688adbc9492a38efb94379fa)。v92 本地签核版保持 507 个事件和 198 篇报道，增加 5 个来源及 12 个地点对象。38 条事件修订中有 12 条地理试点和 26 条对原有会议、课程开始状态的显式标注。另有 10 条引用刷新。没有撤回记录。核对两篇专题涉及的论文署名和会议时间后更新证据指纹，原专题文字不变。

## 76　复算清单

在仓库根目录运行。清单保持原 ID，原始资料和审核笔记不进公开索引。第二条命令要求已经生成与本地事实一致的签核包，同时对账两种语言的地点行、地区列表、地图按钮和每个地区索引。

```sh
pnpm exec tsx tools/atlas-audit.ts > .cache/atlas-draft.tsv
pnpm exec tsx tools/atlas-audit.ts --public > .cache/atlas-signed.tsv
```

| 指标 | v91 | v92 |
| --- | ---: | ---: |
| 有已核实地区的事件 | 71 / 507 | 80 / 507 |
| 国家或地区的可操作入口 | 20 / 21 | 23 / 23 |
| 活动会场对应的事件 | 48 | 50 |
| 机构所在地对应的事件 | 23 | 30 |
| 事件与地区的不同组合 | 71 | 82 |
| 无已核实地区的事件 | 436 | 427 |
| 起始年为 2026 的已定位事件 | 21 / 160 | 25 / 160 |

v91 的 71 个事件对应 68 个地点对象。逐项核对原签核版的事件、角色、国家代码和来源引用，未改动这 68 个对象。复用既有签核，不代表重读每份外部原文。两种语言当时都没有 BO 按钮，原有玻利维亚列表项、轮廓和地区索引有效。

`order` 按 v91 固定分组。76 是当时有地点的记录，79 是本次 12 条试点，其余依次为 80 的 63 条里程碑或 2020 年以前事件、81 的 176 条其余非发布事件、82 的 185 条其余发布事件。新 ID 与撤回另列。原 436 条中 385 条能追溯到详细素材、33 条有其他行号、18 条从外部资料开始。标题中的地区只供检索。

## 77–78　显示和证据契约

- 先按起始年、主题确定覆盖率分母。国家只筛事件列表，角色筛地点关系。无地区入口保留年份和主题，清除不能应用于无地区记录的国家和角色。地图、国家列表和小地区按钮兼容键盘操作。BO 使用已有国家轮廓上的标记，新加坡使用有名称的独立按钮。没有新建场地坐标。
- `location` 延续一个已核实地点的语义。多地和计划会场使用 `placeLinks`，两字段互斥。每条关联都引用地点和地点证据，可带独立起止时间。地点定义角色、国家代码及来源。只计有地区代码的已确认关联，缺码或已撤回的条目不能猜测。计划会场保留日期和出处，不能当成已举办的活动。
- `placeReview` 记录双语限定、事件来源和复核状态。有效地点状态包括已定位和混合活动。线上活动不填会场。计划、资料不足和冲突不能计入已定位。未复核的为空。活动开始、开放报名、开放投稿通过 `openingType` 区分。问答对 v91 及更早的签核快照保留旧行为。
- 每个事件在全球及欧洲各最多计一次，在每个国家各最多计一次。同一事件出现两个国家时，国家小计之和可大于事件数。计划或证据不足的事件仍能从未定位时间线查到。地区文件、时间线和只读查询都使用同一过滤逻辑。
- 地点来源随事件进入审核批次。译文、证据及角色分别影响对应签核指纹。删除关联地点或证据必须同步处理引用。没有有效的同版依据时不能继续发布旧主张。

## 79　十二项试点

| 事件 | 结论及范围 | 依据 |
| --- | --- | --- |
| singapore-museum | 新加坡会场。六个活动日与九场工作坊保留不同口径，仍按一个总结事件计 | [馆方日程](https://www.marinabaysands.com/museum/programmes/in-the-ether.html) |
| yanqihu-tapeout | 中国。只确认合作单位鹏城实验室所在地，制造地未知 | [香山记录](https://docs.xiangshan.cc/zh-cn/latest/tapeout/) · [实验室进驻深圳](https://www.pcl.ac.cn/html/898/2018-07-19/content-2093.html) |
| basilisk-release | 瑞士、意大利。记录论文两家署名单位 | [论文第 1 页](https://arxiv.org/pdf/2406.15107v1) |
| openroad-ucsd | 美国。既有已审公告确定受赠机构，校方地址仅支持机构所在地 | [学校地址](https://www.ucsd.edu/about/contact.html) |
| oshcamp-talks | 英国。Hebden Bridge 两场报告合计一个事件 | [项目方回顾](https://tinytapeout.com/news/oshcamp-2026/) |
| pico-workshop | 线上。原素材美国章节不能证明会场 | [IEEE 记录](https://sscs.ieee.org/technical-committees/tc-ose/sscs-pico-program/) |
| munich-submission | 德国。只标课程机构，五份提交不能推断制造地点或回片 | [校方回顾](https://aemy.cs.hm.edu/2026/04/20/design-your-chip-2026.html) |
| efcl-bari-call | 意大利仅为计划会场，2026 年报名与 2027 年 7 月 5–9 日的计划课程分开 | [主办方日程](https://efcl.ethz.ch/events/efcl-summer-winter-schools/efcl-summer-school-2027.html) |
| croc-release | 瑞士、意大利。两家署名机构由 Croc 原文确认，Basilisk 的相同机构署名补充国家信息 | [Croc 第 1 页](https://arxiv.org/pdf/2502.05090v1) · [Basilisk 第 1 页](https://arxiv.org/pdf/2406.15107v1) |
| agent-ppa | 中国。论文明确南京大学所属国家，未将其他实验室归到同一地点 | [论文作者单位](https://arxiv.org/html/2612.35488v1) |
| hanyang-tiny-thesis | 韩国。沿用已签核论文目录中的学位单位，仅补学校所在国家 | [汉阳大学校区](https://www.hanyang.ac.kr/en/web/eng/organization-facilities_e) |
| tool-opinion | 地点证据不足。评论提到的大学与工具不能确定发帖地点 | [既有评论引用](https://x.com/hamstronics/status/2128236994270552564) |

本版复核涉及 13 个相互引用的批次。未变的来源和作者身份依据按指纹沿用之前的签核。OpenROAD 和工具评论的 X 原帖本轮未能直接重读，不新增发帖地点或身份判断。原始论文目录未用于推断实验地点。未确认地区的 427 条包括本轮已说明原因的 3 条，后续待初核 424 条。试点按取证难度选样，不能用 9 / 12 外推全部命中率。

## English summary

The v92 pilot reviews twelve events. Nine have documented regions, one was online, one refers to a planned school, and one lacks evidence of the posting location. There are 80 distinct located events and 82 event–region pairs across 23 regions. Institutional affiliations do not establish manufacturing sites. The region index excludes scheduled venues. All 424 unreviewed events retain their IDs and their follow-up group in the audit above. The signed local build does not activate collection or deploy the site.

## v93　独立复审补正

v92 的事件分组曾把多国事件的第二个国家分配给报道中的下一条事件。现将同一个事件的地区集合保留在同一个筛选项中，按事件和报道两种视图核对瑞士、意大利及未定位结果。报名事件的开放日不能回答截止、取消或实际开幕日期。新增中英文反例。v93 沿用 v92 的事实和原有签核记录，只更新已复核的界面与查询逻辑。

Each report occurrence retains its own region set. A registration opening cannot answer questions about cancellation, deadlines or attendance. The v93 correction leaves the underlying records unchanged.
