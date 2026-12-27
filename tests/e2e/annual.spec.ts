import { test, expect } from '@playwright/test';
import { loadArchive } from '../../tools/archive';

const data = loadArchive();

test('the chart counts the whole year while the directory respects milestones', async ({page}) => {
  const year = '2022';
  const rows = data.events.filter(event => event.on.startsWith(year));
  await page.goto('zh/timeline/?milestone=1');
  const bar = page.locator('[data-histogram="'+year+'"]');
  await bar.press('Enter');
  await expect(bar).toHaveAttribute('aria-pressed','true');
  await expect(bar).toHaveText(String(rows.length));
  await expect(page.locator('[data-entry]:visible')).toHaveCount(rows.filter(event => event.milestone).length);
  await page.locator('[data-select-year]').press('Enter');
  await expect(page.locator('#filter-dialog [name=year]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('#filter-dialog')).toBeHidden();
  await page.locator('.language').click();
  await expect(bar).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('[name=milestone]')).toBeChecked();
});

test('failed quick search retries in place and composing text cannot navigate', async ({page}) => {
  await page.route('**/search.json', route => route.fulfill({status:503}), {times:1});
  await page.goto('en/');
  await page.keyboard.press('Control+k');
  const input = page.locator('#lookup-query');
  await input.fill('YQH');
  await page.locator('[data-retry]').click();
  await expect(page.locator('#lookup li a').first()).toHaveAttribute('href',/wiki\/xiangshan\/$/);
  await expect(input).toHaveValue('YQH');
  await input.dispatchEvent('keydown',{key:'Enter',isComposing:true,bubbles:true});
  await expect(input).toBeFocused();
  await input.fill('no-such-silicon-54321');
  await page.locator('[data-clear-search]').click();
  await expect(input).toHaveValue('');
  await expect(input).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.launch-search')).toBeFocused();
});

test('project process filters use only PDK evidence for the event subject', async ({page}) => {
  const kit = 'sky130';
  const subjects = new Set(data.events.filter(event => event.technologyLinks?.some(
    edge => edge.relation==='uses-pdk' && edge.target===kit)).map(event=>event.entity));
  const expected = data.entities.filter(item=>item.kind==='project' && subjects.has(item.id));
  expect(expected.length).toBeGreaterThan(0);
  await page.goto('en/landscape/');
  await page.locator('[name=pdk]').selectOption(kit);
  await page.locator('.language').click();
  await expect(page.locator('[name=pdk]')).toHaveValue(kit);
  await expect(page.locator('.land-card:visible')).toHaveCount(expected.length);
  for(const item of expected) await expect(page.locator('#project-'+item.id)).toBeVisible();
  await page.goto('zh/landscape/?pdk=sky130&pdk=withdrawn');
  await expect(page.locator('.land-card:visible')).toHaveCount(0);
  await page.locator('.land-empty button').click();
  await expect(page.locator('.land-card:visible')).toHaveCount(data.entities.filter(item=>item.kind==='project').length);
});

test('comparison checkboxes, removals and translated links share one selection', async ({page}) => {
  await page.goto('zh/tapeouts/');
  for(const id of ['tt01','tt02','tt03']) await page.locator('[data-compare-run='+id+']').check();
  await expect(page.locator('[data-compare-run=tt10]')).toBeDisabled();
  await expect(page.locator('.compare-total')).toContainText('417');
  await page.locator('.language').click();
  await expect(page.locator('[data-compare-run]:checked')).toHaveCount(3);
  await page.getByRole('button',{name:'Remove TT02'}).click();
  await expect(page.locator('[data-compare-run=tt02]')).not.toBeChecked();
  await expect(page.locator('[data-compare-run=tt10]')).toBeEnabled();
  await page.goBack();
  await expect(page.locator('[data-compare-run]:checked')).toHaveCount(3);
});

test('source grade and consultation filtering preserve the language link', async ({page}) => {
  await page.goto('zh/sources/');
  await page.locator('[name=grade]').selectOption('S');
  await page.locator('[name=state]').selectOption('checked');
  const expected = data.sources.filter(item=>item.grade==='S' && item.verification==='checked').length;
  await page.locator('.language').click();
  await expect(page.locator('.sources li:visible')).toHaveCount(expected);
  await expect(page.locator('[name=grade]')).toHaveValue('S');
  await page.locator('.source-filters input').fill('no-matching-source-531');
  await expect(page.locator('.source-filters [aria-live]')).toHaveText('No matching sources');
  await page.locator('.source-filters button').click();
  await expect(page.locator('.sources li:visible')).toHaveCount(data.sources.length);
});

test('a correction deep link opens one reusable draft without submitting it', async ({page})=>{
  await page.goto('zh/events/yanqihu-return/#correction');
  const box=page.locator('#correction');
  await expect(box.locator('dialog')).toBeVisible();
  await expect(box.locator('#correct-result')).toBeHidden();
  await box.locator('#correct-note').fill('核对原始日期');
  await page.keyboard.press('Escape');
  await expect(box.locator('summary')).toBeFocused();
  await box.locator('summary').press('Enter');
  await expect(box.locator('#correct-note')).toHaveValue('核对原始日期');
  await expect(box.locator('#correct-result')).toBeHidden();
});

test('a fast result activation keeps focus after the sheet has closed', async ({page})=>{
  await page.goto('zh/news/?year=2020&project=ysyx&topic=processor&region=cn');
  await page.locator('.filter-toggle').press('Enter');
  const finish=page.locator('.filter-bottom [data-finish]');
  await finish.evaluate(button=>button.addEventListener('click',()=>{
    document.getElementById('entry-ysyx-news')!.focus();
  },{once:true}));
  await finish.click();
  const link=page.locator('#entry-ysyx-news');
  await expect(page.locator('.filter-toggle')).toHaveAttribute('aria-expanded','false');
  await expect(link).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/news\/ysyx-news\/\?/);
});

