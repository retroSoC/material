import { switchLanguage } from './navigation';
import { expect, test, type Page } from '@playwright/test';

async function chooseTechnology(page:Page,id:string) {
  const target=page.locator('[data-uses="'+id+'"]');
  const picker=page.locator('.targets details').filter({has:target});
  await picker.locator('summary').press('Enter');
  await expect(target).toBeVisible();
  await target.press('Enter');
  await expect(picker.locator('summary')).toBeFocused();
}

test('follow confirmed tool links, intersect an ISA, share and return',async({page,browser})=>{
  await page.goto('zh/wiki/yosys/');
  await page.locator('a[href*="uses=yosys"]').click();
  const visible=page.locator('.network:visible');
  await expect(visible).toHaveCount(5);
  await chooseTechnology(page,'openroad');
  await expect(visible).toHaveCount(4);
  await expect(visible.first()).toContainText('LibreLane 3.0.0');
  await expect(visible.filter({hasText:'Basilisk'})).toHaveCount(1);
  await expect(visible.locator('[data-edge=yosys]')).toHaveCount(4);
  const shared=await browser.newPage();
  try {
    await shared.goto(page.url());
    await expect(shared.locator('.network:visible .matched')).toHaveCount(8);
  } finally { await shared.close() }
  await chooseTechnology(page,'risc-v');
  await expect(visible).toHaveCount(1);
  await expect(visible).toContainText('Basilisk');
  await page.reload();
  await switchLanguage(page);
  await expect(visible).toHaveAttribute('data-case','basilisk-release');
  await visible.locator('a[href*="/events/"]').click();
  await page.locator('.crumb').click();
  await expect(visible).toHaveCount(1);
  await chooseTechnology(page,'ics55');
  await expect(visible).toHaveCount(0);
  await expect(page.locator('[data-match]')).toContainText('No single case');
  await page.goBack();
  await expect(visible).toHaveCount(1);
  await page.locator('[data-clear-uses]').click();
  await expect(page.locator('#tech-case')).toBeVisible();
});

test('keep evidence qualifications on the ICS55 route and fail closed on obsolete targets',async({page})=>{
  await page.goto('en/landscape/?uses=ics55,withdrawn');
  await expect(page.locator('.network:visible')).toHaveCount(0);
  await expect(page.locator('[data-match]')).toContainText('unavailable');
  await page.goto('en/wiki/ics55/');
  await page.locator('a[href*="uses=ics55"]').click();
  const item=page.locator('.network:visible');
  await expect(item).toHaveAttribute('data-case','ecos-first-results');
  await expect(item).toContainText('YSYX-8');
  await item.locator('a[href*="/tapeouts/ecos-55-first/"]').click();
  await expect(page.locator('[data-stage="tested"]')).toContainText('anomalies');
  await page.locator('.crumb').click();
  await expect(item).toHaveAttribute('data-case','ecos-first-results');
});

test('compare a child and host once, keep directory filters and edit with keyboard',async({page})=>{
  await page.goto('zh/tapeouts/tt01/');
  await page.locator('[data-add-run]').click();
  const picker=page.locator('#compare select');
  await expect(page.locator('#compare [role=status]')).toContainText('再选一个');
  await picker.focus();
  await picker.press('g');
  await expect(page.locator('.compare-total')).toContainText('152');
  await expect(page.locator('[data-field=name]')).toContainText('Google MPW7');
  await page.locator('.run-select input').fill('TT02');
  await page.locator('#run-tt02').click();
  await page.locator('[data-add-run]').click();
  await expect(page.locator('.compare-total')).toContainText('317');
  await expect(picker).toBeDisabled();
  await switchLanguage(page);
  await expect(page.locator('.run-select input')).toHaveValue('TT02');
  await page.getByRole('button',{name:'Remove Google MPW7'}).press('Enter');
  await expect(picker).toBeFocused();
  await page.locator('#compare button').filter({hasText:'Clear'}).press('Space');
  await expect(page.locator('#compare dl')).toHaveCount(0);
  await expect(page.locator('.run-select input')).toHaveValue('TT02');
});

test('replicate a comparison across browsers, preserve unknowns and stage evidence',async({page,browser})=>{
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{
    value:{writeText:async(text:string)=>{document.documentElement.dataset.copied=text}},
  }));
  await page.goto('zh/tapeouts/?compare=tt01,tt02,ecos-55-first');
  await expect(page.locator('.compare-total')).toContainText('317');
  await switchLanguage(page);
  await page.reload();
  await page.locator('#compare [data-share]').click();
  await expect(page.locator('html')).toHaveAttribute('data-copied',page.url());
  const shared=await browser.newPage();
  try {
    await shared.goto(page.url());
    const count=shared.locator('[data-field=submissions]');
    await expect(count.locator('[data-column=tt02] strong')).toHaveText('165');
    await expect(count.locator('[data-column=ecos-55-first]')).toContainText('Unknown');
    await expect(shared.locator('[data-field=stages] [data-column=tt02]')).toContainText('164');
    await expect(shared.locator('[data-field=stages] [data-column=ecos-55-first]')).toContainText('anomalies');
    const process=shared.locator('[data-field=process]');
    const citations={
      tt01:'https://tinytapeout.com/news/tt01-launch/',
      tt02:'https://tinytapeout.com/chips/tt02/',
      'ecos-55-first':'https://openecos.com/en/news/20260922_1st_55nm_tapeout_results',
    };
    for(const [id,url] of Object.entries(citations)){
      await expect(process.locator('[data-column='+id+'] a')).toHaveAttribute('href',url);
    }
  } finally { await shared.close() }
  await page.goto('en/tapeouts/tt02/?compare=tt01,tt01,obsolete&viewkey=private');
  await page.locator('[data-add-run]').click();
  await expect(page.locator('.compare-total')).toContainText('317');
  await page.goto('en/tapeouts/?compare=tt10,tt10,withdrawn,tt01,mpw7,tt02&viewkey=private#ignored');
  await page.locator('#compare [data-share]').click();
  await expect(page.locator('html')).toHaveAttribute('data-copied',/tapeouts\/\?compare=tt10%2Ctt01%2Cmpw7$/);
  await expect(page.locator('#compare [role=status]')).toContainText('Duplicate');
  await expect(page.locator('#compare [role=status]')).toContainText('unavailable');
  await expect(page.locator('#compare [role=status]')).toContainText('first three');
  await expect(page.locator('[data-field=status] [data-column=tt10]')).toContainText('Cancelled');
  await expect(page.locator('[data-field=window] [data-column=tt10]')).toContainText('Unknown');
  await expect(page.locator('.compare-total')).toContainText('152');
});
