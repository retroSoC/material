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

test('run comparison from a design keeps existing picks, filters and capacity',async({page})=>{
  for (const picks of ['tt05,tt07','tt05,tt07,tt03']){
    const ids=kian+','+tiny;
    await page.goto('en/tapeouts/?compare='+picks+'&compareDesigns='+ids+'&designStage=listed#design-compare');
    await cell(page,'run',kian).locator('a').first().click();
    await page.locator('[data-add-run]').click();
    expect(query(page).get('compare')).toBe(picks==='tt05,tt07'?picks+',tt06':picks);
    expect(query(page).get('compareDesigns')).toBe(ids);
    expect(query(page).get('designStage')).toBe('listed');
  }
});

test('event translations preserve exact correction scope independently of breadcrumbs',async({page})=>{
  for(const [from,ids] of [['designs',[kian]],['atlas',[kian,tiny]],['landscape',[kian]]] as const){
    const params=new URLSearchParams({from});
    for(const id of ids)params.append('design',id);
    await page.goto('en/events/kianv-dual-boot/?'+params.toString()+'#correction');
    await expect(page.locator('#correction dialog')).toBeVisible();
    await page.locator('#correction dialog header button').click();
    await switchLanguage(page,'ja');
    expect(query(page).getAll('design')).toEqual(ids);
    await expect(page.locator('.crumb')).not.toHaveAttribute('href',/[?&]design=/);
    if(!await page.locator('#correction dialog').isVisible())await page.locator('#correction summary').click();
    if(ids.length===1)await expect(page.locator('#correct-design')).toHaveValue(kian);
    else await expect(page.locator('#correct-source')).toBeDisabled();
  }
});

test('adding a design from a run detail keeps run and design selections',async({page})=>{
  for(const picks of [pair,pair+',ysyx-8-c1']){
    await page.goto('en/tapeouts/tt06/?compare=tt06,tt07&compareDesigns='+picks+'#design-'+kian);
    await page.locator('[data-design-add="'+kian+'"]').click();
    expect(query(page).get('compare')).toBe('tt06,tt07');
    expect(query(page).get('compareDesigns')).toBe(picks===pair?pair+','+kian:picks);
  }
});

test('a late resource cannot clear focus on return to the design comparison',async({page})=>{
  // Hold load past the first paint, without a sleep or a network dependency.
  let release!:()=>void;
  const gate=new Promise<void>(resolve=>{release=resolve});
  await page.route('**/late-comparison.svg',async route=>{
    await gate;
    await route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg"/>'});
  });
  await page.addInitScript(()=>{
    document.addEventListener('DOMContentLoaded',()=>{
      const img=document.createElement('img');
      img.hidden=true;
      img.src='late-comparison.svg';
      document.body.append(img);
    });
  });
  try{
    await page.goto('ja/tapeouts/?compareDesigns='+pair+'#design-compare',{waitUntil:'domcontentloaded'});
    await page.locator('[data-design-matrix]').waitFor();
    await page.evaluate(()=>new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    expect(await page.evaluate(()=>document.readyState)).toBe('interactive');
  }finally{release()}
  await page.waitForLoadState('load');
  await expect(page.locator('#design-compare > summary')).toBeFocused();
  expect(query(page).get('compareDesigns')).toBe(pair);
});
