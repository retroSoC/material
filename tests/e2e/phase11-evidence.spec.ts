import {expect,test} from '@playwright/test';
import {loadArchive} from '../../tools/archive';
import {languages} from '../../schemas/archive';
import {frozenBaseline} from '../../tools/design-audit';
import {switchLanguage} from './navigation';

const data=loadArchive();
const baseline=frozenBaseline();
const source=(id:string)=>data.sources.find(s=>s.id===id)!;

for(const [i,lang] of languages.entries()){
  test(lang+' · process evidence belongs to the selected shuttle, not a sibling',async({page})=>{
    test.setTimeout(60000);
    for(const id of baseline.inventory.missingProcessSource){
      const run=data.tapeouts.find(t=>t.id===id)!;
      const ref=source(run.processSource!);
      await page.goto(lang+'/tapeouts/'+id+'/');
      const proof=page.locator('[data-process-source]');
      await expect(proof).toHaveAttribute('data-process-source',ref.id);
      await expect(proof).toHaveAttribute('href',ref.url);
      await expect(proof).toContainText(ref.name[lang]);
    }
    await page.goto(lang+'/tapeouts/tt10/');
    await expect(page.locator('[data-process-source]')).toHaveCount(0);
  });
  test(lang+' · audited project references and scopes survive switching languages',async({page})=>{
    for(const id of ['jku-gallery-project','kianv','chip-chat','xiangshan','opentitan']){
      const review=data.entities.find(p=>p.id===id)!.projectReview!;
      const ref=source(review.runSources![0]);
      await page.goto(lang+'/wiki/'+id+'/#assessment');
      await expect(page.locator('#assessment')).toContainText(review.locator[lang]);
      await page.locator('[data-run-reference="'+ref.id+'"]').press('Enter');
      await expect(page.locator('li:target .source-link')).toHaveAttribute('href',ref.url);
      await switchLanguage(page,languages[(i+1)%languages.length]);
      await expect(page.locator('li:target .source-link')).toHaveAttribute('href',ref.url);
    }
  });
}

test('a second report cannot replace the KianV boot evidence or count another entry',async({page})=>{
  await page.goto('en/tapeouts/tt06/#design-tt06-910-kianv');
  const item=page.locator('[data-design-link="tt06-910-kianv"]');
  await expect(item).toHaveCount(1);
  await expect(item.locator('.claim')).toHaveCount(2);
  await expect(item.locator('[data-design-stage=tested] [data-design-event]')).toHaveAttribute('data-design-event','kianv-boot-demo');
  await expect(item.locator('[data-design-stage=listed] [data-design-event]')).toHaveAttribute('data-design-event','kianv-dual-boot');
  await item.locator('[data-design-event=kianv-dual-boot]').click();
  await expect(item.locator('.claim')).toHaveCount(1);
  await expect(item.locator('[data-design-stage=tested]')).toHaveCount(0);
  await item.locator('[data-design-project=kianv]').click();
  await expect(item.locator('.claim')).toHaveCount(2);
});
