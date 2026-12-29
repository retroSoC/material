import { expect, test } from '@playwright/test';
import { languages } from '../../schemas/archive';
import { switchLanguage } from './navigation';

test('Japanese preserves the scope of dates, submissions, cancellations and design observations', async ({page})=>{
  await page.goto('ja/tapeouts/tt02/');
  const stage = page.locator('[data-stage=submitted]');
  await expect(stage).toContainText('164件の設計');
  await expect(stage).toContainText('165件');
  await page.goto('ja/tapeouts/tt10/');
  await expect(page.locator('[data-stage=planned]')).toContainText('応募');
  await expect(page.locator('[data-stage=cancelled]')).toContainText('中止');
  await expect(page.locator('[data-stage=submitted]')).toHaveCount(0);
  await page.goto('ja/events/tt02-closes/');
  await expect(page.locator('main')).toContainText('164件の設計を含むレイアウト');
  await page.goto('ja/events/ttihp26b-closes/');
  await expect(page.locator('main')).toContainText('IHP-2609に123件の設計が提出された');
  await page.goto('ja/events/lisbon-workshop/');
  await expect(page.locator('main')).toContainText('ISEL');
  await expect(page.locator('main')).not.toContainText('リスボン工科大学');
  await page.goto('ja/events/tt09-closes/');
  await expect(page.locator('main')).toContainText('面積利用率は95%');
  await page.goto('ja/events/beyonddrc-study/');
  await expect(page.locator('main')).toContainText('物理ストレス試験');
  await page.goto('ja/wiki/tinyqv/');
  await expect(page.locator('[data-design-link="ttgf0p2-039-tinyqv"]')).toContainText('#039');
  for(const peer of ['en','zh','zh-tw','ja'] as const){
    await switchLanguage(page,peer);
    await expect(page).toHaveURL(new RegExp('/'+peer+'/wiki/tinyqv/$'));
    await expect(page.locator('[data-design-link="ttgf0p2-039-tinyqv"]')).toContainText('#039');
  }
});

test('Japanese display names, full-width IDs and original aliases are searchable in all four languages',async({page})=>{
  for(const lang of languages){
    await page.goto(lang+'/');
    await page.locator('.launch-search').click();
    const q=page.locator('#lookup-query');
    for(const text of ['ＴＴ０２','TT02']){
      await q.fill(text);
      await expect(page.locator('#lookup a[href$="/'+lang+'/tapeouts/tt02/"]')).toHaveCount(1);
    }
    for(const text of ['香山','雁棲湖','YQH','XiangShan']){
      await q.fill(text);
      await expect(page.locator('#lookup a[href$="/'+lang+'/wiki/xiangshan/"]')).toHaveCount(1);
    }
    await q.fill('プロセスデザインキット');
    await expect(page.locator('#lookup li a').first()).toHaveAttribute('href',new RegExp('/'+lang+'/'));
    await page.keyboard.press('Escape');
  }
});

test('Japanese input commits before search navigation or question submission',async({page})=>{
  await page.goto('ja/');
  await page.locator('.launch-search').click();
  const input=page.locator('#lookup-query');
  await input.fill('TT02');
  const hit=page.locator('#lookup a[href$="/ja/tapeouts/tt02/"]');
  await expect(hit).toHaveCount(1);
  await input.dispatchEvent('compositionstart');
  await input.fill('てーぷあうと');
  await input.dispatchEvent('keydown',{key:'ArrowDown',bubbles:true});
  await input.dispatchEvent('keydown',{key:'Enter',bubbles:true});
  await expect(input).toBeFocused();
  await expect(hit).toHaveCount(1);
  await input.fill('テープアウト');
  await input.dispatchEvent('compositionend');
  await expect(page.locator('#lookup li a').first()).toBeVisible();
  const links=()=>page.locator('#lookup li a').evaluateAll(items=>items.map(a=>a.getAttribute('href')));
  const original=await links();
  for(const kana of ['てーぷあうと','ﾃｰﾌﾟｱｳﾄ']){
    await input.fill(kana);
    expect(await links()).toEqual(original);
  }
  await page.locator('#ask-mode').click();
  const ask=page.locator('#ask-query');
  await ask.dispatchEvent('compositionstart');
  await ask.fill('ＴＴ０２の応募件数は何件ですか？');
  await ask.dispatchEvent('keydown',{key:'Enter',bubbles:true});
  await page.locator('#ask-view form').dispatchEvent('submit',{cancelable:true});
  await expect(page.locator('.ask-feedback')).toBeEmpty();
  await ask.dispatchEvent('compositionend');
  await ask.press('Enter');
  await expect(page.locator('.ask-feedback')).toContainText('承認前');
});
