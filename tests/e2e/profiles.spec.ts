import { switchLanguage } from './navigation';
import {loadArchive} from '../../tools/archive';
import {profilesFor} from '../../site/src/lib/profiles';
import {profileCopy} from '../../tools/editorial/batch';
import { expect,test } from '@playwright/test';

test('combine Wiki roles, follow a design and return to the same bilingual selection',async({page})=>{
  await page.goto('zh/wiki/');
  await page.locator('.filter-toggle').press('Enter');
  for (const id of ['ip','soc']) await page.locator('input[name=role][value='+id+']').press('Space');
  await page.locator('.filter-bottom [data-finish]').press('Enter');
  await expect(page.locator('[data-filter-name=role]')).toHaveCount(2);
  const visible=page.locator('[data-entry]:visible');
  const data=loadArchive();
  const selected=[...profilesFor(data,profileCopy('.')).byEntity]
    .filter(([,roles])=>roles.includes('ip') && roles.includes('soc')).map(([id])=>id).sort();
  expect(selected).toContain('tinyqv');
  expect(selected).toContain('opentitan');
  await expect(visible).toHaveCount(selected.length);
  expect((await visible.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-entry')))).sort()).toEqual(selected);
  await page.reload();
  await page.locator('#entry-tinyqv').click();
  await expect(page.locator('[data-kit=gf180mcu]')).toHaveCount(1);
  await switchLanguage(page);
  await page.locator('.crumb').click();
  await expect(page.locator('input[name=role]:checked')).toHaveCount(2);
  await expect(visible).toHaveCount(selected.length);
  await page.locator('.filter-panel .reset').click();
  await expect(page.locator('input[name=role]:checked')).toHaveCount(0);
  await expect(page.locator('#entry-sky130')).toBeVisible();
});

test('trace tools and designs without confusing SG13CMOS5L and SG13G2',async({page})=>{
  for(const [kit,tool,design,run] of [
    ['sky130','openlane','dtu-teaching','tt04'],
    ['gf180mcu','openlane','tinyqv','ttgf0p2'],
    ['sg13g2','ngspice','greyhound','ttihp26b'],
    ['ics55','yosys','ysyx','ecos-55-first'],
  ]){
    await page.goto('en/wiki/'+kit+'/');
    await expect(page.locator('[data-kit-run=ttihp27a]')).toHaveCount(0);
    await expect(page.locator('[data-design='+design+'] .proof')).toHaveAttribute('href',/^https:/);
    await expect(page.locator('[data-kit-run='+run+']')).toHaveCount(1);
    await page.locator('[data-tool='+tool+'] a').first().click();
    await page.locator('[data-kit='+kit+'] a').first().click();
    await switchLanguage(page);
    await expect(page.locator('#kit')).toContainText('适用范围');
    await page.locator('[data-design='+design+'] a').first().click();
    await expect(page.locator('[data-kit='+kit+']')).toBeVisible();
  }
  await page.goto('zh/tapeouts/ttihp27a/');
  await expect(page.locator('a[href*="wiki/sg13g2/"]')).toHaveCount(0);
});

test('distinguish venue, source date, shipping and bounded layer evidence',async({page})=>{
  await page.goto('en/atlas/?region=bo&role=venue');
  await page.locator('#atlas-umsa-sessions').click();
  await expect(page.locator('.lead')).toContainText('Fabrication remains unconfirmed');
  await expect(page.locator('.story .eyebrow')).toContainText('Event start');
  await switchLanguage(page);
  await expect(page.locator('.story .eyebrow')).toContainText('活动开始');
  await page.goto('zh/events/tt01-opens/');
  await expect(page.locator('.story .eyebrow')).toContainText('开放投稿');
  await page.goto('zh/tapeouts/tt08/');
  await expect(page.locator('[data-stage=shipped]')).toContainText('签收');
  await page.goto('en/wiki/xiangshan/');
  await expect(page.locator('.layer-proof a')).toHaveAttribute('href',/XSCore.scala/);
});
