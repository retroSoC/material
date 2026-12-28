import { expect, test } from '@playwright/test';

test('Taiwanese headings, evidence grades and circuit categories retain their meaning', async ({ page }) => {
  await page.goto('zh-tw/');
  await expect(page.getByText('歷史里程碑', { exact: true }).first()).toBeAttached();
  await expect(page.locator('body')).not.toContainText('第第一手');
  await page.goto('zh-tw/atlas/');
  await expect(page.locator('.atlas-foot')).toContainText('只會改變顯示範圍');
  await page.goto('zh-tw/landscape/');
  await expect(page.locator('.land-roles')).toContainText('類比與混合訊號');
  await expect(page.locator('.land-roles')).toContainText('系統單晶片');
  await page.goto('zh-tw/wiki/sg13-pll/');
  await expect(page.locator('main')).toContainText('相位雜訊');
});

test('source credits display in Taiwan Chinese and remain findable by their original names', async ({ page }) => {
  await page.goto('zh-tw/sources/');
  const input = page.locator('.source-filters input[name=q]');
  for (const [id, text, original] of [
    ['hanyang-catalog', '韓國國會圖書館', '韩国国会图书馆'],
    ['pcl-shenzhen', '南方日報', '南方日报'],
  ]) {
    const source = page.locator('#' + id);
    await input.fill('no-such-institution-987654');
    await expect(source).toBeHidden();
    await input.fill(original);
    await expect(source).toBeVisible();
    await expect(source.locator('.byline')).toContainText(text);
    await expect(source.locator('.byline')).not.toContainText(original);
    await input.fill(text);
    await expect(source).toBeVisible();
  }
});
