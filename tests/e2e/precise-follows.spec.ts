import { switchLanguage, languageLink } from './navigation';
import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {loadArchive} from '../../tools/archive';
import {profilesFor} from '../../site/src/lib/profiles';

test('function filters survive a project visit and switch languages independently of topics',async({page})=>{
  const data=loadArchive();
  const roles=profilesFor(data,readFileSync('data/profiles.yaml','utf8')).byEntity;
  const projects=data.entities.filter(p=>p.kind==='project');
  await page.goto('zh/landscape/');
  for(const role of ['ip','soc']) await page.locator('input[name=role][value='+role+']').press('Space');
  const results=page.locator('.land-card:visible');
  await expect(results).toHaveCount(projects.filter(p=>roles.get(p.id)?.includes('ip')&&roles.get(p.id)?.includes('soc')).length);
  await page.locator('#project-tinyqv').click();
  await expect(languageLink(page)).toHaveAttribute('href',/role=ip%2Csoc/);
  await switchLanguage(page);
  await expect(page.locator('.crumb')).toHaveAttribute('href',/role=ip%2Csoc/);
  await page.locator('.crumb').click();
  await expect(page.locator('[name=role]:checked')).toHaveCount(2);
  await page.locator('[name=role][value=unclassified]').press('Space');
  await expect(page.locator('[name=role]:checked')).toHaveCount(1);
  await expect(results).toHaveCount(projects.filter(p=>!roles.has(p.id)).length);
});

test('one precise intersection, bilingual preview, deliberate save and safe import',async({page})=>{
  await page.goto('zh/landscape/?uses=yosys,openroad');
  await page.locator('[data-follow-uses]').click();
  await expect(page.locator('#watch-preview')).toContainText('4 个案例');
  await expect(page.locator('#watch-samples a')).toHaveCount(2);
  await switchLanguage(page);
  await expect(page.locator('#watch-mode')).toHaveValue('uses');
  await expect(page.locator('#watch-rules button')).toHaveCount(0);
  await page.locator('#watch-uses [value=risc-v]').press('Space');
  await expect(page.locator('#watch-preview')).toContainText('1 case');
  await page.locator('#watch-form button').click();
  await page.locator('#watch-form button').click();
  await expect(page.locator('#watch-rules button')).toHaveCount(1);
  const submit=async(version:number,rules:unknown[])=>page.locator('#watch-file').setInputFiles({
    name:'prefs.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version,rules})),
  });
  await submit(2,[{uses:['yosys','no-such-target']}]);
  await expect(page.locator('#watch-summary')).toContainText('Could not save');
  await expect(page.locator('#watch-rules button')).toHaveCount(1);
  await submit(1,[{project:'yosys',topic:'eda'}]);
  await expect(page.locator('#watch-rules button')).toHaveCount(2);
  await submit(2,[{entity:'ecos',scope:'primary'}]);
  await expect(page.locator('#watch-rules button')).toHaveCount(3);
  const downloaded=page.waitForEvent('download');
  await page.locator('#watch-export').click();
  const prefs=JSON.parse(readFileSync(await (await downloaded).path(),'utf8'));
  expect(prefs).toEqual({version:2,rules:[{uses:['openroad','risc-v','yosys']},{project:'yosys',topic:'eda'},{entity:'ecos',scope:'primary'}]});
  await page.goto('en/resources/?uses=yosys,withdrawn#following');
  await expect(page.locator('#watch-preview')).toContainText('invalid');
  await expect(page.locator('#watch-form button')).toBeDisabled();
});

test('a selected event role follows just that entry',async({page})=>{
  await page.goto('zh/news/?entity=risc-v&scope=primary&year=2024');
  await expect(page.locator('.follow-scope')).toHaveAttribute('href',/entity=risc-v&scope=primary#following/);
  await page.locator('.follow-scope').click();
  await expect(page.locator('#watch-mode')).toHaveValue('entity');
  await expect(page.locator('#watch-scope')).toHaveValue('primary');
  await page.locator('#watch-form button').click();
  await expect(page.locator('#watch-rules')).toContainText('作为主体');
});

test('malformed function combinations stay empty across languages',async({page})=>{
  for(const [section,rows] of [['wiki','[data-entry]'],['landscape','.land-card']]){
    await page.goto('zh/'+section+'/?role=&role=eda');
    await expect(page.locator(rows+':visible')).toHaveCount(0);
    await switchLanguage(page);
    await expect(page.locator(rows+':visible')).toHaveCount(0);
  }
});
