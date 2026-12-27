import { navigate } from './navigation';
import { test, expect } from '@playwright/test';
import { loadArchive } from '../../tools/archive';
import { landscape } from '../../site/src/lib/landscape';

const archive = loadArchive();
const projects = archive.entities.filter(item => item.kind === 'project');

test('all projects remain discoverable with or without events', async ({ page }) => {
  await page.goto('zh/');
  await navigate(page, 'landscape');
  const visible = page.locator('.land-card:visible');
  await expect(visible).toHaveCount(projects.length);
  await page.locator('input[name=topic][value=unclassified]').check();
  const unlinked = projects.filter(item =>
    !archive.events.some(e => (e.entity===item.id || e.related?.includes(item.id)) && e.topics?.length));
  await expect(visible).toHaveCount(unlinked.length);
  for (const item of unlinked) await expect(page.locator('#project-'+item.id)).toBeVisible();
  await page.locator('[value=list]').check();
  await page.locator('.language').click();
  await expect(page.locator('.land-grid')).toHaveAttribute('data-layout','list');
  await expect(visible).toHaveCount(unlinked.length);
  await page.locator('.land-inputs button').click();
  await expect(visible).toHaveCount(projects.length);
  await expect(page).toHaveURL(/landscape\/\?layout=list$/);
  await page.locator('input[name=q]').fill('香山');
  await page.locator('[name=stage]').selectOption('validated');
  await expect(page.locator('#project-xiangshan')).toBeVisible();
  await page.locator('#project-xiangshan').press('Enter');
  await page.locator('.language').click();
  await page.locator('.crumb').click();
  await expect(page.locator('#project-xiangshan')).toBeFocused();
  await expect(page.locator('input[name=q]')).toHaveValue('香山');
  await expect(page.locator('[name=stage]')).toHaveValue('validated');
});

test('peers link to their shared evidence, and layer and empty filters recover', async ({ page }) => {
  await page.goto('en/landscape/?topic=eda&linked=1');
  const card = page.locator('[data-project-id=ghdl]');
  await card.locator('summary').click();
  const shared = card.locator('.land-peer').filter({has:page.locator('a[href*="/wiki/yosys/"]')});
  await shared.locator('a[href*="/events/can-vhdl-integration/"]').click();
  await expect(page.locator('.source-link').first()).toBeVisible();
  await page.locator('.crumb').click();
  await expect(page.locator('#project-ghdl')).toBeFocused();
  await expect(page.locator('[name=linked]')).toBeChecked();
  await page.locator('[name=q]').fill('absent-project-998');
  await page.locator('.land-empty button').click();
  await expect(page.locator('.land-card:visible')).toHaveCount(projects.length);
  await page.locator('[name=layer]').selectOption('pdk');
  const expected = projects.filter(p=>p.disclosure?.layers.some(l=>l.layer==='pdk'));
  await expect(page.locator('.land-card:visible')).toHaveCount(expected.length);
  const tiny = page.locator('[data-project-id=tiny-tapeout]');
  await tiny.locator('summary').click();
  await tiny.locator('a[href*="#tt01-report"]').last().click();
  await expect(page.locator('li:target .source-link')).toBeVisible();
  await page.locator('.crumb').click();
  await tiny.locator('.land-time').click();
  await expect(page.locator('.tracks')).toBeVisible();
  await expect(page.locator('#entry-tt01-opens')).toBeVisible();
});

test('every relationship has an event linking both project IDs', () => {
  const items = landscape(archive);
  expect(new Set(items.map(i=>i.project.id)).size).toBe(projects.length);
  for (const { project, relations } of items) {
    for (const { peer, shared } of relations) {
      const mentions = (id:string, event:typeof archive.events[number]) =>
        event.entity === id || event.related?.includes(id);
      expect(peer.id).not.toBe(project.id);
      expect(peer.kind).toBe('project');
      expect(shared.length).toBeGreaterThan(0);
      expect(shared).toEqual(archive.events.filter(e => mentions(peer.id,e) && mentions(project.id,e)));
    }
  }
});
