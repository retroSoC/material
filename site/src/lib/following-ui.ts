import { readOffer } from './follow-links';
import { base, href } from './i18n';
import { advance, emptyUpdates, matches, parseRules, ruleKey, type Baseline, type Item, type Rule } from './follows';

export function startFollowing() {
  const root = document.querySelector<HTMLElement>('#following')!;
  const revision = Number(root.dataset.revision);
  const items: Item[] = JSON.parse(root.dataset.items!);
  const zh = document.documentElement.lang === 'zh';
  const lang = zh ? 'zh' : 'en';
  const key = 'material:' + base + ':following:1';
  const get = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>('#watch-' + name)!;
  const project = get<HTMLSelectElement>('project');
  const topic = get<HTMLSelectElement>('topic');
  const preview = get('preview');
  const offer = readOffer(new URLSearchParams(location.search),
    [...project.options].map(o=>o.value), [...topic.options].map(o=>o.value));
  let invalid=offer===null;
  if (offer) {
    project.value=offer.project;
    topic.value=offer.topic;
  }
  const sync = get('sync');
  const summary = get('summary');
  const file = get<HTMLInputElement>('file');
  const list = get('items');
  let rules: Rule[] = [];
  let baseline: Baseline | undefined;
  let ready = false;
  let visible = 6;
  let changesOnly = false;
  const failure = () => { summary.textContent = zh ? '无法保存，请检查浏览器存储或订阅文件。' :
    'Could not save. Check storage or the subscription file.'; };
  function restore() {
    if (!revision) return;
    const raw = localStorage.getItem(key);
    try {
      const stored = JSON.parse(raw ?? 'null');
      const nextRules = parseRules(stored?.rules ?? []);
      const next = stored?.baseline;
      if (next && (!Number.isSafeInteger(next.revision) || next.revision < 1 ||
        !next.seen || typeof next.seen !== 'object' || Array.isArray(next.seen) ||
        !['added', 'corrected', 'withdrawn'].every((k) =>
          Array.isArray(next.updates?.[k]) && next.updates[k].every((id: unknown) => typeof id === 'string'))))
        throw new Error('Invalid local state');
      rules = nextRules;
      baseline = next;
    } catch {
      // Leave the stored value untouched until the reader explicitly saves again.
      rules = [];
      baseline = undefined;
    }
  }
  function save(next: Rule[], nextBaseline?: Baseline) {
    if (revision) {
      if (next.length) localStorage.setItem(key, JSON.stringify({ rules: next, baseline: nextBaseline }));
      else localStorage.removeItem(key);
    }
    rules = next;
    baseline = nextBaseline;
  }
  function change(next: Rule[]) {
    if (!ready && next.length) return;
    try {
      const parsed = parseRules(next);
      const current = baseline?.updates;
      const nextBaseline = advance(undefined, revision, items, parsed);
      if (current) {
        for (const k of ['added','corrected'] as const)
          nextBaseline.updates[k] = current[k].filter((id) => Object.hasOwn(nextBaseline.seen, id));
        nextBaseline.updates.withdrawn = current.withdrawn;
      }
      save(parsed, parsed.length ? nextBaseline : undefined);
      visible = 6;
      draw();
    } catch { failure(); }
  }
  function label(select: HTMLSelectElement, value: string) {
    return [...select.options].find((o) => o.value === value)?.text ?? value;
  }
  function showPreview() {
    const rule = {project:project.value,topic:topic.value};
    preview.hidden=!invalid && !rule.project && !rule.topic;
    if (invalid) preview.textContent = zh?'链接中的组合无效或已撤回。请重新选择。':
      'This selection is invalid or withdrawn. Choose again.';
    else if (!ready) preview.textContent=zh?'等待核对版本。':'Waiting for edition verification.';
    else if (!preview.hidden) {
      const scope=[rule.project && label(project,rule.project),rule.topic && label(topic,rule.topic)].filter(Boolean).join(' · ');
      const count=items.filter(i=>matches(i,[rule])).length;
      const saved=rules.some(r=>ruleKey(r)===ruleKey(rule));
      preview.textContent=zh ? scope+' · '+count+' 条动态。'+(saved?'已关注。':'点击“添加关注”后生效。') :
        scope+' · '+count+(count===1?' story. ':' stories. ')+(saved?'Already following.':'Choose Follow to save.');
    }
    root.querySelector<HTMLButtonElement>('button.save')!.disabled = !ready || invalid;
  }
  for (const input of [project,topic]) input.addEventListener('change',()=>{
    invalid=false;
    showPreview();
    const url=new URL(location.href);
    url.search='';
    if (project.value) url.searchParams.set('project',project.value);
    if (topic.value) url.searchParams.set('topic',topic.value);
    url.hash='following';
    history.replaceState(null,'',url);
    window.dispatchEvent(new Event('archivechange'));
  });
  function draw() {
    get('rules').replaceChildren();
    for (const r of rules) {
      const button = document.createElement('button');
      const title = [r.project && label(project,r.project), r.topic && label(topic,r.topic)].filter(Boolean).join(' · ');
      button.textContent = title + '  ×';
      button.ariaLabel = (zh ? '移除 ' : 'Remove ') + title;
      button.disabled = !ready;
      button.onclick = () => change(rules.filter((x) => ruleKey(x) !== ruleKey(r)));
      get('rules').append(button);
    }
    showPreview();
    get<HTMLButtonElement>('import').disabled = !ready;
    for (const id of ['export','clear']) get<HTMLButtonElement>(id).disabled = !rules.length;
    list.replaceChildren();
    const updates = baseline?.updates ?? emptyUpdates();
    const changes = new Map([...updates.added.map((id) => [id,zh?'新增':'New'] as const),
      ...updates.corrected.map((id) => [id,zh?'更正':'Updated'] as const)]);
    const count = changes.size + updates.withdrawn.length;
    get('read').hidden = !ready || !count;
    get('changes').hidden = !ready || !count;
    if (!count) changesOnly = false;
    get('changes').setAttribute('aria-pressed', String(changesOnly));
    const rows = ready ? items.filter((i) => matches(i,rules) && (!changesOnly || changes.has(i.id)))
      .sort((a,b) => Number(changes.has(b.id)) - Number(changes.has(a.id))) : [];
    summary.textContent = !rules.length ? (zh?'尚未添加关注':'No subscriptions yet') :
      !ready ? (zh?'暂不展示未核验的内容':'Waiting for a verified edition') :
      zh ? rows.length + ' 条动态 · ' + count + ' 条变更' : rows.length + (rows.length === 1 ? ' story · ' : ' stories · ') +
      count + (count === 1 ? ' change' : ' changes');
    const line = (tag: string) => {
      const li = document.createElement('li');
      const s = document.createElement('span');
      s.textContent = tag;
      li.append(s);
      list.append(li);
      return li;
    };
    if (ready) for (const id of updates.withdrawn) line(zh?'已撤回':'Withdrawn').append(String(id));
    for (const row of rows.slice(0, visible)) {
      const link = document.createElement('a');
      link.href = href(lang, row.path + '/' + row.id);
      link.textContent = row.title;
      const li = line(changes.get(row.id) ?? row.date);
      li.append(link);
      if (updates.corrected.includes(row.id)) {
        const check = document.createElement('a');
        check.href = link.href + '#correction';
        check.textContent = zh ? '核对来源' : 'Review source';
        check.className = 'watch-review';
        li.append(check);
      }
    }
    get('more').hidden = visible >= rows.length;
  }
  let attempt = 0;
  async function refresh() {
    const token = ++attempt;
    ready = false;
    try {
      restore();
      draw();
      if (revision) {
        const res = await fetch(base + '/api/v1/editions.json', {cache:'no-store',signal:AbortSignal.timeout(8000)});
        if (!res.ok) throw new Error('No edition');
        const current = await res.json();
        if (token !== attempt) return;
        if (current.schemaVersion !== 1 || current.revision !== revision ||
            current.available?.length !== 1 || current.available[0] !== revision) throw new Error('Stale');
        restore();
        if (rules.length) save(rules, advance(baseline, revision, items, rules));
      }
      ready = true;
      sync.textContent = revision ? (zh?'已核对 · v':'Verified · v') + revision :
        (zh?'预览 · 不保存':'Preview · not saved');
    } catch {
      if (token !== attempt) return;
      ready = false;
      sync.textContent = (zh?'离线或版本不符 · 上次同步 ':'Offline or stale · last sync ') +
        (baseline?.revision ? 'v' + baseline.revision : '—');
    }
    draw();
  }
  get('form').onsubmit = (e) => {
    e.preventDefault();
    if (invalid || !ready) return;
    const rule = { project: project.value, topic: topic.value };
    if (!rule.project && !rule.topic) {
      summary.textContent = zh?'请选择项目或技术分类。':'Choose a project or topic.';
      return;
    }
    if (rules.some((r) => ruleKey(r) === ruleKey(rule))) {
      summary.textContent = zh?'已关注这个组合。':'Already following this selection.';
      return;
    }
    if (!rule.project || !rule.topic) {
      const feeds = document.querySelector<HTMLSelectElement>('#channel')!;
      const path = href(lang, 'feeds/' + (rule.project ? 'project/' + rule.project : 'topic/' + rule.topic));
      if ([...feeds.options].some((o) => o.value === path)) {
        feeds.value = path;
        feeds.dispatchEvent(new Event('change'));
      }
    }
    change([...rules, rule]);
  };
  get('more').onclick = () => { visible += 10; draw(); };
  get('changes').onclick = () => { changesOnly = !changesOnly; visible = 6; draw(); };
  get('read').onclick = () => {
    if (baseline && ready) try { save(rules, {...baseline, updates: emptyUpdates()}); draw(); } catch { failure(); }
  };
  get('clear').onclick = () => {
    if (confirm(zh?'清空此浏览器中的全部关注？':'Clear all subscriptions in this browser?')) change([]);
  };
  get('export').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({version:1,rules})], {type:'application/json'}));
    a.download = 'material-following.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  get('import').onclick = () => file.click();
  file.onchange = async () => {
    try {
      const selected = file.files?.[0];
      if (!selected || selected.size > 32000) throw new Error();
      const data = JSON.parse(await selected.text());
      if (data.version !== 1 || !Array.isArray(data.rules)) throw new Error();
      change([...rules, ...parseRules(data.rules)]);
    } catch { failure(); } finally { file.value = ''; }
  };
  window.addEventListener('pageshow', (e) => { if (e.persisted) void refresh(); });
  window.addEventListener('storage', (e) => { if (e.key === key || !e.key) void refresh(); });
  window.addEventListener('online', refresh);
  window.addEventListener('offline', refresh);
  void refresh();
}
