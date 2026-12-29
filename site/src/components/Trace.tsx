import type { Language } from '../../../schemas/archive';
import { publicRevision } from '../lib/edition';
import '../styles/trace.css';

export default function Trace({ids,lang}:{ids:string[];lang:Language}) {
  return <details className="trace interactive" data-trace={ids.join(',')} data-revision={publicRevision} data-pagefind-ignore="">
    <summary>{({ zh: '证据与版本变化', 'zh-tw': '證據與版本變化', en: 'Evidence and changes', ja: '根拠資料と変更履歴' })[lang]}
      <small>{publicRevision?'v'+publicRevision:({ zh: '草稿', 'zh-tw': '草稿', en: 'Draft', ja: '下書き' })[lang]}</small>
    </summary>
    <div aria-live="polite" className="trace-body"></div>
  </details>;
}
