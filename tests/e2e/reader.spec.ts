import { languages } from '../../schemas/archive';
import { languageTags } from '../../site/src/lib/i18n';
import { switchLanguage, languageLink } from './navigation';
import { test, expect, type Page } from '@playwright/test';
import { loadArchive } from '../../tools/archive';

async function filters(page: Page) {
  const toggle = page.locator('.filter-toggle');
  if ((await toggle.isVisible()) && (await toggle.getAttribute('aria-expanded')) === 'false')
    await toggle.click();
}

test('keep a shareable news selection through an event, a project, and a language switch', async ({ page }) => {
  await page.goto('zh/news/');
  await filters(page);
  await page.locator('[name=year]').selectOption('2020');
  await page.locator('[name=project]').selectOption('ysyx');
  await page.locator('[name=topic]').selectOption('processor');
  await page.locator('[name=region]').selectOption('cn');
  await page.locator('.filter-bottom [data-finish]').click();
  const chosen = page.locator('[data-entry="ysyx-news"] .record');
  await expect(page.locator('[data-entry]:visible')).toHaveCount(1);
  await expect(chosen.locator('time')).toHaveAttribute('datetime', '2020-07-28');
  const back=/year=2020&project=ysyx&topic=processor&region=cn&from=news&at=ysyx-news$/;
  await expect(chosen).toHaveAttribute('href',back);
  await chosen.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.event-row').first()).toHaveAttribute('href',/at=ysyx-news&from=news$/);
  await page.locator('.event-row').first().focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('time')).toHaveAttribute('datetime', '2020-07-25');
  await expect(page.locator('.projects a').first()).toHaveAttribute('href',/at=ysyx-news&from=news$/);
  await page.locator('.projects a').first().focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('h1')).toHaveText('一生一芯');
  await expect(languageLink(page)).toHaveAttribute('href',/at=ysyx-news&from=news$/);
  await page.locator('.language-toggle').press('Enter');
  await languageLink(page, 'en').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('h1')).toHaveText('One Student One Chip');
  await expect(page.locator('.crumb')).toHaveText('Back to News');
  await page.locator('.crumb').focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/en\/news\/\?year=2020&project=ysyx&topic=processor&region=cn#entry-ysyx-news/);
  await expect(chosen).toBeFocused();
  await page.reload();
  await expect(page.locator('[data-entry]:visible')).toHaveCount(1);
  await expect(chosen).toBeVisible();
});

test('global keyboard search resolves bilingual aliases, restores focus and handles empty results', async ({
  page,
}) => {
  await page.goto('en/');
  const search = page.locator('#lookup-query');
  await page.locator('.launch-search').click();
  await expect(search).toBeFocused();
  await search.fill('nothingmatches987');
  await expect(page.getByRole('status')).toContainText('No matches');
  await page.keyboard.press('Escape');
  await expect(page.locator('.launch-search')).toBeFocused();
  await page.keyboard.press('/');
  await search.fill('一生一芯');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/en\/wiki\/ysyx\/$/);
  await switchLanguage(page);
  await page.locator('.launch-search').click();
  await search.fill('YQH');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/zh\/wiki\/xiangshan\/$/);
  await expect(page.locator('.disclosure')).toContainText('已实测');
  await expect(page.locator('.disclosure')).toContainText('资料未说明');
});

test('timeline grouping, ascending dates, milestone selection and filter reset', async ({ page }) => {
  await page.goto('en/timeline/');
  await page.locator('[name=order]').selectOption('oldest');
  await expect(page.locator('.record time').first()).toHaveAttribute('datetime', '1983-02');
  await filters(page);
  await page.locator('[name=milestone]').check();
  await page.locator('[name=project]').selectOption('tiny-tapeout');
  await page.locator('.filter-bottom [data-finish]').click();
  await expect(page.locator('[data-entry]:visible')).toHaveCount(1);
  await switchLanguage(page);
  await expect(page.locator('[data-entry]:visible')).toHaveCount(1);
  await expect(page.locator('[data-entry="tt01-opens"]')).toBeVisible();
  await page.locator('[name=q]').fill('xyz987');
  await expect(page.locator('.no-results')).toBeVisible();
  await page.locator('[data-clear]').click();
  await expect(page.locator('[data-entry]:visible')).toHaveCount(loadArchive().events.length);
  await expect(page).toHaveURL(/zh\/timeline\/$/);
});

