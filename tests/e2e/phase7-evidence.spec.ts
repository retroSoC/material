import { switchLanguage } from './navigation';
import {test,expect} from '@playwright/test';

test('follow a named role and keep demonstration and design credits separate',async({page})=>{
  await page.goto('zh/wiki/sylvain-munaut/');
  const entry=page.locator('[data-contributor=sylvain-munaut]');
  await expect(entry).toContainText('演示');
  await entry.locator('div a').click();
  await expect(page.locator('.contributions li')).toHaveCount(2);
  await switchLanguage(page);
  await expect(entry).toContainText('receiver');
  const mixer=page.locator('[data-contributor=kolos-koblasz]');
  await expect(mixer).toContainText('Gilbert');
  await expect(mixer.locator('.role-source')).toHaveAttribute('href',/hackaday\.com/);
  await mixer.locator('div a').press('Enter');
  await expect(page.locator('h1')).toContainText('Kolos');
  await expect(page.locator('.contributions li')).toHaveCount(1);
});

test('early history, version-specific tool edges and submission cutoffs',async({page})=>{
  await page.goto('en/timeline/?year=2002');
  const row=page.locator('#entry-verilator-cpp-rewrite');
  await expect(row.locator('time')).toHaveAttribute('datetime','2002');
  await row.click();
  await expect(page.locator('.source-link').first()).toHaveAttribute('href',/verilator.org/);
  await page.goto('en/landscape/?uses=librelane,gf180mcu');
  const visible=page.locator('.network:visible');
  await expect(visible).toHaveCount(1);
  await expect(visible).toContainText('3.0.0.dev45');
  await expect(visible.locator('[data-edge=librelane] .citation')).toHaveAttribute('href',/039\.html/);
  await page.goto('en/tapeouts/ttsky25a/');
  const stage=page.locator('[data-stage=submitted]');
  await expect(stage).toContainText('CI2509');
  await switchLanguage(page);
  await expect(stage).toContainText('查阅日');
});