test('chart years and grade counts stay on one line at small widths', async ({page})=>{
  await page.setViewportSize({width:320,height:844});
  for(const [path,selector] of [['statistics','.column-chart span'],['sources','.legend strong']]){
    await page.goto('en/'+path+'/');
    const cells=page.locator(selector+':visible');
    await expect(cells.first()).toBeVisible();
    const wrapped=await cells.evaluateAll(nodes=>nodes.filter(node=>{
      const range=document.createRange();
      range.selectNodeContents(node);
      return range.getClientRects().length>1;
    }).map(node=>node.textContent));
    expect(wrapped).toEqual([]);
  }
});

test('the cover counter selects an entry and the active archive survives a language switch', async ({page})=>{
  await page.goto('zh/');
  const chooser=page.locator('.feature .serial');
  await chooser.locator('summary').press('Enter');
  const entry=chooser.getByRole('button',{name:/retroSoC/});
  await entry.press('Enter');
  await expect(chooser).not.toHaveAttribute('open','');
  await expect(page.locator('.feature h1')).toHaveText('retroSoC');
  await page.locator('.language').click();
  await expect(page.locator('.feature h1')).toHaveText('retroSoC');
});

test('three submission values and their dates fit without horizontal scrolling', async ({page})=>{
  for(const lang of ['zh','en']){
    await page.goto(lang+'/tapeouts/?compare=tt01,tt02,tt03');
    const table=page.locator('.compare-summary');
    await expect(table).toBeVisible();
    for(const width of [320,390,900,1440]){
      await page.setViewportSize({width,height:844});
      const layout=await table.evaluate(el=>{
        const cells=Array.from(el.querySelectorAll('[data-field=submissions] dd'));
        return cells.map(c=>[c.getBoundingClientRect().left,c.getBoundingClientRect().right,c.getBoundingClientRect().top,c.scrollWidth-c.clientWidth]);
      });
      const statusLines=await table.locator('[data-field=status] .run-state').evaluateAll(badges=>badges.map(badge=>{
        const range=document.createRange();
        range.selectNodeContents(badge);
        return range.getClientRects().length;
      }));
      expect(statusLines).toEqual([1,1,1]);
      expect(layout).toHaveLength(3);
      expect(layout.every(([left,right,y,overflow])=>left>0 && right<=width && y===layout[0][2] && overflow<=1)).toBe(true);
    }
  }
});

test('the directory tabs and the native status selector agree', async ({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-24T12:00:00Z'));
  await page.goto('en/tapeouts/');
  await page.locator('[data-run-status=host]').press('Enter');
  await expect(page.locator('.run-line:visible')).toHaveCount(data.tapeouts.filter(r=>r.status==='host').length);
  await expect(page.locator('[name=status]')).toHaveValue('host');
  await page.locator('[data-run-status=open]').click();
  await expect(page.locator('#run-ttihp27a')).toBeVisible();
  await page.locator('.language').click();
  await expect(page.locator('[data-run-status=open]')).toHaveAttribute('aria-pressed','true');
  await page.locator('[data-run-status=""]').click();
  await expect(page.locator('.run-line:visible')).toHaveCount(data.tapeouts.length);
});

test('the milestone checkbox keeps its size and keyboard behavior on a small phone', async ({page})=>{
  await page.setViewportSize({width:320,height:844});
  await page.goto('en/news/');
  await page.locator('.filter-toggle').click();
  const input=page.locator('#filter-dialog input[name=milestone]');
  await expect(input).toBeVisible();
  expect((await input.boundingBox())!.width).toBeGreaterThanOrEqual(16);
  await input.press('Space');
  await page.locator('.filter-bottom [data-finish]').click();
  await expect(page).toHaveURL(/milestone=1/);
});
