// Match complete predicates before ranking. Reuse the same evidence checks for
// every language, without stripping a qualifier or inventing an answer.
const patterns: [RegExp, string][] = [
  [/^(tt[a-z0-9]+)\s*の\s*(\d+)\s*件と\s*(\d+)\s*件は[、,]?\s*それぞれ何を数えたものですか$/i,'Why does $1 list both $2 and $3'],
  [/^(tt[a-z0-9]+)\s*(?:の|への)\s*応募(?:件数|数)(?:は|を教えてください)$/i,'How many submissions for $1'],
  [/^(tt[a-z0-9]+)\s*(?:の|に)?\s*(?:応募件数|応募数|応募した(?:設計|プロジェクト)数|応募された(?:設計|プロジェクト)|投稿数|提出件数|提出された設計)(?:は|が)?(?:何件|いくつ|何個)(?:ですか|でしたか|ありますか|ありましたか)?$/i, 'How many submissions for $1'],
  [/^(tt[a-z0-9]+)\s*(?:には|に|の)\s*(?:何件|いくつ)(?:の設計|のプロジェクト)?(?:が|の)?(?:応募|提出)(?:がありましたか|があった|されましたか|された)$/i,'How many submissions for $1'],
  [/^(tt[a-z0-9]+)\s*の\s*(\d+)\s*件?\s*と\s*(\d+)\s*件?\s*の違い(?:は何ですか|は|を教えてください)?$/i, 'Why does $1 list both $2 and $3'],
  [/^(tt[a-z0-9]+)\s*の応募(?:件)?数と(?:製造に回した設計数|製造用に提出した設計数|製造用レイアウトに含まれる設計数)の違いは(?:何ですか)?$/i, 'How do $1 submissions differ from designs sent for fabrication'],
  [/^(tt[a-z0-9]+)\s*と\s*(tt[a-z0-9]+)\s*の応募(?:件)?数(?:を比較してください|を比較|は)$/i, 'Compare submissions for $1 and $2'],
  [/^(tt[a-z0-9]+)\s*と\s*(tt[a-z0-9]+)\s*の(?:プロセス|製造プロセス|PDK)(?:の違いは|を比較してください|を比較)$/i, 'Compare processes for $1 and $2'],
  [/^(tt[a-z0-9]+)\s*(?:が|で|に|の)?\s*(?:採用した|使った|使用した|使用された)?\s*(?:製造プロセス|プロセス(?:ノード)?|PDK)\s*(?:は何ですか|はどれですか|は|を教えてください)$/i, 'Which process did $1 use'],
  [/^(tt[a-z0-9]+)\s*の(?:応募|募集)(?:は)?いつ再開(?:されますか|しますか|ですか)$/i,'When will $1 reopen'],
  [/^(tt[a-z0-9]+)\s*はいつ(?:中止|キャンセル)(?:されましたか|になりましたか|された)$/i,'When was $1 cancelled'],
  [/^(tt[a-z0-9]+)\s*の(?:状況|ステータス)は(?:どうなっていますか|何ですか)?$/i,'$1 status'],
  [/^(tt[a-z0-9]+)\s*は(?:実際に)?テープアウト(?:しましたか|されましたか)$/i,'Did $1 tape out'],
  [/^(tt[a-z0-9]+)\s*の(?:募集|応募|提出)?(?:締切|締め切り)(?:日)?(?:はいつですか|はいつ|は|を教えてください)$/i,'When did $1 close'],
  [/^(tt[a-z0-9]+)\s*の(?:募集|応募受付)はいつ(?:始まりましたか|開始されましたか)$/i,'When did $1 open for submissions'],
  [/^(tt[a-z0-9]+)\s*の(?:記事|報道)の?公開日は(?:いつですか)?$/i,'$1 report date'],
  [/^(tt[a-z0-9]+)\s*の(?:試作)?チップ(?:は|が)いつ届(?:きましたか|いた)$/i, 'When did $1 chips arrive'],
  [/^(tt[a-z0-9]+)\s*の(?:試作)?チップの受領(?:記録|を示す根拠)はありますか$/i,'Is there evidence of $1 chip arrival'],
  [/^(tt[a-z0-9]+)\s*の(?:全て|すべて)の(?:チップ|設計)は(?:納品|出荷)されましたか$/i,'Was all of $1 delivered'],
  [/^([a-z][a-z0-9-]+)\s*の(?:場所|所在地|位置情報|地理情報)(?:は(?:どこですか)?)?$/i,'Locations for $1'],
  [/^([a-z][a-z0-9-]+)\s*の(?:機関|所属機関)(?:は(?:どこですか)?)?$/i,'Institution $1'],
  [/^([a-z][a-z0-9-]+)\s*の予定会場(?:は(?:どこですか)?)?$/i,'Planned venue $1'],
  [/^([a-z][a-z0-9-]+)\s*の(?:開催地|会場)(?:は(?:どこですか)?)?$/i,'Venue $1'],
  [/^([a-z][a-z0-9-]+)\s*の製造地(?:は(?:どこですか)?)?$/i,'Fabrication site $1'],
  [/^([a-z][a-z0-9]*)\s*(?:が対応する|で利用できる|の対応)\s*PDK\s*は(?:何ですか|どれですか)?$/i,'Which PDKs does $1 support'],
  [/^([a-z][a-z0-9]*)\s*の(?:対応)?ツールは(?:何ですか)?$/i,'Which tools are listed for $1'],
  [/^([a-z0-9.+-]+)\s*と\s*([a-z0-9.+-]+)\s*(?:の両方|を併用)?(?:を使った|を使用した|している)(?:設計例|事例|プロジェクト)は(?:何ですか|どれですか)?$/i,'Which cases use both $1 and $2'],
  [/^([a-z0-9.+-]+)\s*を(?:使った|使用した)(?:設計例|事例|プロジェクト)は(?:どれですか)?$/i,'Which cases use $1'],
  [/^([a-z0-9.+-]+)\s*を実装した(?:設計例|事例|プロジェクト)は(?:どれですか)?$/i,'Which cases implement $1'],
  [/^(rtl|isa|verification|tools|pdk|gds)\s*の一部(?:だけ)?を公開しているプロジェクトは(?:どれですか)?$/i,'Which projects have partially open $1'],
  [/^(rtl|isa|verification|tools|pdk|gds)\s*を公開しているプロジェクトは(?:どれですか)?$/i,'Which projects have open $1'],
  [/^(.+?)\s*の\s*(rtl|isa|verification|tools|pdk|gds)\s*は公開されていますか$/i,'Is $1 $2 open'],
  [/^(.+?)\s*の(?:チップ|試作)の進捗は(?:どうですか)?$/i,'Silicon stage of $1'],
  [/^([a-z0-9.+-]+)\s*と\s*([a-z0-9.+-]+)\s*を比較(?:してください)?$/i,'Compare projects $1 and $2'],
  [/^(.+?)\s*の(?:テープアウト|設計提出)と(?:チップ|試作チップ)の受領は(?:それぞれ)?いつですか$/i,'When did $1 tape out and when did the chips return'],
  [/^(.+?)\s*(?:は|が)いつテープアウト(?:しましたか|されましたか|した)$/i,'When did $1 tape out'],
  [/^(.+?)\s*のテープアウト(?:日)?は(?:いつですか|いつ)?$/i,'When did $1 tape out'],
  [/^(.+?)\s*の(?:試作)?チップはいつ届きましたか$/i,'When did $1 chips return'],
  [/^(.+?)\s*に関連する(?:出来事|イベント)は何件(?:ありますか|ですか)?$/i,'How many events involve $1'],
  [/^(.+?)\s*の(?:時系列|年表)(?:を教えてください|は)?$/i,'$1 timeline'],
  [/^v?(\d+)\s*(?:版)?と\s*v?(\d+)\s*(?:版)?の(?:違い|差分|変更点)は(?:何ですか)?$/i,'Compare editions $1 and $2'],
  [/^(.+?)\s*(?:とは(?:何ですか|どういう意味ですか)?|って何ですか|について教えてください)$/i,'What is $1'],
];

export function japaneseIntent(input:string) {
  const q=input.normalize('NFKC').trim().replace(/[?。！!]+$/u,'').trim();
  if (!/[ぁ-ヿ]/u.test(q)) return input;
  for (const [pattern,target] of patterns) if(pattern.test(q)) return q.replace(pattern,target);
  return input;
}
