import { switchLanguage } from './navigation';
import {test,expect} from '@playwright/test';

test('repository terms and project roles lead to their own evidence',async({page})=>{
  await page.goto('zh/wiki/retrosoc/');
  const source=page.locator('[data-repository="retroSoC/retroSoC"] a');
  await expect(source).toHaveAttribute('href',/707d40eeca.*mgmt_core_wrapper.sv/);
  await expect(page.locator('.disclosure')).toContainText('MulanPSL-2.0');
  await expect(page.locator('.disclosure')).toContainText('投稿意向');
  await page.locator('[data-tag-source=soc]').click();
  await expect(page.locator('li:target .source-link')).toHaveAttribute('href',/^https:\/\//);
  await page.goto('en/wiki/cocotb/');
  await expect(page.locator('[data-maintainers]')).toContainText('Hemperek');
  await page.goto('zh/wiki/openram/');
  await expect(page.locator('[data-maintainers]')).toContainText('VLSIDA');
});

test('a child submission, a manufacturing notice and an individual return have distinct meanings',async({page})=>{
  for(const die of ['ttgf26a','ttgf26b']) {
    await page.goto('zh/tapeouts/'+die+'/');
    await expect(page.locator('[data-stage=submitted]')).toContainText('交给 wafer.space');
    await expect(page.locator('[data-stage=returned]')).toHaveCount(0);
  }
  await page.goto('en/tapeouts/ttihp25a/');
  await expect(page.locator('[data-stage=fabricated]')).toContainText('Swissbit');
  await page.goto('en/tapeouts/ttsky25b/');
  await expect(page.locator('[data-stage=returned]')).toContainText('one project sample');
  await switchLanguage(page);
  await expect(page.locator('[data-stage=returned]')).toContainText('SimProc');
  await page.goto('zh/news/ttsky25b-handoff-news/');
  await expect(page.locator('.event-row time')).toHaveAttribute('datetime','2025-11-10');
  await page.goto('en/news/xiangshan-forks-news/');
  await expect(page.locator('.event-row time')).toHaveAttribute('datetime','2026-12-14');
  await expect(page.locator('.story .facts')).toHaveCount(0);
  await page.locator('.watch-actors summary').click();
  await expect(page.locator('.watch-actors a')).toHaveAttribute('href',/entity=xiangshan&scope=all#following/);
  await page.goto('en/news/yanqihu-silicon/');
  await expect(page.locator('.story .facts dd')).toHaveText(['28 nm','1.3 GHz']);
});
