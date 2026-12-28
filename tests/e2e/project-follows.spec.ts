import {readFileSync} from 'node:fs';
import {expect,test} from '@playwright/test';
import {languages} from '../../schemas/archive';
import {switchLanguage} from './navigation';

for (const [i,lang] of languages.entries()){
  const next=languages[(i+1)%languages.length];
  test(lang+' · project comparisons need a deliberate save and survive a language switch',async({page})=>{
    await page.goto(lang+'/resources/?compareProjects=tinyqv,yosys,opentitan#following');
    const saved=page.locator('#watch-rules button');
    const matches=page.locator('#watch-items a');
    const preview=page.locator('#watch-samples a');
    await expect(preview).toHaveCount(3);
    await expect(saved).toHaveCount(0);
    await expect(matches).toHaveCount(0);
    await switchLanguage(page,next);
    await expect(page.locator('#watch-mode')).toHaveValue('compareProjects');
    await expect(preview).toHaveCount(3);
    await expect(saved).toHaveCount(0);
    await page.locator('#watch-form button.save').click();
    await expect(saved).toHaveCount(1);
    await expect(matches).toHaveCount(3);
    for (const id of ['opentitan','tinyqv','yosys'])
      await expect(page.locator('#watch-items a[href$="/wiki/'+id+'/#assessment"]')).toHaveCount(1);
    await page.goto(next+'/resources/?compareProjects=opentitan,tinyqv,yosys#following');
    await page.locator('#watch-form button.save').click();
    await expect(saved).toHaveCount(1);
    await page.locator('#watch-compare-2').selectOption('opentitan');
    await expect(page.locator('#watch-form button.save')).toBeDisabled();
    await expect(preview).toHaveCount(0);
    await expect(matches).toHaveCount(3);
    await saved.click();
    await expect(matches).toHaveCount(0);
  });

  test(lang+' · preview and save one same-project intersection',async({page})=>{
    await page.goto(lang+'/resources/?layer=rtl&access=partial#following');
    const samples=page.locator('#watch-samples a');
    await expect(samples).toHaveCount(2);
    await page.locator('#watch-purpose').selectOption('design');
    await page.locator('#watch-roles input[value=soc]').press('Space');
    await page.locator('#watch-roles input[value=ip]').press('Space');
    await expect(samples).toHaveCount(1);
    await expect(samples).toHaveAttribute('href',/\/wiki\/core-v-devkit\/#assessment$/);
    await switchLanguage(page,next);
    await expect(page.locator('#watch-mode')).toHaveValue('conditions');
    await expect(page.locator('#watch-roles input:checked')).toHaveCount(2);
    await expect(page.locator('#watch-rules button')).toHaveCount(0);
    await page.locator('#watch-form button.save').click();
    await expect(page.locator('#watch-items a')).toHaveCount(1);
    const downloaded=page.waitForEvent('download');
    await page.locator('#watch-export').click();
    const file=JSON.parse(readFileSync(await (await downloaded).path(),'utf8'));
    expect(file).toEqual({version:4,rules:[{purpose:'design',layer:'rtl',access:'partial',role:'ip,soc'}]});
    await page.locator('#watch-rules button').click();
    const upload=(version:number)=>page.locator('#watch-file').setInputFiles({
      name:'follow.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...file,version})),
    });
    await upload(3);
    await expect(page.locator('#watch-rules button')).toHaveCount(0);
    await upload(4);
    await expect(page.locator('#watch-items a')).toHaveAttribute('href',/\/wiki\/core-v-devkit\/#assessment$/);
    await page.locator('#watch-items a').click();
    await expect(page.locator('#assessment')).toHaveAttribute('data-purpose','design');
  });
}

test('malformed or unavailable follow links cannot be saved or broadened in translation',async({page})=>{
  for (const query of ['layer=rtl&purpose=design','compareProjects=yosys,missing','role=soc&role=ip',
    'access=partial&layer=rtl&topic=eda','role=eda&layer=rtl&access=partial']){
    await page.goto('en/resources/?'+query+'#following');
    await expect(page.locator('#watch-preview')).toContainText(/invalid|No matching projects/);
    await switchLanguage(page,'zh-tw');
    await expect(page.locator('#watch-preview')).toContainText(/無效|沒有符合/);
    await expect(page.locator('#watch-form button.save')).toBeDisabled();
    await expect(page.locator('#watch-samples a')).toHaveCount(0);
    await expect(page.locator('#watch-rules button')).toHaveCount(0);
  }
});
