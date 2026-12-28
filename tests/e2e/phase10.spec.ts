import { expect, test } from '@playwright/test';
import { switchLanguage } from './navigation';
import { languages } from '../../schemas/archive';
import { loadArchive } from '../../tools/archive';
import { statistics } from '../../site/src/lib/statistics';

const stats=statistics(loadArchive());
for(const [i,lang] of languages.entries()){
  const next=languages[(i+1)%languages.length];
  test(lang+' · scope and layer survive language changes and detail navigation',async({page})=>{
    await page.goto(lang+'/landscape/?layer=rtl#directory');
    const cards=page.locator('[data-land-item]:visible');
    const layer=stats.byLayer.find(l=>l.key==='rtl')!;
    await expect(cards).toHaveCount(layer.documented);
    await page.locator('select[name=access]').selectOption('partial');
    await expect(page.locator('#project-tropic01')).toBeVisible();
    await expect(page.locator('#project-opentitan')).toBeHidden();
    await switchLanguage(page,next);
    await expect(page.locator('select[name=access]')).toHaveValue('partial');
    await page.locator('select[name=access]').selectOption('open');
    await expect(cards).toHaveCount(layer.open);
    await page.locator('select[name=purpose]').selectOption('design');
    await page.locator('[data-project-id=opentitan] a.purpose').click();
    await expect(page).toHaveURL(/#assessment$/);
    await expect(page.locator('#assessment')).toContainText('33741b2936');
    await page.locator('[data-tag-source=ip]').click();
    await expect(page.locator('li:target .source-link')).toBeVisible();
    await page.locator('.crumb').click();
    await expect(page.locator('select[name=purpose]')).toHaveValue('design');
    await expect(page.locator('select[name=layer]')).toHaveValue('rtl');
    await expect(page.locator('select[name=access]')).toHaveValue('open');
  });

  test(lang+' · applicability and absence of evidence are distinct in Wiki and statistics',async({page})=>{
    await page.goto(lang+'/statistics/');
    for(const row of stats.byLayer){
      await expect(page.locator('[data-stat-layer='+row.key+'] td')).toHaveText(
        [row.open,row.documented,row.unknown,row.na].map(String));
    }
    await page.locator('[data-stat-layer=rtl] a[href*="access=na"]').click();
    await expect(page.locator('#project-design-your-chip')).toBeVisible();
    await page.goto(lang+'/wiki/?purpose=course&layer=rtl&access=na');
    await expect(page.locator('#entry-design-your-chip')).toBeVisible();
    await switchLanguage(page,next);
    await page.locator('#entry-design-your-chip').click();
    await expect(page.locator('#assessment')).toHaveAttribute('data-purpose','course');
    await page.locator('.crumb').click();
    await expect(page.locator('select[name=purpose]')).toHaveValue('course');
    await expect(page.locator('select[name=access]')).toHaveValue('na');
    await page.goto(lang+'/wiki/?layer=rtl&access=unknown');
    await expect(page.locator('#entry-fsic')).toBeHidden();
    await expect(page.locator('[data-entry]:visible')).toHaveCount(stats.byLayer.find(l=>l.key==='rtl')!.unknown);
  });
}
