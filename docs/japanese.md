# 日文与四语发布

四语预览在已有三语路径旁增加 `ja/`。例如 `/material/ja/tapeouts/tt02/`。直接打开链接时尊重 URL，根入口依次采用手动偏好、浏览器列表中第一个可用语言、英文。日语匹配 ja 和 ja-JP，中文沿用文字优先、港台澳默认繁中的规则。问答输出语言仅作用于本题。

## 日文校对

每个本地化字段独立维护 `ja`，百科另存 `content/wiki/<id>/ja.md`。按[编辑流程](editorial.md)生成工作单，例如 `pnpm editorial translate tt01-on-mpw7 ja`。档案和新闻用常体，操作、提示和问答用敬体。保留正式名称、型号、引用和署名的原文。AI 维护[四语词表](../editorial/glossary.yaml)，词义变动后核对命中的正文、检索别名与界面文案，并重查受影响批次。

|语境|日文用法与理由|
|---|---|
|MPW|[相乗り](https://www.si-cons.co.jp/service/mpw)指多项设计共用一次制造。根据原文区分試作、シャトル和募集。|
|投稿与制造|区分応募、[設計データの提出](https://www.vdec.u-tokyo.ac.jp/CHIP/chipservice.html)、[テープアウト](https://www.aist-solutions.co.jp/news/release20260513-01/)及製造完了。TT02 的 165 件为投稿，164 件为送制版图所含设计。retroSoC 对后来取消的 TT10 仅表达投稿意向。|
|验证|区分シミュレーション与[実測](https://www.aist.go.jp/aist_j/press_release/pr2022/pr20220322/pr20220322.html)。报告单个样片时保留样片范围、条件、单位及归因，不能外推整批。|

### 术语的适用范围

词表中的中英文原文和别名提供检索入口，日文表述按以下语境选用。外部链接仅说明日文术语用法，档案中的事实仍由每条记录自己的来源支持。

|语境与参考|采用规则|
|---|---|
|[项目与别名](../data/entities.yaml)|香山、雁栖湖、一生一芯、Tiny Tapeout 01、retroSoC 和 ICsprout 保留正式写法。项目名、团队名与关联机构分开，避免把发布机构当作芯片名。|
|[PDK 与工具](../data/profiles.yaml)|工艺包用プロセスデザインキット（PDK），仅在开源性有依据时加オープンな。物理設計涵盖设计活动，物理実装用于实现流程。配置配線包括布局和布线，詳細配置只指其中的具体步骤。レイアウトエディタ与設計ルールチェック（DRC）分别指工具和检查。|
|[顺序逻辑](https://toshiba.semicon-storage.com/jp/semiconductor/knowledge/e-learning/cmos-logic-basics.html)|区分フリップフロップ和ラッチ，核对边沿触发和电平敏感的差别。三重化仅表明冗余结构，不能据此声称已通过辐射试验。|
|[PLL](https://www.analog.com/jp/resources/analog-dialogue/articles/design-debug-a-pll-circuit.html) 与 [ADC/DAC](https://www.analog.com/jp/resources/technical-articles/types-of-adcs-and-dacs.html)|位相同期ループ可附 PLL，位相雑音保留偏移频率和测量单位。信号対雑音・歪み比对应 SINAD，包含失真，不能简写为 SNR。|
|[项目披露](../data/events.yaml)与[批次](../data/tapeouts.yaml)|ソースコード指源码，オープンソース要核对具体层级和许可。ベアダイ限定未封装裸片。試作チップの受領仅表示收货，実チップでの検証另需验证证据。応募予定、提出済み、中止、未確認均须保留事件时态。机构所在地沿用機関の所在地，避免误写成制造地。|

## 本地字体

日文使用 [Klee One](https://github.com/google/fonts/tree/main/ofl/kleeone) 的 400 与 600，英文、数字与代码保留原字族。取自 Google Fonts 的原文件 SHA-256 如下。采用 [SIL OFL 1.1](../site/public/licenses/klee-one.txt)，原许可未指定保留名称。分片在站内提供，加载失败时由系统字体补齐。

|原件|SHA-256|
|---|---|
|KleeOne-Regular.ttf|bf4063f030cc2ae6adf0a11424a1888e5c0eb4438f1f6d02f52294af868e9b3a|
|KleeOne-SemiBold.ttf|b031ec426c23ca1143ef1f7d58bee7a79efe119ed654152f121c922202b303fd|
|OFL.txt|e376b0df8e8a2345a9533db6f0a5333a1107975569ad9d1973a7ee557161ca38|

增补字形时从站内日文语料和界面提取码位，使用 fontTools 按字频分片输出 WOFF2。核对每片 cmap 与 `site/src/styles/klee.css` 的 unicode-range，保留原许可。复测正文、语言菜单、跨语言回答、无字体回退和窄屏换行。

## v1 客户端迁移

|范围|切换前准备|
|---|---|
|双语 v1–97、三语 v98–105|按原格式回放，只接受对应语言。保留历史签核与原始摘要。|
|四语 JSON、JSONL、CSV|支持 `quadrilingual` 及有序语言列表 `zh, zh-tw, en, ja`。新增日文字段，按列名读取。见[数据集](dataset.md)。|
|订阅、增量与搜索|按版本重建缓存，保留原有 ID、已读状态与订阅规则。仅添加语言不产生内容更正。后续日文实质修订进入增量。|
|CLI、MCP|在新版使用 `ja`，按[知识服务](knowledge.md)固定版本和清单摘要，拒绝混包。|

### 问答读取成本

按[项目证据服务的首次读取口径](phase10-projects.md)，v105 的未压缩数据为 1,481,319 字节，日文首发的隔离演练约 1.91 MB，超过原三语阶段的 1.5 MB 优化目标。正式签核时间和版本摘要会影响精确字节数。客户端仍核对完整版本，切勿以取消证据校验换取更小的读取量。问答按档案中的专名和别名检索，通用词有时会指向具体实例，例如以 PDK 检索时可能返回 SKY130。

## 验证与上线

运行 `pnpm validate`、`pnpm check`。在正式复核前，仅在本地用 `pnpm release:rehearse:quadrilingual --screenshots` 对隔离副本模拟签核，结果在 `.cache/ja/rehearsal.json`。模拟记录不可用于正式检查、打包或部署。

按[工程交付规范](delivery.md)单独确认治理设置。首发须重新核对最新基线、各批次原文、译文、来源和界面，取得当次授权后同步签核。正式检查通过后按[部署说明](pages.md)核对同次运行的审核包与 11 项线上样本，再验收交互。严重问题发生时暂停后续合并和清理，先检查旧版是否包含已撤回内容，再决定恢复历史包或发布修正版。
