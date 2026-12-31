import {expect,test,type Page} from '@playwright/test';
import {languages} from '../../schemas/archive';
import {switchLanguage} from './navigation';

const tiny='ttgf0p2-039-tinyqv', vga='ttgf0p2-033-vga', kian='tt06-910-kianv';
const pair=tiny+','+vga;
const pick=(page:Page,id:string)=>page.locator('[data-compare-design="'+id+'"]');
const cell=(page:Page,field:string,id=tiny)=>
  page.locator('[data-instance-field="'+field+'"] [data-design-column="'+id+'"]');
const query=(page:Page)=>new URL(page.url()).searchParams;

for(const lang of languages){
  test(lang+' · compare designs by entry, revision and claim with exact references',async({page})=>{
    await page.goto(lang+'/tapeouts/?compareDesigns='+pair+'#design-compare');
    await expect(page.locator('[data-design-matrix]')).toBeVisible();
    await expect(cell(page,'run')).toContainText('#039');
    await expect(cell(page,'run',vga)).toContainText('#033');
    await expect(cell(page,'revision')).toContainText('05c3ee5be9221ce617564e19ce953a90410641c7');
    await expect(cell(page,'identity').locator('a')).toHaveAttribute('href',/wiki\/tinyqv\/\?.*#design-ttgf0p2-039-tinyqv$/);
    await cell(page,'claims').locator('summary').first().press('Enter');
    await expect(cell(page,'claims').locator('[data-dc-reference]').first()).toBeVisible();
    await expect(cell(page,'follow').locator('[data-design-follow]')).toHaveAttribute('href',/resources\/\?design=ttgf0p2-039-tinyqv#following$/);
    await expect(cell(page,'follow').locator('[data-run-follow]')).toHaveAttribute('href',/resources\/\?run=ttgf0p2#following$/);
    await expect(cell(page,'claims').locator('[data-design-correction]').first()).toHaveAttribute('href',/\?design=ttgf0p2-039-tinyqv#correction$/);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  });
}

test('keyboard selection, language switch and return from a design keep order',async({page})=>{
  await page.goto('en/tapeouts/#design-compare');
  for(const id of [tiny,vga,kian])await pick(page,id).press('Space');
  await expect(page.locator('[data-design-matrix]')).toBeFocused();
  await expect(pick(page,'ysyx-8-c2')).toBeDisabled();
  await expect(cell(page,'claims',kian).locator('[data-dc-event]')).toHaveCount(2);
  await page.goBack();
  await expect(page.locator('[data-design-selected]')).toHaveText('2');
  await cell(page,'run').locator('a').first().press('Enter');
  await expect(page.locator('#design-'+tiny)).toBeVisible();
  await switchLanguage(page,'ja');
  await expect(page.locator('#design-'+tiny)).toBeVisible();
  expect(query(page).get('from')).toEqual('designs');
  await page.locator('.crumb').click();
  await expect(page.locator('#design-compare > summary')).toBeFocused();
  expect(query(page).get('compareDesigns')).toEqual(pair);
  await page.reload();
  await expect(cell(page,'run')).toContainText('#039');
});

test('stage filters narrow observations and retain mismatched picks for explicit recovery',async({page})=>{
  await page.goto('en/tapeouts/?compareDesigns='+kian+','+tiny+'&designStage=listed#design-compare');
  await expect(cell(page,'claims',kian).locator('[data-dc-event]')).toHaveCount(1);
  await page.locator('select[name=designStage]').selectOption('tested');
  await expect(page.locator('[data-design-mismatch]')).toBeVisible();
  await expect(page.locator('[data-design-matrix]')).toBeHidden();
  await expect(page.locator('[data-share-designs]')).toBeHidden();
  await page.locator('[data-reset-designs]').click();
  await expect(cell(page,'claims',kian).locator('[data-dc-event]')).toHaveCount(2);
  await page.locator('[data-clear-designs]').click();
  await page.locator('select[name=designProject]').selectOption('kianv');
  await page.locator('select[name=designRun]').selectOption('tt06');
  await expect(pick(page,kian)).toBeVisible();
  await expect(pick(page,tiny)).toBeHidden();
});

test('invalid design queries stay invalid across translations',async({page})=>{
  await page.goto('en/tapeouts/?compareDesigns='+pair+','+tiny+'&designRole=design&designRole=design#design-compare');
  await expect(page.locator('[data-design-invalid]')).toBeVisible();
  await switchLanguage(page,'zh-tw');
  expect(query(page).getAll('designRole')).toEqual(['design','design']);
  await page.locator('[data-clear-designs]').click();
  await expect(page.locator('[data-design-invalid]')).toBeVisible();
  await page.locator('[data-reset-designs]').click();
  await expect(page.locator('[data-design-invalid]')).toBeHidden();
});
