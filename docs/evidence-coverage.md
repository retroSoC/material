# 地点与开放范围补证 · Location and disclosure evidence

本次复核日期为 2026-12-26。地点按国家汇总，沿用事件的日期与精度。活动举办地和机构所在地各自标明，不推断作者住址、制造地或地区产业实力。现有字段每个事件只关联一个地点。未列入本次补证的未标注事件仍保持未知。

Reviewed on 26 December 2026. The country applies to the documented venue or institution at the precision of the event record. Each event has at most one location. A missing location carries no regional inference.

## 事件 · Events

| 事件 ID | 核对对象 | 国家 | 角色 | 证据 |
| --- | --- | --- | --- | --- |
| `fsic-2023` | 巴黎索邦大学 | 法国 · FR | venue | [fsic-paris-2023](https://wiki.f-si.org/index.php/FSiC2023) |
| `fsic-2025` | 法兰克福（奥得河畔）IHP | 德国 · DE | venue | [fsic-ihp](https://www.ihp-microelectronics.com/news/detail/the-future-of-open-source-silicon-was-widely-debated-at-ihp-summary-of-the-fsic-2025-conference) |
| `fsic-2026` | 卢布尔雅那大学 | 斯洛文尼亚 · SI | venue | [fsic-ljubljana](https://fe.uni-lj.si/en/news-en/faculty-of-electrical-engineering-hosts-the-international-free-silicon-conference-2026/) |
| `dtu-workshop` | 灵比 DTU | 丹麦 · DK | venue | [dtu-workshop-report](https://www.compute.dtu.dk/newsarchive/2025/02/great-interest-in-a-four-hour-chip-design-workshop) |
| `munich-course` | 慕尼黑应用科学大学 | 德国 · DE | venue | [aemy-report](https://aemy.cs.hm.edu/2026/04/20/design-your-chip-2026.html) |
| `sheffield-workshop` | 谢菲尔德大学 | 英国 · GB | venue | [sheffield-report](https://sheffield.ac.uk/eee/news/largest-uk-tiny-tapeout-workshop-university-sheffield-brings-hands-chip-design-120-students) |
| `lacss-panama` | 巴拿马城 | 巴拿马 · PA | venue | [lacss-report](https://www.tinytapeout.com/news/ieee-lacss-2026/) |
| `bsc-workshop` | 巴塞罗那 UPC | 西班牙 · ES | venue | [bsc-report](https://tinytapeout.com/news/bsc-workshop/) |
| `kit-workshop` | 卡尔斯鲁厄理工学院 | 德国 · DE | venue | [kit-tt](https://www.itiv.kit.edu/11302.php) · [kit-campus-address](https://www.kit.edu/kit/english/947.php) |
| `riga-workshop` | 里加技术大学 | 拉脱维亚 · LV | venue | [riga-tt](https://tinytapeout.com/news/chipathon-rtu/) |
| `lisbon-workshop` | 里斯本 | 葡萄牙 · PT | venue | [portugal-tt](https://tinytapeout.com/news/portugal-workshop-2026/) |
| `porto-workshop` | 波尔图 | 葡萄牙 · PT | venue | [portugal-tt](https://tinytapeout.com/news/portugal-workshop-2026/) |
| `supercon-workshop` | 帕萨迪纳 | 美国 · US | venue | [supercon-tt](https://www.tinytapeout.com/news/hackaday-supercon-2026/) |
| `down-underflow` | 澳大利亚 Tiny Tapeout 工作坊 | 澳大利亚 · AU | venue | [australia-tt](https://iqonicworks.com/from-ideas-to-chips-iqonic-works-backs-tiny-tapeout-workshop-debut-in-australia/) |
| `down-underflow-sydney` | 悉尼 Down Underflow | 澳大利亚 · AU | venue | [underflow-schedule](https://fossi-foundation.org/downunderflow/2026) |
| `cmu-course` | 卡内基梅隆大学电子与计算机工程系 | 美国 · US | institution | [cmu-ece-story](https://www.ece.cmu.edu/news-and-events/story/2023/08/introducing-students-to-open-source-chip-design.html) |
| `cornell-chip-project` | 康奈尔大学 | 美国 · US | institution | [cornell-report](https://news.cornell.edu/stories/2024/05/students-revive-classic-microchip-fabrication-open-source-tools) · [cornell-ece-address](https://www.duffield.cornell.edu/ece/about/) |
| `iitd-sky130` | 印度理工学院德里分校 | 印度 · IN | institution | [iitd-chips](https://web.iitd.ac.in/~ssivasub/chip-design.html) · [iitd-contacts](https://home.iitd.ac.in/contact.php) |
| `uoft-two-designs` | 多伦多大学 | 加拿大 · CA | institution | [uoft-pair](https://uoftasic.com/blog/ttsky26b-tapeouts/) · [toronto-contacts](https://www.utoronto.ca/contacts) |
| `dtu-soc` | 丹麦技术大学 | 丹麦 · DK | institution | [dtu-course-slides](https://wiki.f-si.org/images/6/65/Student-tapeout-fsic2026.pdf) |

## 项目 · Projects

以下项目分别核对实现目录和版本。每行仅表示该次提交中所列范围有公开实现，不延伸至整条工具链、第三方 IP、其他工艺或制造结果。OpenTitan 仅核对 UART 子模块，TinyWhisper 仅核对 IHP130 顶层版图。VerilogEval 的评估脚本计入工具层。一个项目可有多层记录。

Each link fixes a specific revision and component. The finding covers only the files cited. External IP, other process variants and silicon results require their own evidence. OpenTitan covers the UART block. TinyWhisper covers the IHP130 top-level layouts. VerilogEval scripts are tools. A project may have more than one documented layer.

| 项目 ID | 版本与范围 | 技术层 | 证据 |
| --- | --- | --- | --- |
| `xschem` | Xschem · e21a076c3f | tools | [Xschem 编辑器源码](https://github.com/StefanSchippers/xschem/tree/e21a076c3f2de0c9360264219c7241e476522c87/src) |
| `coriolis` | Hurricane · 03d27aef89 | tools | [Coriolis 的 Hurricane 核心源码](https://github.com/lip6/coriolis/tree/03d27aef89e68ebc25a71994f0c5a0a00faaa52e/hurricane/src) |
| `openfasoc` | OpenFASOC · 426c17025c | tools | [OpenFASOC 生成器源码](https://github.com/idea-fasoc/OpenFASOC/tree/426c17025c7c01d6e7d4d259fb7f9e7d741cc5c4/openfasoc/generators) |
| `glayout` | GLayout · 426c17025c | tools | [GLayout Python 工具源码](https://github.com/idea-fasoc/OpenFASOC/tree/426c17025c7c01d6e7d4d259fb7f9e7d741cc5c4/openfasoc/generators/glayout/glayout) |
| `siliconcompiler` | SiliconCompiler · 3794279ae1 | tools | [SiliconCompiler 工具源码](https://github.com/siliconcompiler/siliconcompiler/tree/3794279ae18f56b448dad8212430ea2dfa56bdd8/siliconcompiler) |
| `klayoutclaw` | KlayoutClaw · 26d9c3d21c | tools | [KlayoutClaw 插件源码](https://github.com/caidish/KlayoutClaw/tree/26d9c3d21cce7e7f5653dedd494b0d021905576b/plugin) |
| `opentitan` | OpenTitan UART · 33741b2936 | rtl, verification | [OpenTitan UART 的 RTL 与验证文件](https://github.com/lowRISC/opentitan/tree/33741b2936d0e9f2f9b5394cabd9daf6dc861fe0/hw/ip/uart) |
| `tinywhisper` | TinyWhisper IHP130 · fef492849a | gds | [TinyWhisper IHP130 顶层版图文件](https://github.com/iic-jku/TinyWhisper/tree/fef492849a00dcef4131a521c1c025411b5aa68d/ihp130/layout) |
| `pulp-platform` | PULP SoC · c496e05a02 | rtl | [PULP SoC 设计源码](https://github.com/pulp-platform/pulp/tree/c496e05a02d06802f94063e49a8601f80ab474e5/rtl/pulp) |
| `verilogeval` | VerilogEval V2 · c498220d0a | tools | [VerilogEval 第二版评估脚本](https://github.com/NVlabs/verilog-eval/tree/c498220d0a52248f8e3fdffe279075215bde2da6/scripts) |
