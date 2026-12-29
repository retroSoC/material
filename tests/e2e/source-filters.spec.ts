import { switchLanguage, languageLink } from './navigation';
import { expect, test } from '@playwright/test';
import { loadArchive } from '../../tools/archive';

const { sources } = loadArchive();
const visible = '.index-page .sources li:visible';

for (const lang of ['zh', 'zh-tw', 'en', 'ja'] as const) {
  const peer = lang === 'en' ? 'zh' : 'en';
  const warning = { zh:/无效或重复/, 'zh-tw':/無效或重複/, en:/invalid or repeated/i, ja:/絞り込み条件に誤りまたは重複があります。/ }[lang];

  test(`source filters reject unknown, empty and repeated parameters · ${lang}`, async ({ page }) => {
    const form = page.locator('.source-filters');
    for (const [field, query] of [
      ['grade', 'grade=missing'],
      ['grade', 'grade=invalid'],
      ['state', 'state=approved'],
      ['grade', 'grade='],
      ['state', 'state='],
      ['grade', 'grade=S&grade=S'],
      ['state', 'state=checked&state=pending'],
      ['q', 'q=TT01&q=TT01'],
      ['q', 'q='],
      ['q', 'q=%20%20'],
    ]) {
      await page.goto(lang + '/sources/?' + query);
      await expect(form.locator('[aria-live]'), query).toHaveText(warning);
      await expect(form.locator('[name=' + field + ']'), query).toHaveAttribute('aria-invalid', 'true');
      await expect(page.locator(visible), query).toHaveCount(0);
    }
  });

  test(`source filters retain bad fields until corrected or reset · ${lang}`, async ({ page }) => {
    const form = page.locator('.source-filters');
    const sample = sources.find(source => source.id === 'tt01-report')!;
    const query = '?grade=S&grade=C&state=unknown#' + sample.id;
    await page.goto(lang + '/sources/' + query);
    await expect(form.locator('[aria-invalid=true]')).toHaveCount(2);
    await switchLanguage(page);
    await expect(page).toHaveURL(url => url.pathname.endsWith('/' + peer + '/sources/') && url.search + url.hash === query);
    await expect(form.locator('[aria-live]')).toHaveText(peer === 'zh' ? /无效或重复/ : /invalid or repeated/i);
    await expect(page.locator(visible)).toHaveCount(0);
    await page.goBack();
    await expect(form.locator('[aria-live]')).toHaveText(warning);
    await form.locator('input').fill(sample.id);
    await form.locator('[name=state]').selectOption(sample.verification);
    await expect(form.locator('[aria-invalid=true]')).toHaveCount(1);
    await expect(page.locator(visible)).toHaveCount(0);
    await page.reload();
    await expect(form.locator('[name=grade]')).toHaveAttribute('aria-invalid', 'true');
    await expect(form.locator('input')).toHaveValue(sample.id);
    await form.locator('[name=grade]').selectOption(sample.grade);
    await expect(form.locator('[aria-invalid=true]')).toHaveCount(0);
    await expect(page.locator(visible)).toHaveCount(1);
    await expect(page.locator(visible)).toHaveAttribute('id', sample.id);
    await expect(form.locator('[aria-live]')).toHaveText({ zh:'1 条来源', 'zh-tw':'1 筆來源', en:'1 source', ja:'1件の出典' }[lang]);
    expect(new URL(page.url()).searchParams.getAll('grade')).toEqual([sample.grade]);
    await page.goto(lang + '/sources/?q=TT01&q=MPW7#' + sample.id);
    await expect(page.locator(visible)).toHaveCount(0);
    await form.getByRole('button').click();
    await expect(page).toHaveURL(/\/sources\/$/);
    await expect(form.locator('[aria-invalid=true]')).toHaveCount(0);
    await expect(page.locator(visible)).toHaveCount(sources.length);
    await expect(languageLink(page)).toHaveAttribute('href', /\/sources\/$/);
  });
}
