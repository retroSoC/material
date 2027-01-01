# 事件明细与 FSiC 议程核对

本地实施任务 116–120。读者页面和搜索入口在后续任务 121–123 中接入。下列数字区分已签核的旧版、工作区草稿和编辑用清单。

## 基线与复算

在仓库根目录使用 Node 26.14.0 和 pnpm 12.25.1。基线为 3606ea9d51fdc563382215679cc8a10de607d034，签核链到 v117，包含 507 个事件、184 个百科对象、198 篇报道和 1,038 个来源。三场新明细属于同一届事件，待审草稿单独附带两个来源。现有时间线条数不变。

1. 运行 `pnpm dataset replay` 核对各签核版本。使用同版本、同站点前缀的已签核本地包，在缺少该包时按[编辑指南](editorial.md)运行 `pnpm build:public`。
2. 运行 `pnpm events baseline`，核对 `.cache/event-catalog/baseline.json` 中的 ID、页面、查询样本和流量。v117 在 /material/ 前缀下有 3,848 个页面。以下是本地文件字节数，首问按 read-edition.ts 逐个文件计算，包含两次版本入口，未经网络压缩。没有实测设备延迟。
3. 运行 `pnpm events audit` 得到 `.cache/event-catalog/coverage.json`。没有本地草稿时仅检查档案，有草稿时还会核对待审数据。报告的 matched 只表示数据与清单匹配，不能证明已举办、已签核或已发布。
4. 如要重新核对主办方页面，显式运行 `pnpm events compare`。只访问清单中的六个 F-Si 页面。比较结果写入本地缓存，不保存 HTML、幻灯片或录像。发现页面版本变化、增减或修改时返回非零退出码，按届检查 compare-年份.json。常规验证不访问外网。

| 语言 | 快速检索条数 | 搜索字节 | 首问估算字节 |
| --- | ---: | ---: | ---: |
| 简中 | 951 | 1,239,413 | 1,178,130 |
| 台湾繁中 | 951 | 1,242,925 | 1,181,348 |
| 英语 | 951 | 1,240,421 | 1,199,465 |
| 日语 | 951 | 1,255,189 | 1,277,290 |

## 六届清单

[主办方历届目录](https://wiki.f-si.org/index.php?title=Main_Page)的六个会议页面于 2027-01-01 核对。编辑清单 [data/fsic-programs.yaml](../data/fsic-programs.yaml) 记录提取的题名、署名、场次、日期和原始链接。清单与公开档案分离。资料链接仅表示议程中列出，未逐个检查能否播放或下载。

| 届次与页面修订 | 议程安排 | 会务 | 内容候选 | 已有四语草稿 |
| --- | ---: | ---: | ---: | ---: |
| [2019 · 3109](https://wiki.f-si.org/index.php?title=FSiC2019&oldid=3109) | 56 | 14 | 42 | 0 |
| [2022 · 3108](https://wiki.f-si.org/index.php?title=FSiC2022&oldid=3108) | 44 | 10 | 34 | 0 |
| [2023 · 3107](https://wiki.f-si.org/index.php?title=FSiC2023&oldid=3107) | 49 | 8 | 41 | 0 |
| [2024 · 3554](https://wiki.f-si.org/index.php?title=FSiC2024&oldid=3554) | 55 | 8 | 47 | 0 |
| [2025 · 4310](https://wiki.f-si.org/index.php?title=FSiC2025&oldid=4310) | 71 | 14 | 57 | 3 |
| [2026 · 4871](https://wiki.f-si.org/index.php?title=FSiC2026&oldid=4871) | 79 | 16 | 63 | 0 |
| 合计 | 354 | 70 | 284 | 3 |

内容候选还包括开场、讨论、教程与闭幕。2025 年的 57 项中有 47 场普通报告、7 场闪电报告、开场、圆桌及闭幕各一项。2022 年 7 月 8 日 13:30 有两项并列，XSCHEM 标为讲者缺席。2024 年为暂定议程，含会前工作坊以及由索邦大学独立组织的可持续性专场，这两项分别作为父条目。2019 与 2024 年的届次记录仍待任务 125 补录。主议程尚有 281 项待逐项核查和撰写。

[下级清单](../data/fsic-sessions.yaml) 由编辑分别核对，不随六个主页面自动更新。[GoIT 工作坊](https://wiki.goit-project.eu/index.php?title=Open-source_silicon_and_EDA_workshop_2024&oldid=73) 有 4 项会务、开闭场各 1 项和 4 场分组讨论。[索邦大学专场](https://largo.lip6.fr/en/events/) 另列 6 场报告。两份下级清单增加了 12 项内容候选。合计 296 项内容候选含两项父条目，本地核查时 3 项已有草稿，293 项待核对和撰写。全新检出只含公开议程事实，尚未签核的三篇草稿不随仓库分发。不能将父条目与下级报告相加作为报告总数。

## 增量核对与签核

- 来源页内的每个事项有固定 ID。首次清点后不再按行号重排。重新获取时按全部元数据逐项一对一消耗匹配项。改题、改期、署名变化或链接失效时对照新旧记录，由编辑核定是否沿用原 ID。新场次分配尚未用过的 ID，不能凭同名自动归并。原始清单修订需同步更新查阅日期与测试基准。
- 本地四语草稿 `.cache/event-catalog/fsic-pilot.yaml` 独立维护拟补入父事件的 `details`。执行校验时在内存中合并，检查 ID、日期、引用、四语和来源，不修改父事件。署名与身份分别举证，仅有署名时省略 actor 和 identityEvidence。资料不足时保留 limitations，内容摘要与技术说明分别列出依据。历史署名中的 formerly 不能作为当前任职依据。
- 三场示例分别对应 [Greyhound](https://wiki.f-si.org/index.php?title=Greyhound:_A_RISC-V_SoC_with_tightly_coupled_eFPGA_on_IHP_SG13G2)、[CACE](https://wiki.f-si.org/index.php?title=Update_on_CACE) 和 [LibreLane](https://wiki.f-si.org/index.php?title=LibreLane:_Looking_to_the_future)。共同报告用一条明细保留两位讲者。三场均仅声明议程状态。完整档案保存明细，浏览器第一次问答继续使用父级事件。
- `pnpm events proof` 在 `.cache/event-catalog/fsic-2025-program.md` 生成可逐项比对的四语校样。输入文件包含 batch、event、sources、details 四个字段，示例结构见 `tests/event-program.test.ts` 中的合成样本。这个文件没有批准效力。译文按明细 ID 和字段定位。新增字段影响相应语言的修订摘要。事实、身份和来源变化需重新审核。checked 表示已查阅，不能代替编辑决定。
- 原始父事件、场地与对应报道仍归 silicon-in-use，当前 117 版历史不动。拟议的 fsic-2025-program 批次在内存中组装。由于 open-flows-july 的证据摘要覆盖整个父事件，直接写回会使原专题失效。后续接入读者页面时需同步核查专题所引原文及四语校样、重新生成候选证据摘要，并在同一版审核受影响批次。撤回某项来源会影响所有引用它的批次，包括共享来源的其他批次。恢复需走新一轮审核。
- 运行 `pnpm exec vitest run tests/event-program.test.ts` 检查清单、证据、译文、间接依赖和隔离撤回恢复流程。运行 `pnpm validate` 和 `pnpm check` 检查仓库。测试夹具不代表真实编辑签核或线上发布。
