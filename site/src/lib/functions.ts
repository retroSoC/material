export const roles = {
  pdk:{zh:'工艺套件', 'zh-tw':'製程套件',en:'PDK', ja: 'PDK'},
  eda:{zh:'设计工具', 'zh-tw':'設計工具',en:'EDA', ja: '設計ツール'},
  ip:{zh:'处理器与 IP', 'zh-tw':'處理器與 IP',en:'Processors & IP', ja: 'プロセッサと IP'},
  soc:{zh:'片上系统', 'zh-tw':'系統單晶片',en:'SoC', ja: 'SoC'},
  shuttle:{zh:'流片平台', 'zh-tw':'投片平台',en:'Shuttles', ja: 'シャトルサービス'},
  analog:{zh:'模拟与混合信号', 'zh-tw':'類比與混合訊號',en:'Analog & mixed-signal', ja: 'アナログ・ミックスドシグナル'},
  hdl:{zh:'硬件描述语言', 'zh-tw':'硬體描述語言',en:'HDL', ja: 'ハードウェア記述言語'},
  ai:{zh:'AI 与芯片设计', 'zh-tw':'AI 與晶片設計',en:'AI + IC', ja: 'AI とチップ設計'},
};
export type Role = keyof typeof roles;
export const roleKeys = Object.keys(roles) as Role[];

export const unclassified='unclassified';
export function roleMatch(available:readonly string[],query:string) {
  if (!query) return true;
  if (query===unclassified) return !available.length;
  return query.split(',').every(s=>available.includes(s));
}

export function roleParams(raw:URLSearchParams) {
  const keys=raw.getAll('role').flatMap(s=>s.split(','));
  if (keys.length===1 && keys[0]===unclassified) return unclassified;
  if (keys.some(key=>!roleKeys.some(role=>role===key))) return 'invalid';
  return [...new Set(keys)].join(',');
}

export function bindFunctions(form:HTMLFormElement) {
  const inputs=[...form.querySelectorAll<HTMLInputElement>('input[name=role]')];
  for(const input of inputs) input.addEventListener('input',()=>{
    if (!input.checked) return;
    for(const other of inputs)
      if (input!==other && (input.value===unclassified || other.value===unclassified)) other.checked=false;
  });
}
