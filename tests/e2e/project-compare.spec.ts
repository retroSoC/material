import { expect, test, type Page } from '@playwright/test';
import { languages, layers } from '../../schemas/archive';
import { accessOptions } from '../../site/src/lib/project-facts';
import { stageNames } from '../../site/src/lib/i18n';
import { languageLink, switchLanguage } from './navigation';

const picks = (page: Page, id: string) => page.locator('input[data-compare-project="'+id+'"]');
const cell = (page: Page, field: string, id: string) =>
  page.locator('[data-project-field="'+field+'"] [data-project-column="'+id+'"]');
const query = (page: Page) => new URL(page.url()).searchParams;

for (const lang of languages) {
  test(lang+' · versioned access, a missing claim and a non-applicable layer stay distinct', async ({page})=>{
    const ids='opentitan,agent-ic-flow,design-your-chip';
    await page.goto(lang+'/landscape/?compareProjects='+ids+'#project-compare');
    const panel=page.locator('#project-compare');
    await expect(panel).toHaveAttribute('data-picked','3');
    await expect(panel).toBeInViewport();
    for(const layer of layers)
      await expect(panel.locator('[data-project-field='+layer+'] dd')).toHaveCount(3);
    await expect(cell(page,'name','opentitan')).toContainText('33741b2936');
    await expect(cell(page,'rtl','opentitan')).toContainText(accessOptions.open[lang]);
    await expect(cell(page,'rtl','opentitan').locator('[data-project-source]')).toHaveAttribute('href',/33741b2936/);
    await expect(cell(page,'rtl','agent-ic-flow')).toContainText(accessOptions.unknown[lang]);
    await expect(cell(page,'rtl','agent-ic-flow').locator('a')).toHaveCount(0);
    await expect(cell(page,'rtl','design-your-chip')).toContainText(accessOptions.na[lang]);
    await expect(cell(page,'scope','opentitan')).toContainText('UART');
    await expect(picks(page,'croc')).toBeDisabled();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
    if (process.env.MATERIAL_COMPARE_PROOF) {
      await panel.screenshot({path:test.info().outputPath('comparison.png')});
    }
    const link=panel.locator('[data-follow-projects]');
    await expect(link).toHaveAttribute('href',new RegExp('/'+lang+'/resources/\\?compareProjects='+ids+'#following$'));
    await cell(page,'scope','opentitan').locator('summary').press('Enter');
    await cell(page,'scope','opentitan').locator('a').click();
    await expect(page.locator('li:target .source-link')).toBeVisible();
    await page.locator('.crumb').click();
    await expect(page).toHaveURL(/#project-compare$/);
    await expect(panel).toBeFocused();
    expect(query(page).get('compareProjects')).toBe(ids);
  });
}

test('wiki keyboard selections survive filters, language, sharing and run details',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{
    value:{writeText:async(text:string)=>{document.documentElement.dataset.copied=text}},
  }));
  await page.goto('en/wiki/');
  await expect(page.locator('[data-entry=tim-ansell] input[data-compare-project]')).toHaveCount(0);
  const first=picks(page,'tiny-tapeout');
  const panel=page.locator('#project-compare');
  await expect(first).toBeEnabled();
  await first.press('Space');
  await expect(first).toBeChecked();
  await expect(first).toBeFocused();
  await expect(panel.locator('[role=status]')).toContainText('one more');
  await expect(panel.locator('[data-project-results]')).toBeHidden();
  await page.locator('.filter-panel input[name=q]').fill('retroSoC');
  await expect(first).toBeHidden();
  await picks(page,'retrosoc').press('Space');
  await expect(cell(page,'silicon','retrosoc')).toContainText(stageNames.proposed.en);
  await expect(cell(page,'name','retrosoc').locator('.pc-version')).toHaveText('Silicon scope · TT10');
  await expect(cell(page,'name','retrosoc').locator('.pc-revision')).toContainText('Code revision · 707d40eeca');
  await expect(cell(page,'silicon','tiny-tapeout')).toContainText(stageNames.submitted.en);
  await expect(cell(page,'runs','tiny-tapeout').locator('a[href*="/tapeouts/tt01/"]')).toHaveCount(1);
  await expect(cell(page,'runs','tiny-tapeout').locator('a[href*="/events/"]')).toHaveCount(2);
  await page.reload();
  await switchLanguage(page,'zh-tw');
  await expect(picks(page,'retrosoc')).toBeChecked();
  await panel.locator('[data-share-projects]').click();
  await expect(page.locator('html')).toHaveAttribute('data-copied',/#project-compare$/);
  const copy=new URL((await page.locator('html').getAttribute('data-copied'))!);
  expect(copy.searchParams.get('compareProjects')).toBe('tiny-tapeout,retrosoc');
  expect(copy.searchParams.get('q')).toBe('retroSoC');
  await page.goto(copy.href);
  await cell(page,'runs','tiny-tapeout').locator('a[href*="/tapeouts/tt01/"]').click();
  await switchLanguage(page,'zh');
  await page.locator('.crumb').click();
  await expect(page).toHaveURL(/\/zh\/wiki\/.*#project-compare$/);
  await expect(panel).toHaveAttribute('data-picked','2');
  await expect(page.locator('.filter-panel input[name=q]')).toHaveValue('retroSoC');
  await panel.locator('[data-remove-project=retrosoc]').press('Enter');
  await expect(panel.locator('select')).toBeFocused();
  await expect(panel).toHaveAttribute('data-picked','1');
  await panel.locator('[data-clear-projects]').press('Space');
  expect(query(page).has('compareProjects')).toBe(false);
  expect(query(page).get('q')).toBe('retroSoC');
});

