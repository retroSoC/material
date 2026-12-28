import { switchLanguage, languageLink } from './navigation';
import { test, expect } from '@playwright/test';

test('a group survives its two reports, language switch and keyboard return',async({page})=>{
  await page.goto('en/news/');
  await expect(page.locator('[data-count]')).toContainText('198');
  await page.locator('[value=events]').check();
  await expect(page.locator('[data-count]')).toHaveText('214 events · 198 distinct reports');
  const group=page.locator('[data-coverage=basilisk-release]');
  await expect(group.locator('li')).toHaveCount(2);
  await group.locator('a[href*="basilisk-paper-news"]').press('Enter');
  await expect(page.locator('.peer-report')).toHaveCount(1);
  await page.locator('.peer-report a[href*="basilisk-platform-news"]').click();
  await switchLanguage(page);
  await expect(page.locator('.peer-report a[href*="basilisk-paper-news"]')).toBeVisible();
  await page.locator('.crumb').click();
  await expect(group.locator('h2 a')).toBeFocused();
  await page.reload();
  await expect(group).toBeVisible();
  await expect(page.locator('[data-coverage=librelane-announcement] li')).toHaveCount(2);
  await expect(page.locator('[data-coverage=openlane2-preview] li')).toHaveCount(2);
  await page.goto('zh/news/librelane-news/');
  await expect(page.locator('.peer-report')).toHaveCount(2);
});

test('home separates clocks and routes through history to the China guide',async({page})=>{
  await page.goto('zh/');
  await expect(page.locator('.edition-strip dd').first()).toHaveText('2026-12-24');
  await expect(page.locator('.edition-strip dd').last()).toHaveText('2026-09-30');
  await page.locator('.guides a').first().click();
  const path=page.locator('[data-trail=origins]');
  await expect(path.locator('li:visible')).toHaveCount(7);
  await path.locator('.jump').first().click();
  await expect(page.locator('#year-1999')).toBeFocused();
  await path.locator('.next-guide').click();
  const stop=page.locator('#entry-stop-china-ysyx-start');
  // A hidden link inside a closed details element cannot receive Enter.
  await expect(stop).toBeVisible();
  await stop.focus();
  await expect(stop).toBeFocused();
  await stop.press('Enter');
  await expect(page).toHaveURL(/zh\/events\/ysyx-start\/\?.*trail=china/);
  await expect(languageLink(page)).toHaveAttribute('href',/en\/events\/ysyx-start\/\?.*trail=china/);
  await switchLanguage(page);
  await expect(page.locator('.crumb')).toHaveAttribute('href',/en\/timeline\/\?trail=china#entry-stop-china-ysyx-start/);
  await page.locator('.crumb').click();
  await expect(page.locator('#entry-stop-china-ysyx-start')).toBeFocused();
});

test('a report previews one rule across languages, only an explicit save follows it',async({page})=>{
  await page.goto('zh/news/tt01-on-mpw7/');
  await page.locator('.offer-list a[href*="topic=fabrication"]').click();
  await switchLanguage(page);
  await expect(page.locator('#watch-project')).toHaveValue('tiny-tapeout');
  await expect(page.locator('#watch-topic')).toHaveValue('fabrication');
  await expect(page.locator('#watch-preview')).toContainText('Choose Follow');
  await expect(page.locator('#watch-rules button')).toHaveCount(0);
  expect(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.includes(':following:')))).toHaveLength(0);
  await page.locator('#watch-form button').click();
  await expect(page.locator('#watch-rules button')).toHaveCount(1);
  await expect(page.locator('#watch-items li')).toHaveCount(1);
  await page.goto('en/resources/?project=missing&topic=eda#following');
  await expect(page.locator('#watch-preview')).toContainText('invalid');
  await expect(page.locator('#watch-form button')).toBeDisabled();
  await switchLanguage(page);
  await expect(page.locator('#watch-form button')).toBeDisabled();
});
