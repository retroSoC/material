import type { Language } from '../../../schemas/archive';
import { publicRevision } from '../lib/edition';
import '../styles/trace.css';

export default function Trace({ids,lang}:{ids:string[];lang:Language}) {
  const zh=lang !== 'en';
  return <details className="trace interactive" data-trace={ids.join(',')} data-revision={publicRevision} data-pagefind-ignore="">
    <summary>{lang === 'zh-tw' ? '證據與版本變化' : lang === 'zh' ? '证据与版本变化' : 'Evidence and changes'}
      <small>{publicRevision?'v'+publicRevision:zh?'草稿':'Draft'}</small>
    </summary>
    <div aria-live="polite" className="trace-body"></div>
  </details>;
}