test('wiki type links to an organization, evidence and related entries', async ({ page }) => {
  await page.goto('zh/wiki/');
  await page.locator('input[value=organization]').check();
  const organizations = loadArchive().entities.filter((item) => item.kind === 'organization');
  await expect(page.locator('[data-entry]:visible')).toHaveCount(organizations.length);
  for (const organization of organizations) {
    await expect(page.locator('[data-entry="' + organization.id + '"]')).toBeVisible();
  }
  await page.locator('[data-entry=fossi] a').click();
  await page.locator('.projects a[href*="/tim-ansell/"]').click();
  await expect(page.locator('h1')).toHaveText('Tim Ansell');
  await page.locator('.projects a[href*="/sky130/"]').click();
  await page.locator('.disclosure dd a').click();
  await expect(page.locator('li:target .source-link')).toHaveAttribute('href', /fossi-foundation.org/);
  await expect(page.locator('.crumb')).toContainText('返回百科');
});

test('the chosen homepage project survives language switches', async ({ page }) => {
  await page.goto('zh/');
  await page.locator('.switcher > button').last().click();
  await switchLanguage(page);
  await expect(page.locator('h1')).toHaveText('XiangShan Yanqihu');
  await page.locator('.secondary').click();
  await expect(page.locator('[data-entry]:visible')).toHaveCount(3);
  await expect(page.locator('#entry-xiangshan-forks-1000')).toBeVisible();
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (value: string) => {
          document.documentElement.dataset.copied = value;
        },
      },
    }),
  );
  await page.locator('[data-share]').click();
  expect(await page.locator('html').getAttribute('data-copied')).toBe(page.url());
  await expect(page.locator('[data-share]')).toContainText('Copied');
});

test('not found links recover in each language', async ({ page }) => {
  for (const lang of languages) {
    const response = await page.goto(lang + '/unknown-entry/');
    expect(response?.status()).toBe(404);
    await expect(page.locator('html')).toHaveAttribute('lang', languageTags[lang]);
    await expect(page.locator('h1')).toBeVisible();
    await page.locator('a[href$="/' + lang + '/"]').click();
    await expect(page.locator('h1')).toHaveText('Tiny Tapeout 01');
  }
});

test('an expired submission window is removed without deleting its historical event', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-24T00:00:00Z'));
  await page.goto('zh/');
  await expect(page.locator('.run-call')).toContainText('TTIHP27a');
  await expect(page.locator('.run-call')).toContainText('IHP-2703');
  await page.clock.setFixedTime(new Date('2027-03-09T00:00:00Z'));
  await page.reload();
  await expect(page.locator('.run-call')).toBeHidden();
  await expect(page.locator('.calls .quiet')).toBeVisible();
  await page.goto('zh/timeline/?project=tiny-platform');
  await expect(page.locator('[data-entry=ttihp-call]')).toBeVisible();
});

test('quick lookup has a localized recovery path when its file cannot load', async ({ page }) => {
  await page.route('**/search.json', (route) => route.fulfill({ status: 503, body: '' }), { times: 1 });
  await page.goto('en/wiki/');
  await page.locator('.launch-search').click();
  await expect(page.locator('#lookup').getByRole('status')).toContainText('Search unavailable');
  await page.keyboard.press('Escape');
  await page.locator('.launch-search').click();
  await page.locator('#lookup-query').fill('RISC-V');
  await expect(page.locator('#lookup li a').first()).toHaveAttribute('href', /wiki\/risc-v\/$/);
});
