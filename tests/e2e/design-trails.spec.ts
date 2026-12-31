import {expect,test} from '@playwright/test';
import {languages} from '../../schemas/archive';
import {switchLanguage} from './navigation';

for(const [i,lang] of languages.entries()){
  test(lang+' · trace two shuttle stories from the home guides to their sources and comparisons',async({page})=>{
    await page.goto(lang+'/');
    await page.locator('.guides summary').click();
    await page.locator('.guides a[href*="trail=tt-designs"]').click();
    const tt=page.locator('[data-trail=tt-designs]');
    await expect(tt).toHaveAttribute('open','');
    await expect(tt.locator('[data-chapter]')).toHaveCount(3);
    await expect(tt.locator('[data-guide-design=ttgf0p2-039-tinyqv]')).toContainText('#039');
    await expect(tt.locator('[data-guide-source=tinyqv-layout]')).toHaveAttribute('href',/039\.html$/);
    await expect(tt.locator('[data-guide-design=ttgf0p2-033-vga] a').first()).toHaveAttribute('href',/ttgf0p2\/#design-ttgf0p2-033-vga$/);
    await tt.locator('a[href*="/news/tt-wafer-vga-news/"]').press('Enter');
    await expect(page).toHaveURL(/news\/tt-wafer-vga-news\/\?.*trail=tt-designs/);
    await switchLanguage(page,languages[(i+1)%languages.length]);
    await page.locator('.crumb').click();
    await expect(tt.locator('a[href*="/news/tt-wafer-vga-news/"]')).toBeFocused();
    await expect(tt.locator('[data-guide-compare]')).toHaveAttribute('href',/compareDesigns=ttgf0p2-039-tinyqv,ttgf0p2-033-vga#design-compare$/);

    await page.goto(lang+'/timeline/?trail=ecos-designs#guide-ecos-designs');
    const ecos=page.locator('[data-trail=ecos-designs]');
    await expect(ecos.locator('[data-guide-design]')).toHaveCount(3);
    await expect(ecos.locator('[data-guide-design=ysyx-8-c2]')).toContainText('UART1');
    await expect(ecos.locator('[data-guide-design=ecos-55-t2-pll]')).toContainText('#Ana1');
    await expect(ecos.locator('[data-guide-source=ecos-results]').first()).toHaveAttribute('href',/^https:\/\/openecos\.com\//);
    await expect(ecos.locator('a[href*="/news/ecos-news/"]')).toBeVisible();
    await ecos.locator('[data-guide-design=ysyx-8-c3] a[href*="/wiki/ysyx/"]').click();
    await expect(page.locator('#design-ysyx-8-c3')).toBeVisible();
    await page.locator('.crumb').click();
    await expect(ecos.locator('[data-guide-design=ysyx-8-c3] a[href*="/wiki/ysyx/"]')).toBeFocused();
    await ecos.locator('[data-guide-compare]').click();
    await expect(page).toHaveURL(/compareDesigns=ysyx-8-c2,ysyx-8-c3,ecos-55-t2-pll#design-compare$/);
  });
}
