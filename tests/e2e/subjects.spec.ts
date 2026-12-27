import {test,expect} from '@playwright/test';

test('an entity scope survives a shared event, both stories, keyboard return and locale change',async({page})=>{
  await page.goto('zh/wiki/risc-v/');
  await expect(page.locator('.destinations strong')).toHaveText(['13','9','4','3']);
  await expect(page.locator('[data-subject-events=primary] .event-row')).toHaveCount(13);
  await expect(page.locator('[data-subject-events=related] .event-row')).toHaveCount(9);
  await page.locator('[data-scope=related]').press('Enter');
  const event=page.locator('#entry-basilisk-release');
  await expect(page.locator('[data-entry]:visible')).toHaveCount(9);
  await expect(event).toHaveAttribute('href',/entity=risc-v&scope=related/);
  await event.press('Enter');
  const stories=page.locator('.story .report-list a');
  await expect(stories).toHaveCount(2);
  await expect(stories.first()).toHaveAttribute('href',/scope=related/);
  await stories.first().click();
  await expect(page.locator('.peer-report .report-list a')).toHaveAttribute('href',/scope=related/);
  await page.locator('.peer-report .report-list a').click();
  await expect(page.locator('.language')).toHaveAttribute('href',/scope=related/);
  await page.locator('.language').click();
  await expect(page.locator('.crumb')).toHaveAttribute('href',/scope=related#entry-basilisk-release/);
  await page.locator('.crumb').click();
  await expect(event).toBeFocused();
  await page.reload();
  await expect(page.locator('[data-entry]:visible')).toHaveCount(9);
  await page.locator('select[name=scope]').selectOption('primary');
  await expect(page.locator('[data-entry]:visible')).toHaveCount(13);
});

test('news scope, unavailable IDs, conflicting conditions and retroSoC proposal',async({page})=>{
  await page.goto('en/news/?entity=ecos');
  await expect(page.locator('[data-entry]:visible')).toHaveCount(9);
  await page.locator('[value=events]').check();
  await expect(page.locator('[data-count]')).toContainText('9 distinct reports');
  await page.goto('zh/timeline/?entity=retrosoc&project=yosys');
  await expect(page.locator('.invalid-subject')).toBeVisible();
  await expect(page.locator('[data-entry]:visible')).toHaveCount(0);
  await page.locator('.language').click();
  await expect(page.locator('.invalid-subject')).toBeVisible();
  await page.goto('zh/news/?entity=missing-entry');
  await expect(page.locator('.invalid-subject')).toBeVisible();
  await page.locator('[data-clear]').click();
  await expect(page.locator('.invalid-subject')).toBeHidden();
  await page.goto('zh/wiki/retrosoc/');
  await page.locator('[data-scope=primary]').click();
  await expect(page.locator('[data-entry]:visible')).toHaveCount(2);
  await page.locator('#entry-retrosoc-plan').click();
  await expect(page.locator('.cancelled')).toHaveCount(1);
  await expect(page.locator('h1')).toContainText('计划');
});

test('opening the selected entry returns to the same control, year, scope and mode',async({page})=>{
  for (const [section,filters] of [
    ['timeline','year=2024&entity=risc-v&scope=related'],
    ['news','entity=risc-v&scope=related&view=events'],
  ]) {
    await page.goto('zh/'+section+'/?'+filters);
    const open=page.locator('#entry-subject-link');
    await expect(open).toBeVisible();
    await open.press('Enter');
    await expect(page.locator('.language')).toHaveAttribute('href',/at=subject-link/);
    await page.locator('.language').click();
    await expect(page.locator('.crumb')).toHaveAttribute('href',new RegExp('en/'+section+'/\\?'+filters+'#entry-subject-link$'));
    await page.locator('.crumb').click();
    await expect(open).toBeFocused();
    await expect(page.locator('select[name=scope]')).toHaveValue('related');
    if(section==='timeline') await expect(page.locator('[data-entry]:visible')).toHaveCount(3);
    else await expect(page.locator('.coverage')).toBeVisible();
  }
});

test('missing, invalid or repeated refinements cannot broaden a subject query',async({page})=>{
  for(const extra of ['year=9999','topic=invalid','region=retired','year=2024&year=2025','yearBasis=unknown']){
    await page.goto('zh/news/?entity=risc-v&scope=related&'+extra);
    await expect(page.locator('.invalid-subject')).toBeVisible();
    await expect(page.locator('[data-entry]:visible')).toHaveCount(0);
    await page.locator('.language').click();
    await expect(page.locator('.invalid-subject')).toBeVisible();
    await expect(page.locator('[data-entry]:visible')).toHaveCount(0);
  }
});
