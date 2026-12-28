import {expect,test} from '@playwright/test';
import {languages} from '../../schemas/archive';
import {loadArchive} from '../../tools/archive';
import {readFileSync} from 'node:fs';
const baseline=JSON.parse(readFileSync('tests/phase10-v99.json','utf8')) as {noEvent:string[]};

const data=loadArchive();
const actors=new Set(baseline.noEvent);
const entries=data.events.flatMap(event=>(event.contributions??[])
  .filter(c=>actors.has(c.actor)).map(c=>({event,...c})));

for(const lang of languages){
  test(lang+' · all previously disconnected actors have two-way links to their specific evidence',async({page})=>{
    expect(new Set(entries.map(c=>c.actor))).toEqual(actors);
    for(const actor of actors){
      await page.goto(lang+'/wiki/'+actor+'/');
      for(const item of entries.filter(c=>c.actor===actor)){
        const id=item.event.id;
        const box=page.locator('[data-contributor='+actor+']').filter({has:page.locator('a[href*="/events/'+id+'/"]')});
        await expect(box.locator('p')).toHaveText(item.role[lang]);
        await expect(box.locator('.role-source')).toHaveAttribute('href',data.sources.find(s=>s.id===item.source)!.url);
      }
    }
    for(const id of new Set(entries.map(c=>c.event.id))){
      await page.goto(lang+'/events/'+id+'/');
      for(const item of entries.filter(c=>c.event.id===id)){
        const box=page.locator('[data-contributor='+item.actor+']');
        await expect(box.locator('p')).toHaveText(item.role[lang]);
        await expect(box.locator('div a')).toHaveAttribute('href',new RegExp('/wiki/'+item.actor+'/'));
        await expect(box.locator('.role-source')).toHaveAttribute('href',data.sources.find(s=>s.id===item.source)!.url);
      }
    }
  });
}
