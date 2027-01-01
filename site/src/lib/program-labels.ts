import type { Language, EventDetail } from '../../../schemas/archive';

const words = (zh:string, tw:string, en:string, ja:string) => ({zh,'zh-tw':tw,en,ja});
export const labels = {
  directory: words('事件条目','事件條目','Event entries','イベントの項目'),
  agenda: words('会议议程','會議議程','Program','プログラム'),
  back: words('返回所属事件','返回所屬事件','Back to event','イベントに戻る'),
  detail: words('相关条目','相關條目','Related entries','関連項目'),
  records: words('相关事件条目','相關事件條目','Related event entries','関連するイベントの項目'),
  copy: words('复制链接','複製連結','Copy link','リンクをコピー'),
  technical: words('技术要点','技術重點','Technical notes','技術の要点'),
  resources: words('原始资料','原始資料','Materials','資料'),
  evidence: words('来源与依据','來源與依據','Sources & evidence','出典と根拠'),
  source: words('查看来源','檢視來源','View source','出典を見る'),
  draft: words('本地预览 · 待编辑审核','本機預覽 · 待編輯審核','Local preview · Pending review','ローカルプレビュー・未審査'),
  pending: words('身份待核','身分待查','Identity unconfirmed','本人未確認'),
  names: words('同名与署名','同名與署名','Names & credits','同名と表記の確認'),
  unlinked: words('以下署名按原文列出，身份待核。','以下依原文列出署名，身分待查。','These original credits have no confirmed identity yet.','以下は本人の特定に至っていない原文の表記です。'),
  confirmed: words('已确认身份','已確認身分','Confirmed identities','確認済みの人物・団体'),
  context: words('相关事件','相關事件','Related events','関連する出来事'),
  inside: words('专场议程','專場議程','Session program','セッション内の発表'),
  catalogue: words('录像目录','錄影目錄','Recording metadata','録画情報'),
  listedOnly: words('已列出 · 未核验','已列出 · 未查核','Listed · Not checked','掲載・未確認'),
  reachable: words('页面可访问','頁面可連線','Page reachable','ページ応答あり'),
  unavailable: words('链接失效','連結失效','Link unavailable','リンク切れ'),
  unknown: words('访问状态未确认','存取狀態未確認','Access unconfirmed','接続未確認'),
  noPlayback: words('已核对录像目录，未验证播放。','已查核錄影目錄，未確認播放。','Catalog metadata checked. Playback not tested.','録画目録を照合済み。再生は未確認。'),
  gap: words('资料待补','資料待補','Materials pending','資料未確認'),
  notes: words('据议程记录，实际举办情况待核。','依議程收錄，實際舉辦情形待查。','Listed in the program. Delivery has not been verified.','プログラム掲載。実施の有無は未確認です。'),
  year: words('年份','年份','Year','年'),
  edition: words('所属事件','所屬事件','Event','イベント'),
  person: words('人物','人物','Person','人物'),
  org: words('机构','機構','Affiliation','所属'),
  project: words('项目或工具','專案或工具','Project or tool','プロジェクト・ツール'),
  resource: words('资料类型','資料類型','Resource','資料の種類'),
  topic: words('技术关键词','技術關鍵字','Technology','技術用語'),
  query: words('搜索题名、署名或摘要','搜尋標題、署名或摘要','Search titles, names or abstracts','題名・名前・概要から検索'),
  clear: words('清空筛选','清除篩選','Reset filters','条件をクリア'),
  all: words('全部','全部','All','すべて'),
  title: words('题名','標題','Title','題名'),
  summary: words('摘要','摘要','Abstract','概要'),
  matched: words('匹配','符合','Matched','一致'),
  next: words('下一页','下一頁','Next','次へ'),
  previous: words('上一页','上一頁','Previous','前へ'),
  retry: words('重试','重試','Retry','再試行'),
  loading: words('正在检索…','搜尋中…','Searching…','検索中…'),
  failed: words('部分索引未能加载，结果可能不完整。','部分索引無法載入，結果可能不完整。','Some indexes could not be loaded. Results may be incomplete.','一部の索引を取得できませんでした。結果に漏れがある可能性があります。'),
  noHits: words('没有符合条件的条目。','沒有符合條件的條目。','No matching entries.','一致する項目はありません。'),
};
export const kinds = {
  talk:words('报告','報告','Talk','講演'),lightning:words('闪电报告','閃電演講','Lightning talk','ライトニングトーク'),
  keynote:words('主题演讲','主題演講','Keynote','基調講演'),panel:words('圆桌','座談','Panel','パネル討論'),
  tutorial:words('教程','教學','Tutorial','チュートリアル'),workshop:words('工作坊','工作坊','Workshop','ワークショップ'),
  opening:words('开场','開場','Opening','開会'),discussion:words('讨论','討論','Discussion','討論'),
  closing:words('闭幕','閉幕','Closing','閉会'),design:words('设计','設計','Design','設計'),
  statistics:words('统计','統計','Statistics','統計'),experiment:words('实验','實驗','Lab','実習'),
  entry:words('参赛作品','參賽作品','Submission','応募作品'),release:words('版本','版本','Release','リリース'),
  lesson:words('课程','課程','Lesson','授業'),publication:words('论文','論文','Publication','論文'),
} satisfies Record<EventDetail['kind'],Record<Language,string>>;
export const statuses = {
  catalogued:words('仅见于目录','僅見於目錄','Catalog entry only','目録掲載のみ'),
  listed:words('列入议程','列入議程','Scheduled','掲載済み'), tentative:words('暂定','暫定','Tentative','暫定'),
  absent:words('缺席','缺席','Absent','欠席'), cancelled:words('已取消','已取消','Cancelled','中止'),
  confirmed:words('已确认','已確認','Confirmed','確認済み'),
};
export const units = {
  submissions:words('投稿数','投稿數','Submissions','応募件数'),
  teams:words('入选团队','入選團隊','Selected teams','選出チーム数'),
  seats:words('流片名额','投片名額','Shuttle seats','試作枠'),
};
export const roles = {
  speaker:words('讲者','講者','Speaker','登壇者'), moderator:words('主持人','主持人','Moderator','司会'),
  teacher:words('教师','教師','Teacher','講師'), author:words('作者','作者','Author','著者'),
  designer:words('设计者','設計者','Designer','設計者'),organizer:words('组织者','主辦人','Organizer','主催者'),
};
export const relations = {
  supports:words('版本支持','版本支援','Supported in this release','この版で対応'),
  mentions:words('提及','提及','Mentioned','言及'), integrates:words('采用','採用','Integrates','搭載'),
  about:words('主题','主題','Subject','主題'), uses:words('使用','使用','Uses','使用'),
  implements:words('实现','實作','Implements','実装'), 'hosted-by':words('主办','主辦','Host','主催'),
  'affiliated-with':labels.org,
};
export const materials = {
  slides:words('幻灯片','投影片','Slides','スライド'),video:words('录像','錄影','Video','動画'),
  code:words('源代码','原始碼','Source code','ソースコード'), paper:words('论文','論文','Paper','論文'),
  documentation:words('文档','文件','Documentation','ドキュメント'),
};
export const countText = (count:number,lang:Language) => words(count+' 条记录',count+' 筆紀錄',
  count===1?'1 entry':count+' entries',count+'件')[lang];
