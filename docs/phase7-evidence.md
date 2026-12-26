# 工艺查询与证据补录 · Configuration and evidence

## 62　按版本核验工艺配置

在站内提问“OpenLane 支持哪些 PDK？”或 “Which PDKs does OpenLane support?”。回答引用文档，区分 SKY130 的 A、B 变体与 GF180MCU 的 C、D，保留 GF180MCU A、B 不受支持的限定。查询 SG13G2 时，SG13CMOS5L 仍是单独的预览套件。ECC 的 Yosys 与 ICS55 联装说明不能证明 YSYX-8 用它综合。

The web panel and local MCP use the same edition. Ask “Which tools are documented for ICS55?” to see the installation scope. Use `find_kits` for a tool, a kit, or both. Use `find_cases` for direct evidence of design use at one event and version. An event participant alone satisfies neither query.

```powershell
pnpm dataset kits
'{"lang":"en","tool":"openlane"}' | pnpm --silent knowledge find_kits -
'{"lang":"zh","kit":"ics55","tool":"yosys"}' | pnpm --silent knowledge find_kits -
'{"lang":"zh","targets":["ics55","yosys"]}' | pnpm --silent knowledge find_cases -
```

从 `api/v1/editions.json` 读取当前版本，只读同版清单指向的 `editions/{revision}/kits.json`。文件含版号和签核范围内的套件 ID、工艺、变体、限制、工具说明及其来源 ID。原始配置不随网页下发。校验字节数、摘要和版本，验证对象、工具、来源均在本版。旧清单没有该文件时无配置结论。文件损坏或跨版时拒绝回答。撤回依据会移除对应说明，撤回套件依据会移除整项。补充索引不参与七类档案的内容差异。

Read only the configuration file advertised by the pinned edition manifest. Check its length, digest, edition and references. Earlier packages without the index provide no configuration answers. Missing evidence removes the affected note or kit at build time. This derived file does not create record updates.

## 63　人物、机构和早期事件

核对第 79 版缺少事件关联的 11 位人物、10 个组织。下表以稳定 ID 对照 `data/sources.yaml`。未列入事件的候选仍保留原百科。角色文本分别参与中英文版本核验，来源与参与者参与事实核验。

The review covered all 21 previously unlinked people and organizations. Each new role has one cited source. Unresolved roles stay off the event record. Paper credits do not imply project maintenance.

| 条目 ID | 核对依据 | 结论与限制 |
| --- | --- | --- |
| tristan-gingold | ghdl-credit | GHDL 整体程序作者，版权年份不推算首发日 |
| mohamed-gaber | librelane-history | 基金会更名公告署名 |
| sylvain-munaut | sdr-hackaday | TT06 与 TT07 组合接收机演示者 |
| kolos-koblasz | sdr-hackaday、tt07-gilbert | TT07 混频器设计者 |
| manimohan-thiriloganathan | pll-paper | PLL 论文第一作者，未据此确认由谁送制 |
| frans-skarman | spade-fpl | Spade 论文共同作者，仅记论文年份 |
| uriel-jaramillo | silicluster-design | 2025-07-10 设计回顾作者，文章日期与芯片日期分开 |
| junichi-okamura | okamura-aist | AIST 确认职务，不能确定本人参与首次征集的具体分工 |
| johan-euphrosine | proppy-xls | 可核对报告人，页面最后编辑日不能代替报告日 |
| konrad-beckmann | flame-demo | 项目页确认两人署名，没有据此确定该版本提交日 |
| andreas-olofsson | zero-team、zero-sc-note | 团队身份可核对，未能再次读取该条演示原帖 |
| nju-placement-team | ppa-full | 布局布线论文作者单位，保留 7 项设计、14 个条件组合的限定 |
| vlsi-korea | vlsi-signoff | 签核分析刊载方 |
| epfl-esl | aion-paper | 四位作者列出的所属实验室 |
| open-circuit-design | chipalooza-site | 组织第 2、3 期挑战，分别记录 |
| cubesat-team | cubesat-slides | 智利、乌拉圭、阿根廷联合团队的 2022 年参赛项目 |
| verilogeval-researchers | verilogeval-update | 2024 年后续研究五位作者 |
| cnx-software | cnx-about、ec-cnx | 未能重新读取原帖，媒体身份不能代替活动参与证据 |
| vsd-training | vsd-program | 课程目录不足以锁定某期活动 |
| zero-asic | zero-history、zero-sc-note | 公司年表不足以核对本次依赖管理演示的具体责任 |
| parallax-software | opensta-guide | 项目归属不直接证明具体版本发布分工 |

