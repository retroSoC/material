// Normalize only comparison keys. Preserve the spelling in the archive and in URLs.
const aliases: Record<string, string> = {
  'ミックスドシグナル':'混合信号', 'アナログ・デジタル混載':'混合信号',
  '相乗リ試作':'共享流片', 'マルチプロジェクトウェハー':'多项目晶圆', 'マルチプロジェクトウェハ':'多项目晶圆',
  '位相同期ループ':'PLL', '位相同期回路':'PLL', 'プロセス設計キット':'PDK',
  'テープアウト': '流片', '集積回路': '集成电路', '半導体': '半导体', 'チップ':'芯片',
  '設計ルールチェック':'DRC', '配置配線':'布局布线', '論理合成':'逻辑综合',
  'ハードウェア記述言語':'硬件描述语言', '命令セットアーキテクチャ':'指令集架构',
  'プロセスデザインキット':'PDK', 'オープンソース':'开源', 'シミュレーション':'仿真',
  'アナログ回路':'模拟电路', 'デジタル回路':'数字电路', 'トランジスタ':'晶体管',
  'タイミング解析':'时序分析', 'ソースコード':'源码', 'プロセッサ':'处理器',
};
const terms = new RegExp(Object.keys(aliases).sort((a,b)=>b.length-a.length).join('|'),'gu');

function katakana(value: string) {
  return value.replace(/[ぁ-ゖ]/gu, c=>String.fromCodePoint(c.codePointAt(0)!+0x60));
}

export function normalizeJapanese(value: string) {
  return katakana(value.normalize('NFKC')).replace(terms, key=>aliases[key]);
}

// Pagefind indexes the source language. Canonicalize loanwords only, keeping
// hiragana in ordinary sentences and avoiding the cross-language alias mapping.
export function fullTextQuery(value: string) {
  return value.normalize('NFKC').replace(/[ぁ-ゖァ-ヺー]+/gu, token => {
    const word = katakana(token);
    return Object.hasOwn(aliases, word) ? word : token;
  });
}

// Some IMEs send the confirmation key after compositionend (legacy code 229).
export function isIMEKey(event: {isComposing: boolean; keyCode: number}) {
  return event.isComposing || event.keyCode === 229;
}
