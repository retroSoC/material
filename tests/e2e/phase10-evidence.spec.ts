import {expect,test} from '@playwright/test';
import {loadArchive} from '../../tools/archive';
import {languages} from '../../schemas/archive';

const data=loadArchive();
for(const lang of languages){
  test(lang+' · benchmark resources and shuttle packages link to their exact records',async({page})=>{
    await page.goto(lang+'/landscape/?purpose=resource#directory');
    await expect(page.locator('#project-verilogeval')).toBeVisible();
    await page.locator('[data-project-id=verilogeval] a.purpose').click();
    await expect(page.locator('#assessment')).toHaveAttribute('data-purpose','resource');
    await page.locator('[data-tag-source=ai]').click();
    await expect(page.locator('li:target .source-link')).toHaveAttribute('href',/arxiv.org\/abs\/2309.07544/);
    for(const id of ['ttgf26g','ttihp26b','ttsky26c']){
      const step=data.tapeouts.find(t=>t.id===id)!.progress!.find(p=>p.stage==='submitted')!;
      const ref=data.sources.find(s=>s.id===step.source)!;
      await page.goto(lang+'/tapeouts/'+id+'/#progress-submitted');
      const card=page.locator('[data-stage=submitted]');
      await expect(card.locator('time')).toHaveAttribute('datetime',ref.published!);
      await expect(card.locator('p')).toHaveText(step.note[lang]);
      await expect(card.locator('.run-link')).toHaveAttribute('href',ref.url);
    }
  });
}