test('project edits and browser history do not replace the landscape filters',async({page})=>{
  await page.goto('en/landscape/?uses=yosys&layout=list#directory');
  await picks(page,'opentitan').check();
  await picks(page,'croc').check();
  const panel=page.locator('#project-compare');
  await panel.locator('select').selectOption('retrosoc');
  await expect(panel).toHaveAttribute('data-picked','3');
  await page.goBack();
  await expect(picks(page,'retrosoc')).not.toBeChecked();
  await expect(picks(page,'croc')).toBeChecked();
  await page.locator('.land-inputs [name=q]').fill('OpenTitan');
  expect(query(page).get('uses')).toBe('yosys');
  expect(query(page).get('layout')).toBe('list');
  expect(query(page).get('compareProjects')).toBe('opentitan,croc');
  await page.locator('#project-opentitan').click();
  await switchLanguage(page,'zh');
  await page.locator('.crumb').click();
  await expect(page.locator('#project-opentitan')).toBeFocused();
  await expect(panel).toHaveAttribute('data-picked','2');
  await page.locator('.land-inputs button').click();
  await expect(page.locator('.land-inputs [name=q]')).toHaveValue('');
  await expect(picks(page,'croc')).toBeChecked();
  await picks(page,'croc').uncheck();
  await expect(panel.locator('[data-follow-projects]')).toBeHidden();
});

test('malformed comparisons need a deliberate correction before sharing or following',async({page})=>{
  const url='en/wiki/?compareProjects=opentitan,withdrawn,opentitan,croc&compareProjects=retrosoc,magic#project-compare';
  await page.goto(url);
  const panel=page.locator('#project-compare');
  for(const reason of ['duplicate','unavailable','repeated','excess'])
    await expect(panel.locator('[data-warning='+reason+']')).toBeVisible();
  await expect(panel.locator('[data-project-results]')).toBeHidden();
  await expect(panel.locator('[data-share-projects]')).toBeDisabled();
  await expect(panel.locator('[data-follow-projects]')).not.toHaveAttribute('href',/.+/);
  await expect(page.locator('.browse-actions [data-share]')).toBeHidden();
  await switchLanguage(page,'zh-tw');
  expect(query(page).getAll('compareProjects')).toEqual(['opentitan,withdrawn,opentitan,croc','retrosoc,magic']);
  await panel.locator('[data-confirm-projects]').click();
  await expect(panel.locator('[data-project-results]')).toBeVisible();
  expect(query(page).getAll('compareProjects')).toEqual(['opentitan,croc,retrosoc']);
  await expect(panel.locator('[data-follow-projects]')).toBeVisible();
  await page.goBack();
  await expect(panel.locator('[data-warning=repeated]')).toBeVisible();
  await page.goto('zh/landscape/?compareProjects=%3Cscript%3E,,google#project-compare');
  await expect(panel.locator('[data-warning=unavailable]')).toBeVisible();
  await expect(panel.locator('[data-confirm-projects]')).toBeHidden();
  await panel.locator('[data-clear-projects]').click();
  await expect(panel.locator('select')).toBeFocused();
  expect(query(page).has('compareProjects')).toBe(false);
});

test('switching the follow preview language preserves every supplied condition',async({page})=>{
  const raw='?compareProjects=opentitan,croc&role=ip&layer=rtl&layer=tools&purpose=design&access=open&extra=1';
  await page.goto('en/resources/'+raw+'#following');
  const link=languageLink(page,'zh-tw');
  await expect(link).toHaveAttribute('href',/#following$/);
  expect(new URL((await link.getAttribute('href'))!,page.url()).search).toBe(raw);
  await switchLanguage(page,'zh-tw');
  expect(new URL(page.url()).search).toBe(raw);
});

test('switch directory from the menu and follow only the valid comparison',async({page})=>{
  await page.goto('en/landscape/?layer=rtl&compareProjects=opentitan,croc#project-compare');
  const menu=page.locator('.menu-toggle');
  if (await menu.isVisible()) await menu.click();
  await page.locator('#navigation a[href*="/wiki/?compareProjects="]').click();
  await expect(page).toHaveURL(/\/wiki\/.*#project-compare$/);
  await expect(picks(page,'opentitan')).toBeChecked();
  await expect(picks(page,'croc')).toBeChecked();
  expect(query(page).has('layer')).toBe(false);
  if (process.env.MATERIAL_COMPARE_PROOF) {
    await page.locator('#project-compare').screenshot({path:test.info().outputPath('wiki.png')});
  }
  await page.locator('[data-follow-projects]').click();
  await expect(page).toHaveURL(/\/resources\/\?compareProjects=opentitan,croc#following$/);
  await switchLanguage(page,'zh-tw');
  expect(query(page).get('compareProjects')).toBe('opentitan,croc');
  await page.goBack();
  await page.goBack();
  await expect(page.locator('#project-compare')).toHaveAttribute('data-picked','2');
});
