import {expect,test} from '@playwright/test';
import {languages} from '../../schemas/archive';
import {switchLanguage} from './navigation';

for(const [i,lang] of languages.entries()){
  test(lang+' · trace the exact GF 0.2 entry from project to run and back through the event',async({page})=>{
    const view=page.locator('[data-design-link=ttgf0p2-039-tinyqv]');
    await page.goto(lang+'/wiki/tinyqv/');
    await expect(view.locator('.slot')).toHaveText('#039');
    await expect(view.locator('summary').first()).toContainText('05c3ee5be9');
    await view.locator('[data-design-run]').press('Enter');
    await expect(page).toHaveURL(/tapeouts\/ttgf0p2\/#design-ttgf0p2-039-tinyqv$/);
    await switchLanguage(page,languages[(i+1)%languages.length]);
    await expect(page).toHaveURL(/#design-ttgf0p2-039-tinyqv$/);
    await view.locator('[data-design-event]').click();
    await expect(page).toHaveURL(/events\/tinyqv-gf02\/#design-ttgf0p2-039-tinyqv$/);
    await view.locator('.proofs summary').click();
    await expect(view.locator('[data-design-ref=tinyqv-039-pin]')).toHaveAttribute('href',/commit_id\.json$/);
    await view.locator('[data-design-project]').click();
    await expect(page).toHaveURL(/wiki\/tinyqv\/#design-ttgf0p2-039-tinyqv$/);
  });
  test(lang+' · distinguish components, an intention, and board test exceptions',async({page})=>{
    await page.goto(lang+'/wiki/tt-sdr/');
    await expect(page.locator('[data-design-run]')).toHaveCount(2);
    await expect(page.locator('[data-design-run=tt07]')).toBeVisible();
    await expect(page.locator('[data-design-run=tt06]')).toBeVisible();
    await page.goto(lang+'/tapeouts/tt10/');
    await expect(page.locator('[data-design-stage=planned]')).toHaveCount(1);
    await expect(page.locator('[data-submissions]')).toHaveCount(0);
    await page.goto(lang+'/tapeouts/ecos-55-first/');
    await expect(page.locator('[data-design-link]')).toHaveCount(5);
    const c3=page.locator('[data-design-link=ysyx-8-c3]');
    await expect(c3.locator('.slot')).toHaveText('#SoC2');
    await expect(c3.locator('.claim p')).toContainText('UART1');
    await expect(page.locator('[data-design-project=ecos-factory-ip]')).toHaveCount(2);
    await page.goto(lang+'/wiki/uoft-asic/');
    await expect(page.locator('[data-design-stage=returned]')).toHaveCount(1);
    await expect(page.locator('[data-design-stage=submitted]')).toHaveCount(2);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  });
}
