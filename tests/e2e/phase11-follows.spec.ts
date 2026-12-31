import {expect,test} from '@playwright/test';
import {languages} from '../../schemas/archive';
import {loadArchive} from '../../tools/archive';
import {switchLanguage} from './navigation';

const data=loadArchive();
const event=data.events.find(e=>e.id==='kianv-dual-boot')!;
const design='tt06-910-kianv';
const sibling='tt05-654-kianv';
const tt06=event.designLinks!.find(link=>link.id===design)!;

for(const [i,lang] of languages.entries()){
  test(lang+' · preview an exact design, merge overlapping run notifications and export only preferences',async({page})=>{
    await page.goto(lang+'/resources/?design='+design+'#following');
    const watch=page.locator('#watch-form button.save');
    const items=page.locator('#watch-items a');
    const sample=page.locator('#watch-samples a');
    await expect(page.locator('#watch-mode')).toHaveValue('design');
    await expect(sample).toHaveCount(1);
    await expect(sample).toHaveAttribute('href',/tapeouts\/tt06\/#design-tt06-910-kianv$/);
    await expect(items).toHaveCount(0);
    await switchLanguage(page,languages[(i+1)%languages.length]);
    await expect(page.locator('#watch-design')).toHaveValue(design);
    await expect(page.locator('#watch-rules button')).toHaveCount(0);
    await watch.click();
    await expect(items).toHaveCount(1);
    await page.selectOption('#watch-mode','run');
    await page.selectOption('#watch-run','tt06');
    await expect(page).toHaveURL(/\?run=tt06#following$/);
    await watch.click();
    await expect(page.locator('#watch-rules button')).toHaveCount(2);
    await expect(page.locator('#watch-items a[href$="#design-'+design+'"]')).toHaveCount(1);
    await expect(page.locator('#watch-items a[href$="/tapeouts/tt06/"]')).toHaveCount(1);
    await expect(page.locator('#watch-items a[href$="#design-'+sibling+'"]')).toHaveCount(0);
    const download=page.waitForEvent('download');
    await page.click('#watch-export');
    const stream=await (await download).createReadStream();
    const chunks=[];
    for await(const part of stream)chunks.push(part);
    const bytes=Buffer.concat(chunks);
    expect(JSON.parse(bytes.toString())).toEqual({version:5,rules:[{design},{run:'tt06'}]});
    page.once('dialog',dialog=>dialog.accept());
    await page.click('#watch-clear');
    await expect(items).toHaveCount(0);
    await page.locator('#watch-file').setInputFiles({name:'rules.json',mimeType:'application/json',buffer:bytes});
    await expect(page.locator('#watch-rules button')).toHaveCount(2);
    await expect(page.locator('#watch-items a[href$="#design-'+design+'"]')).toHaveCount(1);
    await items.filter({hasText:'910'}).first().click();
    await expect(page.locator('#design-'+design)).toBeVisible();
  });

  test(lang+' · scope event corrections to a design and its own evidence',async({page})=>{
    await page.goto(lang+'/events/'+event.id+'/?design='+design+'#correction');
    await expect(page.locator('#correction dialog')).toBeVisible();
    await expect(page.locator('#correct-design')).toHaveValue(design);
    const ids=await page.locator('#correct-source option').evaluateAll(options=>options.map(o=>o.getAttribute('data-ref')));
    expect(ids).toEqual(tt06.sources);
    const ref=data.sources.find(s=>s.id==='p99-kianv06-pin')!;
    await page.selectOption('#correct-source',ref.url);
    await expect(page.locator('#correct-original')).toHaveAttribute('href',ref.url);
    await page.fill('#correct-note','Please check the TT06 revision.');
    await page.fill('#correct-url','https://example.org/hardware');
    await page.click('#correction form button[type=submit]');
    const draft=page.locator('#correct-result textarea');
    await expect(draft).toHaveValue(/Design instance\ntt06-910-kianv\n/);
    expect(await draft.inputValue()).toContain(ref.url);
    await expect(page.locator('#correct-result a')).toHaveCount(0);
    await page.selectOption('#correct-design',sibling);
    await expect(page.locator('#correct-result')).toBeHidden();
    await expect(page.locator('#correct-source option[data-ref=p99-kianv06-pin]')).toHaveCount(0);
    await expect(page).toHaveURL(/\?design=tt05-654-kianv#correction$/);
  });
}

test('unavailable or repeated instance links cannot widen to a run or another design',async({page})=>{
  for(const query of ['run=mpw7','run=tt06&design='+design,'design=withdrawn','run=tt06&run=tt07']){
    await page.goto('en/resources/?'+query+'#following');
    await expect(page.locator('#watch-form button.save')).toBeDisabled();
    await expect(page.locator('#watch-samples a')).toHaveCount(0);
    await switchLanguage(page,'ja');
    await expect(page.locator('#watch-form button.save')).toBeDisabled();
  }
  for(const query of ['design=tt-sdr-tt06-adc','design='+design+'&design='+sibling]){
    await page.goto('en/events/'+event.id+'/?'+query+'#correction');
    await expect(page.locator('#correct-source')).toBeDisabled();
    await expect(page.locator('#correct-original')).toBeHidden();
    await expect(page.locator('#correction form button')).toBeDisabled();
  }
});
