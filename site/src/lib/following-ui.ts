import { datasetLanguages } from './record-keys';
import { languageFromTag } from './i18n';
import { scopes, type Scope } from './subjects';
import { followRequest } from './follow-links';
import { base, href } from './i18n';
import { caseCount, advance, emptyUpdates, matches, parseRules, ruleKey, type Baseline, type Item, type Rule } from './follows';

export function startFollowing() {
  const root = document.querySelector<HTMLElement>('#following')!;
  const revision = Number(root.dataset.revision);
  const items: Item[] = JSON.parse(root.dataset.items!);
  const lang = languageFromTag(document.documentElement.lang);
  const zh = lang !== 'en';
  const key = 'material:' + base + ':following:1';
  const get = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>('#watch-' + name)!;
  const project = get<HTMLSelectElement>('project');
  const topic = get<HTMLSelectElement>('topic');
  const region=get<HTMLSelectElement>('region');
  const placeRole=get<HTMLSelectElement>('place-role');
  const preview = get('preview');
  const mode=get<HTMLSelectElement>('mode');
  const entity=get<HTMLSelectElement>('entity');
  const scope=get<HTMLSelectElement>('scope');
  const targets=[...get('uses').querySelectorAll<HTMLInputElement>('input')];
  const values=(s:HTMLSelectElement)=>[...s.options].map(o=>o.value).filter(Boolean);
  const available=(rule:Rule)=>'region' in rule ?
      values(region).includes(rule.region)&&items.some(item=>matches(item,[rule])) :
    'uses' in rule ?
      rule.uses.every(id=>targets.some(t=>t.value===id)) && caseCount(items,rule.uses)>0 :
    'entity' in rule ? values(entity).includes(rule.entity) :
      (!rule.project||values(project).includes(rule.project)) && (!rule.topic||values(topic).includes(rule.topic));
  const offer=followRequest(new URLSearchParams(location.search),values(project),values(topic),values(entity),targets.map(t=>t.value),values(region));
  let invalid=offer===null;
  if (offer && 'uses' in offer) {
    mode.value='uses';
    targets.forEach(t=>t.checked=offer.uses.includes(t.value));
  } else if(offer && 'region' in offer) {
    mode.value='region';region.value=offer.region;placeRole.value=offer.placeRole;
  } else if (offer && 'entity' in offer) {
    mode.value='entity';
    entity.value=offer.entity;
    scope.value=offer.scope;
  } else if (offer) {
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
  const failure = () => { summary.textContent = lang === 'zh-tw' ? '無法儲存，請檢查瀏覽器儲存或訂閱檔案。' : lang === 'zh' ? '无法保存，请检查浏览器存储或订阅文件。' : 'Could not save. Check storage or the subscription file.'; };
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
  function selected():Rule|null {
    if(mode.value==='region')return region.value?{region:region.value,placeRole:placeRole.value}:null;
    if (mode.value==='uses') {
      const uses=targets.filter(t=>t.checked).map(t=>t.value);
      return uses.length ? {uses} : null;
    }
    if (mode.value==='entity') {
      if (!entity.value || !scopes.some(s=>s===scope.value)) return null;
      return {entity:entity.value,scope:scope.value as Scope};
    }
    return project.value||topic.value ? {project:project.value,topic:topic.value} : null;
  }
  function describe(rule:Rule) {
    if ('region' in rule) return label(region,rule.region)+' · '+label(placeRole,rule.placeRole);
    if ('entity' in rule) return label(entity,rule.entity)+' · '+label(scope,rule.scope);
    if ('uses' in rule) return rule.uses.map(id=>targets.find(t=>t.value===id)?.parentElement?.textContent?.trim()||id).join(' + ');
    return [rule.project&&label(project,rule.project),rule.topic&&label(topic,rule.topic)].filter(Boolean).join(' · ');
  }
  function showPreview() {
    const rule=selected();
    for(const el of [project,topic]) el.parentElement!.hidden=mode.value!=='legacy';
    for(const el of [region,placeRole]) el.parentElement!.hidden=mode.value!=='region';
    for(const el of [entity,scope]) el.parentElement!.hidden=mode.value!=='entity';
    get('uses').hidden=mode.value!=='uses';
    const samples=get('samples');
    samples.replaceChildren();
    preview.hidden=!invalid && !rule;
    if (invalid) preview.textContent = lang === 'zh-tw' ? '連結中的組合無效或已撤回。請重新選擇。' : lang === 'zh' ? '链接中的组合无效或已撤回。请重新选择。' : 'This selection is invalid or withdrawn. Choose again.';
    else if (!ready) preview.textContent=lang === 'zh-tw' ? '等待核對版本。' : lang === 'zh' ? '等待核对版本。' : 'Waiting for edition verification.';
    else if (rule && !available(rule)) preview.textContent=lang === 'zh-tw' ? '該組合沒有有效的直接案例，無法儲存。' : lang === 'zh' ? '该组合没有有效的直接案例，无法保存。' : 'No documented matching case. Adjust the selection to save.';
    else if (rule) {
      const rows=items.filter(i=>matches(i,[rule]));
      const count=rows.length;
      const cases='uses' in rule ? caseCount(items,rule.uses) : null;
      const scope=describe(rule)+(cases===null?'':' · '+cases+(zh?(lang === 'zh-tw' ? ' 個案例' : ' 个案例'):cases===1?' case':' cases'));
      for (const row of rows.slice(0,2)){
        const example=document.createElement('a');
        example.href=href(lang,row.path+'/'+row.id);
        const byline=document.createElement('small');
        const type=row.path==='news'?(lang === 'zh-tw' ? '報導' : lang === 'zh' ? '报道' : 'Report'):(zh?'事件':'Event');
        byline.textContent=(row.date || (lang === 'zh-tw' ? '未標日期' : lang === 'zh' ? '未标日期' : 'Undated'))+'　/　'+type;
        example.append(byline,row.title);
        samples.append(example);
      }
      const saved=rules.some(r=>ruleKey(r)===ruleKey(rule));
      preview.textContent=zh ? scope+' · '+count+(lang === 'zh-tw' ? ' 則動態。' : ' 条动态。')+(saved?(lang === 'zh-tw' ? '已追蹤。' : '已关注。'):(lang === 'zh-tw' ? '點選「新增追蹤」後生效。' : '点击“添加关注”后生效。')) :
        scope+' · '+count+(count===1?' story. ':' stories. ')+(saved?'Already following.':'Choose Follow to save.');
    }
    root.querySelector<HTMLButtonElement>('button.save')!.disabled = !ready || invalid || !!rule && !available(rule);
  }
  for (const input of [mode,entity,scope,...targets,project,topic,region,placeRole]) input.addEventListener('change',()=>{
    invalid=false;
    showPreview();
    const url=new URL(location.href);
    url.search='';
    const rule=selected();
    if (rule && 'uses' in rule) url.searchParams.set('uses',rule.uses.join(','));
    else if(rule && 'region' in rule) {
      url.searchParams.set('region',rule.region);
      if(rule.placeRole)url.searchParams.set('placeRole',rule.placeRole);
    } else if (rule && 'entity' in rule) {
      url.searchParams.set('entity',rule.entity);
      url.searchParams.set('scope',rule.scope);
    } else if (rule) {
      if (rule.project) url.searchParams.set('project',rule.project);
      if (rule.topic) url.searchParams.set('topic',rule.topic);
    }
    url.hash='following';
    history.replaceState(null,'',url);
    window.dispatchEvent(new Event('archivechange'));
  });
  function draw() {
    get('rules').replaceChildren();
    for (const r of rules) {
      const button = document.createElement('button');
      const title = describe(r)+(available(r)?'':(zh?' · 已失效':' · Unavailable'));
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
    summary.textContent = !rules.length ? (lang === 'zh-tw' ? '尚未新增追蹤' : lang === 'zh' ? '尚未添加关注' : 'No subscriptions yet') :
      !ready ? (lang === 'zh-tw' ? '暫不展示未核驗的內容' : lang === 'zh' ? '暂不展示未核验的内容' : 'Waiting for a verified edition') :
      zh ? rows.length + (lang === 'zh-tw' ? ' 則動態 · ' : ' 条动态 · ') + count + (lang === 'zh-tw' ? ' 條變更' : ' 条变更') : rows.length + (rows.length === 1 ? ' story · ' : ' stories · ') +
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
        check.textContent = lang === 'zh-tw' ? '核對來源' : lang === 'zh' ? '核对来源' : 'Review source';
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
        if (!datasetLanguages(current).includes(lang) || current.schemaVersion !== 1 || current.revision !== revision ||
            current.available?.length !== 1 || current.available[0] !== revision) throw new Error('Stale');
        restore();
        if (rules.length) save(rules, advance(baseline, revision, items, rules));
      }
      ready = true;
      sync.textContent = revision ? (lang === 'zh-tw' ? '已核對 · v' : lang === 'zh' ? '已核对 · v' : 'Verified · v') + revision :
        (lang === 'zh-tw' ? '預覽 · 不儲存' : lang === 'zh' ? '预览 · 不保存' : 'Preview · not saved');
    } catch {
      if (token !== attempt) return;
      ready = false;
      sync.textContent = (lang === 'zh-tw' ? '離線或版本不符 · 上次同步 ' : lang === 'zh' ? '离线或版本不符 · 上次同步 ' : 'Offline or stale · last sync ') +
        (baseline?.revision ? 'v' + baseline.revision : '—');
    }
    draw();
  }
  get('form').onsubmit = (e) => {
    e.preventDefault();
    if (invalid || !ready) return;
    const rule=selected();
    if (!rule || !available(rule)) {
      summary.textContent = lang === 'zh-tw' ? '請選擇追蹤條件。' : lang === 'zh' ? '请选择关注条件。' : 'Choose a follow condition.';
      return;
    }
    if (rules.some((r) => ruleKey(r) === ruleKey(rule))) {
      summary.textContent = lang === 'zh-tw' ? '已追蹤這個組合。' : lang === 'zh' ? '已关注这个组合。' : 'Already following this selection.';
      return;
    }
    if('region' in rule && !rule.placeRole) {
      const feeds=document.querySelector<HTMLSelectElement>('#channel')!;
      const path=href(lang,'feeds/region/'+rule.region);
      if([...feeds.options].some(o=>o.value===path)){feeds.value=path;feeds.dispatchEvent(new Event('change'))}
    }
    if ('project' in rule && (!rule.project || !rule.topic)) {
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
    if (confirm(lang === 'zh-tw' ? '清除此瀏覽器中的全部追蹤？' : lang === 'zh' ? '清空此浏览器中的全部关注？' : 'Clear all subscriptions in this browser?')) change([]);
  };
  get('export').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({version:rules.some(r=>'region' in r)?3:rules.every(r=>'project' in r)?1:2,rules})], {type:'application/json'}));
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
      if (![1,2,3].includes(data.version) || !Array.isArray(data.rules)) throw new Error();
      const imported=parseRules(data.rules);
      if(imported.some(r=>!available(r) || (data.version<3 && 'region' in r) || (data.version===1 && !('project' in r)))) throw Error('Invalid selection');
      change([...rules,...imported]);
    } catch { failure(); } finally { file.value = ''; }
  };
  window.addEventListener('pageshow', (e) => { if (e.persisted) void refresh(); });
  window.addEventListener('storage', (e) => { if (e.key === key || !e.key) void refresh(); });
  window.addEventListener('online', refresh);
  window.addEventListener('offline', refresh);
  void refresh();
}