### 1999–2009

| 候选 | 来源 ID | 处理 |
| --- | --- | --- |
| 1999 年 OpenCores 起源 | fossi-retrospective | 已有 opencores-start，保留年精度 |
| 1999 年 10 月 LEON 模型 | fossi-retrospective | 已有 leon-model，保留月精度 |
| 2000 年 OpenRISC 启动 | fossi-retrospective | 新增，注明是回顾文章的表述 |
| 2000-11-04 ngspice Rework 13 | ngspice-log | 新增可选垃圾回收说明 |
| 2001 年 Verilator 打包发行 | verilator-origins | 已有 verilator-package |
| 2002 年 Verilator 3.000 | verilator-origins | 新增 C++ 重写 |
| 2004-01-27 ngspice Rework 15 | ngspice-log | 新增混合信号扩展 |
| 2005-08-29 ngspice Rework 16 | ngspice-log | 新增 Windows 构建支持，次日打包修正另计 |
| 2007–2008 年 OpenSPARC T2 | sparc-overview | Oracle 概览有 2007 年开放大部分设计和 2008 年初开放两种描述，暂不指定唯一日期 |
| 2009 年 Verilator 接口支持 | verilator-origins | 新增 SystemVerilog、DPI 扩展，保留年精度 |

Six of ten early candidates add events. Three were already present. Oracle’s account discusses both 2007 and early 2008 for OpenSPARC T2. The chronology retains that uncertainty by leaving the proposed single release date out.

## 64　技术关系和流片进度

| 案例 | 核对依据 | 处理 |
| --- | --- | --- |
| Greyhound · 2025-04 | greyhound-fsic | SG13G2 工艺和 FABulous 生成的可编程阵列 |
| DTU 课程芯片 · 2026 | dtu-course-slides | SKY130 和 LibreLane，未标明工具版本 |
| TinyQV · TTGF0p2 TTP2 #039 | tinyqv-layout | GF180MCU 和 LibreLane 3.0.0.dev45 |
| 2.4 GHz PLL · 2607.08852 | pll-paper | SG13G2 设计证据，保留制造状态未知 |
| AION · 2612.07261 | aion-paper | SG13G2 工艺，限定于论文中描述的流程 |
| YSYX-8 × Yosys | ecc-ics-toolchain | 仅联装，不新增直接关系 |
| TTIHP27a × SG13G2 | ihp-tech-folders、对应批次资料 | SG13CMOS5L 单独记录，不合并 |

10 个技术候选中 8 个有版本或指定案例的直接佐证。新增阶段的出处是以下各自的 Tiny Tapeout 批次页，来源 ID 为小写批次 ID 加 `-directory`。记录查阅日为证据上界，未使用投稿截止日或预计日期替代实际提交、回片或发货日期。

| 批次 | 核对结论 |
| --- | --- |
| TTIHP0p2、TTIHP25a、TTIHP25b、TTIHP26a | 分别确认提交给 IHP |
| TTSKY25a、TTSKY25b、TTSKY26a | 分别确认提交给 ChipFoundry CI2509、CI2511、CI2605 |
| TTGF0p2、TTGF0p3 | 分别确认提交给 wafer.space |
| TTSKY26b、TTGF26a、TTGF26b | 所查页面列出设计，缺少同等强度的送制陈述，阶段继续留空 |

The review adds eight direct edges from ten candidates. Nine of twelve run pages explicitly identify a submission recipient. A directory entry, deadline or expected delivery alone cannot establish the actual stage. The observation date bounds the evidence. Submission metrics are unchanged.
