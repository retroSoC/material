import {expect,test} from '@playwright/test';
import {languages} from '../../schemas/archive';

for(const lang of languages){
  test(lang+' · filter five event types and return to the exact entry',async({page})=>{
    test.setTimeout(90000);
    for(const [event,params,id] of [
      ['ecos-first-results','year=2026&topic=Ana1+PLL','first-run-ecos-t2'],
      ['librelane-3','project=sg13cmos5l&year=2026','librelane-30-chip'],
      ['yosys-thesis','year=2013&org=fsic-org-tu-wien&q=Wolf','yosys-bachelor-2013'],
      ['chipathon-2022','topic=54+22+8&year=2022','chipathon-2022-counts'],
      ['cmu-course','year=2023&project=cocotb','cmu-lab-5'],
    ]){
      await page.goto(lang+'/program/?edition='+event+'&'+params);
      const row=page.locator('[data-results] a');
      await expect(row).toHaveCount(1);
      await expect(row).toHaveAttribute('href',new RegExp('/details/'+id+'/$'));
      await row.click();
      await expect(page.locator('[data-program-detail="'+id+'"] .program-evidence a').first()).toBeVisible();
      await page.locator('.program-bar a').first().click();
      await expect(page).toHaveURL(new RegExp('/events/'+event+'/#session-'+id+'$'));
      await expect(page.locator('#session-'+id)).toBeInViewport();
    }
  });

  test(lang+' · trace evidence forward and back without promoting an indirect claim',async({page})=>{
    test.setTimeout(60000);
    for(const [root,steps] of [
      ['fsic-2025-s014',['wiki/greyhound','wiki/yosys','details/yosys-bachelor-2013']],
      ['fsic-2025-s057',['wiki/librelane','details/librelane-30-chip','wiki/sg13cmos5l']],
    ] as const){
      await page.goto(lang+'/details/'+root+'/');
      const trail=page.locator('[data-trail-root="'+root+'"]');
      for(const step of steps){
        const next=trail.locator('a[href$="/'+step+'/"]').first();
        await next.click();
        await expect(page).toHaveURL(new RegExp('/'+step+'/$'));
        await expect(trail.locator('strong').first()).toBeVisible();
        await expect(trail.locator('.trail-source').first()).toHaveAttribute('href',/^https:/);
      }
      await trail.locator('a[href$="/details/'+root+'/"]').click();
      await expect(page.locator('[data-program-detail="'+root+'"]')).toBeVisible();
    }
  });
}
