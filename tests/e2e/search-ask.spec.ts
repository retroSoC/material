import { expect, test } from '@playwright/test';

test('select the event year without changing publication dates or legacy links',async({page})=>{
  await page.goto('zh/news/?year=2022');
  const record=page.locator('#entry-tt02-fab-news');
  await expect(record).toBeHidden();
  await page.locator('[name=yearBasis][value=event]').press('Space');
  await expect(record).toBeVisible();
  await expect(record.locator('time')).toHaveAttribute('datetime','2023-01-02');
  await expect(record.locator('.event-dates')).toContainText('2022-12-02');
  await page.reload();
  await record.click();
  await page.locator('.language').click();
  await page.locator('.crumb').click();
  await expect(record).toBeFocused();
  await expect(page.locator('[name=yearBasis][value=event]')).toBeChecked();
  await expect(page).toHaveURL(/year=2022&yearBasis=event#entry-tt02-fab-news$/);
  await page.locator('[name=yearBasis][value=published]').press('Space');
  await expect(record).toBeHidden();
  await expect(page).toHaveURL(/news\/\?year=2022$/);
  await page.goto('en/news/?year=undated');
  await expect(page.locator('[data-entry]:visible')).toHaveCount(2);
  await page.goto('en/news/?yearBasis=event&year=2024&topic=community');
  await expect(page.locator('#entry-librelane-news')).toBeHidden();
  await page.locator('.filter-panel .reset').click();
  await expect(page.locator('[name=yearBasis][value=published]')).toBeChecked();
  await expect(page).toHaveURL(/news\/$/);
});

test('the default keyword shortcut and an unsigned draft never request question data', async({page})=>{
  const requests:string[]=[];
  page.on('request',r=>requests.push(r.url()));
  await page.goto('en/');
  await page.keyboard.press('/');
  await expect(page.locator('#lookup-query')).toBeFocused();
  await page.fill('#lookup-query','XiangShan');
  await expect(page.locator('#lookup li a').first()).toHaveAttribute('href',/wiki\/xiangshan\//);
  expect(requests.filter(u=>u.includes('/api/v1/'))).toEqual([]);
  await page.locator('#ask-mode').press('Enter');
  await expect(page.locator('#ask-query')).toBeFocused();
  await page.locator('#ask-query').fill('private-example-73921');
  await page.keyboard.press('Enter');
  await expect(page.locator('.ask-feedback')).toContainText('draft preview');
  await page.locator('#search-mode').click();
  await expect(page.locator('#lookup-query')).toHaveValue('XiangShan');
  await page.keyboard.press('Escape');
  await expect(page.locator('.launch-search')).toBeFocused();
  expect(requests.filter(u=>u.includes('/api/v1/') || u.includes('73921'))).toEqual([]);
});
