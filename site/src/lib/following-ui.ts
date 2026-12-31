import { datasetLanguages } from './record-keys';
import { languageFromTag } from './i18n';
import { bindFunctions } from './functions';
import { scopes, type Scope } from './subjects';
import { followRequest } from './follow-links';
import { base, href } from './i18n';
import { caseCount, advance, changeRules, emptyUpdates, matches, matchingItems, parseRules, ruleKey,
  isProjectRule, importedRules, subscriptionVersion, type Baseline, type Item, type Rule } from './follows';

export function startFollowing() {
  const root = document.querySelector<HTMLElement>('#following')!;
  const revision = Number(root.dataset.revision);
  const items: Item[] = JSON.parse(root.dataset.items!);
  const lang = languageFromTag(document.documentElement.lang);
  const zh = lang !== 'en';
  const tr = (zh:string, tw:string, en:string, ja:string) => ({ zh, 'zh-tw':tw, en, ja })[lang];
  const projectLabel=tr('项目','專案','Project', 'プロジェクト');
  const key = 'material:' + base + ':following:1';
  const get = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>('#watch-' + name)!;
  const design=get<HTMLSelectElement>('design');
  const run=get<HTMLSelectElement>('run');
  const designLabel=tr('设计实例','設計實例','Design','設計');
  const runLabel=tr('流片批次','投片批次','Run','シャトル');
  const itemUrl=(row:Item)=>row.design ? href(lang,'tapeouts/'+row.design.run)+'#design-'+row.id :
    href(lang,row.path+'/'+row.id)+(row.profile?'#assessment':'');
  const itemType=(row:Item)=>row.design?designLabel:row.shuttle?runLabel:row.profile?projectLabel:'';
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
  const picks=[1,2,3].map(i=>get<HTMLSelectElement>('compare-'+i));
  const purpose=get<HTMLSelectElement>('purpose');
  const layer=get<HTMLSelectElement>('layer');
  const access=get<HTMLSelectElement>('access');
  const roleInputs=[...get('roles').querySelectorAll<HTMLInputElement>('input')];
  bindFunctions(get<HTMLFormElement>('form'));
  const reviewed=new Set(items.filter(item=>item.profile).map(item=>item.id));
  for(const option of project.options) {
    if(reviewed.has(option.value)) for (const pick of picks) pick.add(new Option(option.text,option.value));
  }
  const available=(rule:Rule)=>'design' in rule ? values(design).includes(rule.design) :
    'run' in rule ? values(run).includes(rule.run) :
    isProjectRule(rule) ? matchingItems(items,[rule]).length>0 :
    'region' in rule ?
      values(region).includes(rule.region)&&items.some(item=>matches(item,[rule])) :
    'uses' in rule ?
      rule.uses.every(id=>targets.some(t=>t.value===id)) && caseCount(items,rule.uses)>0 :
    'entity' in rule ? values(entity).includes(rule.entity) :
      (!rule.project||values(project).includes(rule.project)) && (!rule.topic||values(topic).includes(rule.topic));
  const offer=followRequest(new URLSearchParams(location.search),values(project),values(topic),values(entity),targets.map(t=>t.value),values(region),values(design),values(run));
  let invalid=offer===null;
  if(offer && 'design' in offer) {
    mode.value='design';design.value=offer.design;
  } else if(offer && 'run' in offer) {
    mode.value='run';run.value=offer.run;
  } else if (offer && 'compareProjects' in offer) {
    mode.value='compareProjects';
    invalid=offer.compareProjects.some(id=>!reviewed.has(id));
    if(!invalid)offer.compareProjects.forEach((id,i)=>picks[i].value=id);
  } else if(offer && isProjectRule(offer)){
    mode.value='conditions';
    purpose.value=offer.purpose??'';
    layer.value=offer.layer??'';
    access.value=offer.access??'';
    const selectedRoles=offer.role?.split(',')??[];
    roleInputs.forEach(t=>t.checked=selectedRoles.includes(t.value));
  } else if (offer && 'uses' in offer) {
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
  const failure = () => { summary.textContent = ({ zh: '无法保存，请检查浏览器存储或订阅文件。', 'zh-tw': '無法儲存，請檢查瀏覽器儲存或訂閱檔案。', en: 'Could not save your subscriptions. Check browser storage or the file you imported.', ja: '保存できませんでした。ブラウザーのストレージまたは読み込んだファイルをご確認ください。' })[lang]; };
  function restore() {
    if (!revision) return;
    const raw = localStorage.getItem(key);
    try {
      const stored = JSON.parse(raw ?? 'null');
      const nextRules = parseRules(stored?.rules ?? []);
      const next = stored?.baseline;
      if (next && (!Number.isSafeInteger(next.revision) || next.revision < 1 ||
        !next.seen || typeof next.seen !== 'object' || Array.isArray(next.seen) ||
        !['added', 'corrected', 'withdrawn', ...(next.updates?.left===undefined?[]:['left'])].every((k) =>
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
      const nextBaseline = changeRules(baseline, revision, items, parsed);
      save(parsed, parsed.length ? nextBaseline : undefined);
      visible = 6;
      draw();
    } catch { failure(); }
  }
  function label(select: HTMLSelectElement, value: string) {
    return [...select.options].find((o) => o.value === value)?.text ?? value;
  }
  function selected():Rule|null {
    if(mode.value==='design')return design.value?{design:design.value}:null;
    if(mode.value==='run')return run.value?{run:run.value}:null;
    if(mode.value==='compareProjects'){
      const ids=picks.map(p=>p.value);
      const chosen=ids.filter(Boolean);
      if(!ids[0]||!ids[1]||new Set(chosen).size!==chosen.length)return null;
      return {compareProjects:chosen.sort()};
    }
    if(mode.value==='conditions'){
      const role=roleInputs.filter(t=>t.checked).map(t=>t.value).sort().join(',');
      if(!!layer.value!==!!access.value||(!role&&!purpose.value&&!layer.value))return null;
      return {
        ...(purpose.value?{purpose:purpose.value}:{}),
        ...(layer.value?{layer:layer.value,access:access.value}:{}),
        ...(role?{role}:{}),
      };
    }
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
    if('design' in rule)return designLabel+' · '+label(design,rule.design);
    if('run' in rule)return runLabel+' · '+label(run,rule.run);
    if ('compareProjects' in rule)
      return tr('比较','比較','Comparison', '比較')+' · '+rule.compareProjects.map(id=>label(project,id)).join(' + ');
    if (isProjectRule(rule)) {
      const names=rule.role?.split(',').map(id=>roleInputs.find(t=>t.value===id)?.parentElement?.textContent?.trim()||id)??[];
      return [rule.purpose&&label(purpose,rule.purpose),rule.layer&&label(layer,rule.layer),
        rule.access&&label(access,rule.access),...names].filter(Boolean).join(' · ');
    }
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
    design.parentElement!.hidden=mode.value!=='design';
    run.parentElement!.hidden=mode.value!=='run';
    const instance=mode.value==='design'||mode.value==='run';
    const comparing=mode.value==='compareProjects';
    const conditions=mode.value==='conditions';
    get('compare').hidden=!comparing;
    get('conditions').hidden=!conditions;
    const samples=get('samples');
    samples.replaceChildren();
    preview.hidden=!invalid && !rule && !comparing && !conditions;
    if (invalid) preview.textContent = ({ zh: '链接中的组合无效或已撤回。请重新选择。', 'zh-tw': '連結中的組合無效或已撤回。請重新選擇。', en: 'This selection is invalid or has been withdrawn. Choose another.', ja: 'リンク先の組み合わせは無効か、取り下げられています。選び直してください。' })[lang];
    else if (!ready) preview.textContent=({ zh: '等待核对版本。', 'zh-tw': '等待核對版本。', en: 'Waiting for edition verification.', ja: '公開版を確認しています。' })[lang];
    else if (comparing && !rule) preview.textContent=tr('请选择 2 至 3 个不同项目。','請選擇 2 至 3 個不同的專案。','Choose two or three distinct projects.', '異なるプロジェクトを2～3件選んでください。');
    else if (conditions && !rule) preview.textContent=tr(
      '选择用途、功能或一组技术层与开放状态。技术层和状态须同时选择。',
      '選擇用途、功能，或一組技術層與開放狀態。技術層和狀態須一起選取。',
      'Choose a purpose, functions, or both a layer and its access status.', '用途、機能、または技術レイヤーと公開状況の組み合わせを選んでください。技術レイヤーと公開状況は両方選ぶ必要があります。');
    else if (rule && isProjectRule(rule) && !available(rule))
      preview.textContent=tr('没有符合条件的项目，请调整后再保存。','沒有符合條件的專案，請調整後再儲存。','No matching projects. Adjust the selection to save.', '条件に合うプロジェクトがありません。条件を変更してから保存してください。');
    else if (rule && !available(rule)) preview.textContent=({ zh: '该组合没有有效的直接案例，无法保存。', 'zh-tw': '該組合沒有有效的直接案例，無法儲存。', en: 'No documented case matches. Change the selection before saving.', ja: '該当する設計例がないため保存できません。条件を変更してください。' })[lang];
    else if (rule) {
      const rows=matchingItems(items,[rule]);
      const count=rows.length;
      const cases='uses' in rule ? caseCount(items,rule.uses) : null;
      const scope=describe(rule)+(cases===null?'':' · '+cases+(lang === 'ja' ? '件の事例' : zh?(lang === 'zh-tw' ? ' 個案例' : ' 个案例'):cases===1?' case':' cases'));
      const examples='run' in rule ? [...rows].sort((a,b)=>Number(!!b.shuttle)-Number(!!a.shuttle)) : rows;
      for (const row of examples.slice(0,comparing?3:2)){
        const example=document.createElement('a');
        example.href=itemUrl(row);
        const byline=document.createElement('small');
        const type=row.path==='news'?(({ zh: '报道', 'zh-tw': '報導', en: 'Report', ja: '記事' })[lang]):(({ zh: '事件', 'zh-tw': '事件', en: 'Event', ja: '出来事' })[lang]);
        byline.textContent=itemType(row)||(row.date || (({ zh: '未标日期', 'zh-tw': '未標日期', en: 'Undated', ja: '日付不明' })[lang]))+'　/　'+type;
        example.append(byline,row.title);
        samples.append(example);
      }
      const saved=rules.some(r=>ruleKey(r)===ruleKey(rule));
      if('design' in rule || 'run' in rule){
        const tip='design' in rule ?
          tr('仅跟踪这项设计的观察记录和出处。','只追蹤此設計的觀察紀錄與出處。','Track only this design’s observations and sources.','この設計の記録と出典のみを追跡します。'):
          tr('跟踪批次记录及其中单独列出的设计。','追蹤批次紀錄及其中個別列出的設計。','Track the run and each individually documented design in it.','シャトルと、個別に記録された設計を追跡します。');
        preview.textContent=scope+' · '+tip+' '+(saved?tr('已关注。','已追蹤。','Already following.','フォロー中です。'):
          tr('点击“添加关注”后生效。','點選「新增追蹤」後生效。','Choose Follow to save.','「フォロー」を押すと設定が保存されます。'));
      }else if(isProjectRule(rule)){
        preview.textContent=scope+' · '+count+tr(' 个项目。',' 個專案。',count===1?' project. ':' projects. ', '件のプロジェクトが該当します。')+
          (saved?tr('已关注。','已追蹤。','Already following.', 'フォロー中です。'):
          tr('点击“添加关注”后跟踪项目和证据变化。','點選「新增追蹤」後追蹤專案與證據變更。','Choose Follow to track changes to projects and sources.', '「フォロー」を押すと、プロジェクトや出典の変更を確認できます。'));
      } else preview.textContent=lang === 'ja' ? scope+' · '+count+'件の更新があります。'+(saved?'フォロー中です。':'「フォロー」を押すと設定が保存されます。') : zh ? scope+' · '+count+(lang === 'zh-tw' ? ' 則動態。' : ' 条动态。')+(saved?(lang === 'zh-tw' ? '已追蹤。' : '已关注。'):(lang === 'zh-tw' ? '點選「新增追蹤」後生效。' : '点击“添加关注”后生效。')) :
        scope+' · '+count+(count===1?' story. ':' stories. ')+(saved?'Already following.':'Choose Follow to save.');
    }
    root.querySelector<HTMLButtonElement>('button.save')!.disabled = !ready || invalid || (!rule&&(comparing||conditions||instance)) || !!rule && !available(rule);
  }
  for (const input of [mode,design,run,entity,scope,...targets,project,topic,region,placeRole,...picks,purpose,layer,access,...roleInputs]) input.addEventListener('change',()=>{
    invalid=false;
    showPreview();
    const url=new URL(location.href);
    url.search='';
    const rule=selected();
    if(rule && 'design' in rule) url.searchParams.set('design',rule.design);
    else if(rule && 'run' in rule) url.searchParams.set('run',rule.run);
    else if(rule && 'compareProjects' in rule) url.searchParams.set('compareProjects',rule.compareProjects.join(','));
    else if(rule && isProjectRule(rule)){
      for(const [k,v] of Object.entries(rule))url.searchParams.set(k,v);
    }
    else if (rule && 'uses' in rule) url.searchParams.set('uses',rule.uses.join(','));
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
      const title = describe(r)+(available(r)?'':(({ zh: ' · 已失效', 'zh-tw': ' · 已失效', en: ' · Unavailable', ja: ' · 無効' })[lang]));
      button.textContent = title + '  ×';
      button.ariaLabel = (({ zh: '移除 ', 'zh-tw': '移除 ', en: 'Remove ', ja: '削除：' })[lang]) + title;
      button.disabled = !ready;
      button.onclick = () => change(rules.filter((x) => ruleKey(x) !== ruleKey(r)));
      get('rules').append(button);
    }
    showPreview();
    get<HTMLButtonElement>('import').disabled = !ready;
    for (const id of ['export','clear']) get<HTMLButtonElement>(id).disabled = !rules.length;
    list.replaceChildren();
    const updates = baseline?.updates ?? emptyUpdates();
    const changes = new Map([...updates.added.map((id) => [id,({ zh: '新增', 'zh-tw': '新增', en: 'New', ja: '新着' })[lang]] as const),
      ...updates.corrected.map((id) => [id,({ zh: '更正', 'zh-tw': '更正', en: 'Updated', ja: '訂正' })[lang]] as const)]);
    const left = new Set(updates.left??[]);
    const count = changes.size + updates.withdrawn.length + left.size;
    get('read').hidden = !ready || !count;
    get('changes').hidden = !ready || !count;
    if (!count) changesOnly = false;
    get('changes').setAttribute('aria-pressed', String(changesOnly));
    const rows = ready ? matchingItems(items,rules).filter((i) => !changesOnly || changes.has(i.id))
      .sort((a,b) => Number(changes.has(b.id)) - Number(changes.has(a.id))) : [];
    const projectCount=rows.filter(item=>item.profile).length;
    const designCount=rows.filter(item=>item.design).length;
    const runCount=rows.filter(item=>item.shuttle).length;
    const stories=rows.length-projectCount-designCount-runCount;
    const totals=[
      projectCount?projectCount+tr(' 个项目',' 個專案',projectCount===1?' project':' projects', '件のプロジェクト'):'',
      designCount?designCount+tr(' 项设计',' 項設計',designCount===1?' design':' designs','件の設計'):'',
      runCount?runCount+tr(' 个批次',' 個批次',runCount===1?' run':' runs','件のシャトル'):'',
      stories||!rules.some(r=>isProjectRule(r)||'design' in r||'run' in r)?stories+tr(' 条动态',' 則動態',stories===1?' story':' stories', '件の更新'):'',
    ].filter(Boolean);
    if(!totals.length && rules.some(r=>'design' in r||'run' in r))totals.push(tr('无匹配记录','無符合紀錄','No matching records','該当する記録なし'));
    if(!totals.length)totals.push('0'+tr(' 个项目',' 個專案',' projects', '件のプロジェクト'));
    summary.textContent = !rules.length ? (({ zh: '尚未添加关注', 'zh-tw': '尚未新增追蹤', en: 'No subscriptions yet', ja: 'フォロー中の項目はありません' })[lang]) :
      !ready ? (({ zh: '暂不展示未核验的内容', 'zh-tw': '暫不展示未核驗的內容', en: 'Waiting for a verified edition', ja: '公開版を確認できるまで表示できません' })[lang]) :
      totals.join(' · ')+' · '+count+tr(' 条变更',' 則變更',count===1?' change':' changes', '件の変更');
    const line = (tag: string) => {
      const li = document.createElement('li');
      const s = document.createElement('span');
      s.textContent = tag;
      li.append(s);
      list.append(li);
      return li;
    };
    if (ready) for (const id of updates.withdrawn) line(({ zh: '已撤回', 'zh-tw': '已撤回', en: 'Withdrawn', ja: '取り下げ' })[lang]).append(String(id));
    if(ready && left.size)for(const item of items){
      if(!left.has(item.id)||!item.profile) continue;
      const link=document.createElement('a');
      link.href=href(lang,'wiki/'+item.id)+'#assessment';
      link.textContent=item.title;
      line(tr('不再匹配','不再符合','No longer matches', '条件に一致しなくなりました')).append(link);
    }
    for (const row of rows.slice(0, visible)) {
      const link = document.createElement('a');
      link.href = itemUrl(row);
      link.textContent = row.title;
      const li = line(changes.get(row.id) ?? (itemType(row)||row.date));
      li.append(link);
      if (updates.corrected.includes(row.id)) {
        const check = document.createElement('a');
        check.href = row.design?link.href:row.profile?href(lang,'wiki/'+row.id)+'#'+row.profile.source:link.href+'#correction';
        check.textContent = ({ zh: '核对来源', 'zh-tw': '核對來源', en: 'Review source', ja: '出典を確認' })[lang];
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
      sync.textContent = revision ? (({ zh: '已核对 · v', 'zh-tw': '已核對 · v', en: 'Verified · v', ja: '確認済み · v' })[lang]) + revision :
        (({ zh: '预览 · 不保存', 'zh-tw': '預覽 · 不儲存', en: 'Preview · not saved', ja: 'プレビュー · 保存されません' })[lang]);
    } catch {
      if (token !== attempt) return;
      ready = false;
      sync.textContent = (({ zh: '离线或版本不符 · 上次同步 ', 'zh-tw': '離線或版本不符 · 上次同步 ', en: 'Offline or stale · last sync ', ja: 'オフラインか、公開版とバージョンが異なります · 最終同期 ' })[lang]) +
        (baseline?.revision ? 'v' + baseline.revision : '—');
    }
    draw();
  }
  get('form').onsubmit = (e) => {
    e.preventDefault();
    if (invalid || !ready) return;
    const rule=selected();
    if (!rule || !available(rule)) {
      summary.textContent = ({ zh: '请选择关注条件。', 'zh-tw': '請選擇追蹤條件。', en: 'Choose what to follow.', ja: 'フォローする条件を選んでください。' })[lang];
      return;
    }
    if (rules.some((r) => ruleKey(r) === ruleKey(rule))) {
      summary.textContent = ({ zh: '已关注这个组合。', 'zh-tw': '已追蹤這個組合。', en: 'You already follow this selection.', ja: 'この組み合わせはすでにフォローしています。' })[lang];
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
    if (confirm(({ zh: '清空此浏览器中的全部关注？', 'zh-tw': '清除此瀏覽器中的全部追蹤？', en: 'Clear all subscriptions in this browser?', ja: 'このブラウザーのフォローをすべて解除しますか？' })[lang])) change([]);
  };
  get('export').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({version:subscriptionVersion(rules),rules})], {type:'application/json'}));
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
      const imported=importedRules(data);
      if(imported.some(r=>!available(r))) throw Error('Invalid selection');
      change([...rules,...imported]);
    } catch { failure(); } finally { file.value = ''; }
  };
  window.addEventListener('pageshow', (e) => { if (e.persisted) void refresh(); });
  window.addEventListener('storage', (e) => { if (e.key === key || !e.key) void refresh(); });
  window.addEventListener('online', refresh);
  window.addEventListener('offline', refresh);
  void refresh();
}
