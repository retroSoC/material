import { test, expect } from '@playwright/test';

test('EDA project histories and later reporting retain their own dates in both languages', async ({ page }) => {
  for (const lang of ['zh', 'en']) {
    await page.goto(lang + '/wiki/verilator/');
    for (const [id, date] of [
      ['verilator-start', '1994'],
      ['verilator-open', '1998'],
      ['verilator-package', '2001'],
      ['verilator-sampling', '2026-12-16'],
      ['education-flow-comment', '2026-12-17'],
    ]) {
      const occurrence = page.locator(`main a[href$="/events/${id}/"] time`);
      await expect(occurrence).toHaveCount(1);
      await expect(occurrence).toHaveAttribute('datetime', date);
    }
    await page.goto(lang + '/news/cocotb-anniversary/');
    await expect(page.locator('.eyebrow')).toContainText('2023');
    await page.locator('main a[href$="/events/cocotb-commit/"]').first().click();
    await expect(page.locator('time')).toHaveAttribute('datetime', '2013-06-12');
    await page.locator('.projects a[href$="/wiki/cocotb/"]').click();
    await expect(page.locator('.prose')).toContainText('BSD-3-Clause');
    await expect(page.locator('.source-link[href="https://github.com/cocotb/cocotb"]')).toHaveCount(1);
    await page.goto(lang + '/news/openroad-news/');
    await expect(page.locator('.lead')).toContainText(lang === 'zh' ? '1,130 万美元' : '$11.3 million');
    await page.locator('main a[href$="/events/openroad-darpa/"]').first().click();
    await expect(page.locator('time')).toHaveAttribute('datetime', '2018-07');
  }
});

test('OpenROAD Initiative points back to its nonprofit announcement in both languages', async ({ page }) => {
  for (const lang of ['en', 'zh']) {
    for (const path of ['wiki/openroad-initiative', 'events/openroad-nonprofit']) {
      await page.goto(lang + '/' + path + '/');
      const links = page.locator('#openroad-governance .origin a');
      await expect(links).toHaveCount(2);
      await expect(links.first()).toHaveAttribute('href', /\/info\.md#L42$/);
      await expect(links.last()).toHaveAttribute('href', /\/info\.md#L789-L791$/);
    }
  }
});

test('date intervals keep both endpoints on the timeline, event and wiki without inventing days', async ({
  page,
}) => {
  for (const lang of ['zh', 'en']) {
    for (const [event, entity, from, to] of [
      ['glayout-mlcad', 'glayout', '2024-09-09', '2024-09-11'],
      ['chipyard-micro', 'chipyard', '2020-07', '2020-08'],
    ]) {
      for (const [route, selector] of [
        ['timeline/', '#entry-' + event + ' .event-date'],
        ['events/' + event + '/', 'main .eyebrow'],
        ['wiki/' + entity + '/', 'a[href$="/events/' + event + '/"]'],
      ]) {
        await page.goto(lang + '/' + route);
        const dates = page.locator(selector + ' time');
        await expect(dates).toHaveCount(2);
        await expect(dates.first()).toHaveAttribute('datetime', from);
        await expect(dates.last()).toHaveAttribute('datetime', to);
        await expect(dates.last()).toBeVisible();
        expect(await dates.last().getAttribute('aria-label')).toContain(to.slice(0, 4));
      }
    }
  }
});
