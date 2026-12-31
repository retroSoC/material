import { switchLanguage } from './navigation';
import { expect, test } from '@playwright/test';

test('the homepage leads to a bilingual archive and cited monthly feature', async ({ page }) => {
  await page.goto('zh/');
  await page.locator('.insight-launch').click();
  await expect(page).toHaveURL(/zh\/insights\/$/);
  await expect(page.locator('[data-issue]')).toHaveCount(6);
  await page.locator('[data-issue=from-pdk-to-silicon]').click();
  await expect(page.locator('h1')).toContainText('从开放 PDK');
  // Edition 73 adds the September UMSA sessions as one event and no news report.
  await expect(page.locator('[data-insight-stats] dd')).toHaveText(['11', '4']);
  await expect(page.locator('[data-insight-event=tt02-closes]')).toContainText('164');
  await switchLanguage(page);
  await expect(page).toHaveURL(/en\/insights\/from-pdk-to-silicon\/$/);
  await expect(page.locator('[data-insight-event=tt02-closes]')).toContainText('Background');
  const section = page.locator('[data-insight-event=ecos-first-results]');
  await expect(section).toContainText('UART1');
  await expect(section.locator('li a')).toHaveAttribute('href', /openecos.com/);
  await section.locator('a[href*="/tapeouts/"]').click();
  await expect(page.locator('[data-stage=tested]')).toContainText('anomalies');
});

test('quick lookup opens the current language issue from either title', async ({page}) => {
  for (const [lang, query] of [['zh', 'From open PDKs to working silicon'], ['en', '从开放 PDK 到真实回片']]) {
    await page.goto(lang + '/');
    await page.locator('.launch-search').click();
    await page.locator('#lookup-query').fill(query);
    const link = page.locator('#lookup a[href$="/' + lang + '/insights/from-pdk-to-silicon/"]');
    await expect(link).toHaveCount(1);
    await link.click();
    await expect(page.locator('[data-insight-stats]')).toBeVisible();
  }
});

test('archive entry metadata and linked records survive language switches', async ({ page }) => {
  for (const id of ['verification-week', 'learning-in-2025']) {
    await page.goto('en/insights/' + id + '/');
    await expect(page.locator('[data-insight-event]')).toHaveCount(3);
    const ids = await page
      .locator('[data-insight-event]')
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-insight-event')));
    await switchLanguage(page);
    expect(
      await page
        .locator('[data-insight-event]')
        .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-insight-event'))),
    ).toEqual(ids);
    await page.locator('.insight-nav a').click();
    await expect(page).toHaveURL(/zh\/insights\/$/);
  }
});
