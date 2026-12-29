# Sources and credits · 来源与署名

## Repository

The [repository license](../LICENSE) is Apache 2.0. The sample implementation and conceptual diagrams live in this repository. The diagrams, project badges and Open Silicon wordmark are editorial illustrations. They do not reproduce project logos or physical die layouts.

The Chinese and English summaries are original editorial drafts based on the linked sources and [the archived material](https://github.com/retroSoC/material/blob/b68c07ee6dde988c7bd29c81e10c86cc0c44afa0/info.md). Third-party pages, posts, marks and linked media retain their own terms. No third-party post HTML, external images or tracking widgets are served. No separate content license is assigned by this preview.

## Cover illustrations · 封面插图

The supplied Open Silicon A design kit includes two AI illustrations. Local WebP renditions in `site/src/assets/` preserve the 3:2 aspect ratio at 768 and 1536 pixels wide. The featured archive uses `cover-chip.png` (chip) and the insights covers use `cover-wafer.png` (wafer). Both are conceptual artwork. Neither documents a specific device, layout, process or fabrication result.

方案 A 资源包提供的两幅 AI 概念图分别用于首页精选档案（芯片）和专题封面（晶圆）。站点使用等比例压缩的本地图像，不作为实物、版图、工艺或制造结果的证据。

## Evidence

- [Tiny Tapeout submission report](https://tinytapeout.com/news/tt01-launch/) gives the opening, deadline, number of submissions, fabrication process and report date.
- [Tiny Tapeout shuttle register](https://tinytapeout.com/chips/) identifies MPW7 and marks TT10 as cancelled.
- [XiangShan tapeout documentation](https://docs.xiangshan.cc/zh-cn/latest/tapeout/) records the first-generation processor milestones and operating results.
- [Yuchi Miao’s update](https://x.com/maksyuki/status/1889856202001273007) describes an intention to submit a smaller design. The X oEmbed record was inspected and the handle matched against [the author's profile](https://github.com/maksyuki) and [project contributions](https://github.com/retroSoC/retroSoC/graphs/contributors). The TT10 status comes from the separate shuttle register.

## Further reading

- [AB Open’s history of open silicon](https://abopen.com/news/digital-fossils-a-history-of-free-and-open-source-silicon/) distinguishes the release of the LEON model from the origins of the OpenCores community. [RISC-V International](https://riscv.org/blog/14-years-of-risc-v-a-journey-of-innovation-and-firsts/) dates the design decision separately from its anniversary report.
- The [FOSSi announcement](https://fossi-foundation.org/blog/2020-06-30-skywater-pdk) and [SkyWater’s first shuttle report](https://www.skywatertechnology.com/first-google-sponsored-mpw-shuttle-launched-at-skywater-with-40-open-source-community-submitted-designs/) cover access to process data and manufacturing.
- The [YSYX introduction](https://ysyx.oscc.cc/project/intro.html), [UCAS article](https://news.ucas.ac.cn/kyrw/aecc101ef2054a1d849a1d10f479e5e0.htm) and [ECOS results](https://openecos.com/en/news/20260922_1st_55nm_tapeout_results) document separate stages of teaching and chip testing. The disputed aggregate processor count remains excluded.
- The [IHP pilot](https://tinytapeout.com/news/ihp-pdk-partnership/) and [submission calendar](https://tinytapeout.com/chips/) refer to distinct runs. Dates shown in the calendar are a snapshot.

## Fonts

Manrope by the Manrope Project Authors and IBM Plex Mono by IBM are served locally from the pinned Fontsource packages. Both use the SIL Open Font License 1.1. The [Manrope notice](../site/public/licenses/manrope.txt) and [IBM Plex Mono notice](../site/public/licenses/ibm-plex-mono.txt) accompany the built site.

Chinese text and punctuation use locally hosted web subsets of [LXGW WenKai v1.530](https://github.com/lxgw/LxgwWenKai/releases/tag/v1.530) by LXGW and the Klee Project Authors. The [copyright and SIL OFL 1.1 notice](../site/public/licenses/lxgw-wenkai.txt) includes the additional permission for web-only subsets. The WOFF2 files in `site/src/assets/fonts/` are for web delivery only. Manrope covers Latin text and digits, and IBM Plex Mono covers code.

简繁中文共用霞鹜文楷原版。Regular（400）和 Medium（500）原始文件的 SHA-256 分别为 `2d73eea94ad808999d90c0000c239a84a33b09d4bc6ab6c5b8bbf1eda8a7fc8b` 和 `f4b8a34d1f838fe411540cb7c97b1c384ac9738a876c4104500bc42508b2312a`。本站使用 FontTools 4.60.1 和 Brotli 1.1.0 按页面用字分片，CSS 按需加载。未覆盖的字和加载失败时的文字使用系统字体。

Japanese uses [Klee One](https://github.com/google/fonts/tree/main/ofl/kleeone), copyright 2020 The Klee Project Authors. The locally served Regular (400) and SemiBold (600) subsets include Japanese punctuation, kana and kanji. See the [SIL OFL 1.1 notice](../site/public/licenses/klee-one.txt). ASCII digits and Latin identifiers use Manrope or IBM Plex Mono. Missing glyphs fall back to Japanese system fonts.

## 中文说明

网站使用原创四语摘要和示意图。各项目图标和芯片图仅用于区分案例，不代表官方标志或实际芯片版图。外部文档、帖子、商标和媒体按各自条款使用，原始来源可从网页和 [sources.yaml](../data/sources.yaml) 回查。字体授权文本随静态预览提供。

## 简繁检索与翻译辅助 · Chinese search and editorial support

The offline drafting process and the character pairs in `site/src/lib/chinese-query.ts` used [OpenCC](https://github.com/BYVoid/OpenCC) via [opencc-python-reimplemented 0.1.7](https://github.com/yichen0831/opencc-python) by Yichen Huang. The adapted search mapping is limited to archive characters and edited for ambiguous spellings. See the [Apache 2.0 notice](../site/public/licenses/opencc.txt). The browser uses independent Taiwan Chinese copy.
