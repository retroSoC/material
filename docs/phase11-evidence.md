# 项目和批次出处复核 · 任务 99–101

[清点工具和 v102 基线](phase11-audit.md) · [设计实例与观察口径](phase11-designs.md)

## 项目结论

v103 首批 10 项与本次 B 组 10 项、C 组 11 项合计 31 个不同项目。各组按稳定 ID 清点。新增的 `projectReview.runSources` 引用本项目的已查阅来源，三语说明写在 `locator` 中。该字段支持查证取舍，只有明确写入事件 `designLinks` 的关系才进入设计实例列表。

| v102 中有硅片进展且没有主体事件批次的 22 项 | 数量 | ID |
| --- | ---: | --- |
| 至少有一个可定位设计或模块 | 7 | aion、chip-chat、ecos-factory-ip、iitd-neuro、mini-mosbius、uoft-asic、vco-analog-agent |
| 平台、计划或工具本身不作为投稿设计 | 5 | chipalooza、ieda、open-mpw、opensusi、wafer-space |
| 有设计线索，无法匹配现有非母批次 | 10 | basilisk、core-v-devkit、croc、dtu-teaching、greyhound、sg13-pll、shakti-iris、tropic01、utfsm-rv、xiangshan |

第一行统计项目名下可定位的实例，不将项目整体阶段移给每个版本。例如 Chip-Chat 的 TT03 证据只适用于早期 A1，不能推断后续 C1 的制造批次。第二行只判断汇总对象的适用性，若今后取得具体芯片的编号与原文，应单独建立实例。原 `event.shuttle` 的日程口径保持不变。

## B 组 · 平台与多版本

| 项目 | 采信范围与限制 |
| --- | --- |
| tiny-platform | TT05 #271 仅收录。TT06 #229、TT07 #490 和 TTGF0p2 #033 的演示限于记录中的电路，平台不因此成为设计作者。首颗 IHP 试验芯片不等同于 TTIHP0p2 |
| tiny-tapeout | TT01 本身是批次，MPW7 是母批次。不构造 TT01 指向自己的设计实例 |
| jku-gallery-project | TTSKY25b #494 只认 IQ 前端。画廊快照、发射器提交和后来的 IHP 版本分列 |
| kianv | TT05 #654 与 TT06 #910 两个实例。后者有两次观察，启动演示和事后的双启动回顾分别保留。未把相似的 Sv32 描述当作 #179 的直接证明 |
| chipalooza | 竞赛汇集多个设计，同月送制不足以认定参加对应的 Tiny Tapeout 批次 |
| greyhound | IHP Free MPW 和收片有据，未确定具体的站内子批次，不能据此确认实测 |
| sg13-pll | 区分联合芯片 MPC0388 和独立 PLL 的版图版本及许可 |
| open-mpw | 首轮征集与承载 TT01 的 MPW7 分列 |
| opensusi | 49 个申请名额不作为实际交付数量 |
| wafer-space | G801 的独立槽位和 Tiny Tapeout 槽位分列，运营方开始发货不能证明每项设计已签收 |

## C 组 · 国内外芯片

| 项目 | 采信范围与限制 |
| --- | --- |
| chip-chat | [TT03 #44](https://www.tinytapeout.com/chips/tt03/kiwih_tt_top)对应 QTCore-A1，#72 加锁版另计。集成仓库提交不能充当 A1 的设计源码提交，后者保留未知 |
| basilisk | 区分论文测量条件与早期仓库快照。工艺和封装不能确定班车 |
| core-v-devkit | 22FDX 制造证据与开发套件订购公告分开，不套用 GF180MCU |
| croc | MLEM 的样片核验限于核心功能，不按月份匹配 IHP 子批次 |
| dtu-teaching | 2026 年学生芯片的制造渠道不等于特定 Tiny Tapeout 批次 |
| ieda | 项目编号 001、002 不能当作班车编号。三款设计的工艺和进度逐项区分 |
| shakti-iris | IRIS-LV 的 SCL 180 nm 有明确归属，不能匹配另一厂商的 180 nm 批次 |
| tropic01 | 厂商量产声明不能锁定公开审查用 RTL 的具体生产版本 |
| utfsm-rv | 保留到货月份，未用报道年份补全样品日期 |
| xiangshan | [雁栖湖](https://docs.xiangshan.cc/zh-cn/latest/tapeout/)于 2021 年 7 月交付流片、2022 年 1 月回片，未据仓库提交推断送制版本或班车号 |
| opentitan | [项目记录](https://opentitan.org/history/)与公告月份有异，首轮投片仅记 2023 年。UART 提交、Earl Grey 投片及量产分别核对 |

部分社交媒体原帖未能重读，既有签核仅用于原有归因和日期。新增条目须由目录、固定提交、论文或有明确范围的演示材料支持。

## 批次工艺

复核原 15 个专门引用并从已有材料中补入 18 个。TT01 采用原始公告，其余 17 个采用同批次设计目录的提交说明。未改变工艺名称、批次状态、父子关系、阶段日期或投稿数量。33 个有工艺名称的非母批次均可直接打开出处，TT10 保留取消状态和未知工艺。22 个母批次不进入分母。

- SKY130 共补 12 个，TT01–TT09、TTSKY25a、TTSKY25b、TTSKY26a。只写 130 nm 时不指定 A/B 变体。
- IHP SG13G2 共补 4 个，TTIHP0p2、TTIHP25a、TTIHP25b、TTIHP26a。TTIHP27a 的 SG13CMOS5L 保持独立。
- GF180MCU D 共补 2 个，[TTGF0p2](https://tinytapeout.com/chips/ttgf0p2/) 与 [TTGF0p3](https://tinytapeout.com/chips/ttgf0p3/) 的目录均指明 D 变体。

运行 `pnpm exec tsx tools/design-audit.ts --history 104`。查看 `current.projects[].runEvidence` 的三语定位与出处、`delta.addedProcessEvidence` 的批次及 `current.designs` 的观察记录。按实例 ID 去重，按事件与实例的组合统计观察。27 个实例含一项 TT10 意向，不是 27 次完成流片。
