import { navigate } from './navigation';
import { expect, test } from '@playwright/test';
import { loadArchive } from '../../tools/archive';

const data = loadArchive();

test('filter the directory, visit a child and host, and return to the same bilingual selection', async ({ page }) => {
  await page.goto('zh/');
  await navigate(page, 'tapeouts');
  // The server-rendered rows exist before the filter listeners run.
  await page.waitForURL(/zh\/tapeouts\/$/,{waitUntil:'load'});
  const lines = page.locator('.run-line:visible');
  await expect(lines).toHaveCount(data.tapeouts.length);
  const selected = page.locator('#run-tt01');
  for (const [name, value] of [['year','2022'],['platform','Google MPW'],['process','SKY130'],['status','submitted']]) {
    const field=page.locator('select[name='+name+']');
    await field.selectOption(value);
    await expect(field).toHaveValue(value);
    await expect.poll(()=>new URL(page.url()).searchParams.get(name)).toBe(value);
  }
  await expect(lines).toHaveCount(1);
  const query=/year=2022&platform=Google\+MPW&process=SKY130&status=submitted/;
  await expect(selected).toHaveAttribute('href',query);
  await selected.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('h1')).toHaveText('TT01');
  await expect(page.locator('[data-submissions]')).toHaveText('152');
  await expect(page.locator('.event-row time')).toHaveCount(2);
  await expect(page.locator('.report-list')).toContainText('2022 年 9 月 4 日');
  await expect(page.locator('.language')).toHaveAttribute('href',query);
  await page.locator('.language').click();
  await expect(page.locator('.facts .run-link')).toHaveAttribute('href',query);
  await page.locator('.facts .run-link').click();
  await expect(page.locator('h1')).toHaveText('Google MPW7');
  await expect(page.locator('[data-submissions]')).toHaveCount(0);
  await expect(page.locator('.run-children a')).toHaveAttribute('href',query);
  await page.locator('.run-children a').click();
  await expect(page.locator('.crumb')).toHaveAttribute('href',/#run-tt01$/);
  await page.locator('.crumb').click();
  await expect(page).toHaveURL(/en\/tapeouts\/\?year=2022&platform=Google\+MPW&process=SKY130&status=submitted#run-tt01$/);
  await expect(selected).toBeFocused();
  await page.reload();
  await expect(lines).toHaveCount(1);
  await page.locator('.run-select input').fill('absent9999');
  await expect(page.locator('.run-empty')).toBeVisible();
  await page.locator('.run-empty button').click();
  await expect(lines).toHaveCount(data.tapeouts.length);
});

test('search finds the exact run and keeps a cancelled proposal out of the count', async ({page}) => {
  await page.goto('en/');
  await page.locator('.launch-search').click();
  await page.locator('#lookup-query').fill('TT10');
  await page.locator('#lookup a[href$="/en/tapeouts/tt10/"]').click();
  await expect(page.locator('.run-state')).toHaveText('Cancelled');
  await expect(page.locator('[data-submissions]')).toHaveCount(0);
  await page.locator('.event-row').click();
  await expect(page.locator('a[href$="/tapeouts/tt10/"]')).toHaveText('TT10');
  await page.goto('en/tapeouts/?year=unknown&status=cancelled&process=unknown');
  await expect(page.locator('#run-tt10')).toBeVisible();
  await expect(page.locator('#run-tt10 time')).toHaveCount(0);
  await page.goto('en/tapeouts/?year=2023');
  await expect(page.locator('#run-tt03 time')).toHaveAttribute('datetime','2023-04');
});

test('call dates change availability without inventing a submission', async ({page}) => {
  await page.clock.setFixedTime(new Date('2027-03-08T00:00:00Z'));
  await page.goto('en/tapeouts/?status=open&year=2027');
  await expect(page.locator('#run-ttihp27a .run-state')).toHaveText('Due today');
  await page.clock.setFixedTime(new Date('2027-03-09T00:00:00Z'));
  await page.reload();
  await expect(page.locator('#run-ttihp27a')).toBeHidden();
  await page.locator('select[name=status]').selectOption('closed');
  await page.locator('#run-ttihp27a').click();
  await expect(page.locator('.run-state')).toHaveText('Closed');
  await expect(page.locator('.run-window time').last()).toHaveAttribute('datetime','2027-03-08');
  await expect(page.locator('[data-submissions]')).toHaveCount(0);
});

test('native reset clears the URL and host navigation restores the selected child', async ({page}) => {
  await page.goto('zh/tapeouts/');
  await page.locator('[name=year]').selectOption('2022');
  await page.locator('#run-tt01').click();
  await page.locator('.facts .run-link').click();
  await page.locator('.language').click();
  await page.locator('.crumb').click();
  await expect(page).toHaveURL(/en\/tapeouts\/\?year=2022#run-tt01$/);
  await expect(page.locator('#run-tt01')).toBeFocused();
  await page.locator('.run-select button[type=reset]').click();
  await expect(page).toHaveURL(/en\/tapeouts\/$/);
  await expect(page.locator('.run-line:visible')).toHaveCount(data.tapeouts.length);
  await expect(page.locator('.language')).toHaveAttribute('href', /zh\/tapeouts\/$/);
});
