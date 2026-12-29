import { test, expect } from '@playwright/test';
import { languages } from '../../schemas/archive';
import { navigate } from './navigation';

test('one keyboard navigation across the menu breakpoint', async ({page})=>{
  await page.goto('en/');
  for (const width of [901, 900, 1440, 390]) {
    await page.setViewportSize({width,height:844});
    const button = page.locator(width>900 ? '.explore-toggle' : '.menu-toggle');
    const region = page.locator('#explore');
    await expect(page.locator('nav')).toHaveCount(1);
    await expect(page.locator('#lookup')).toHaveCount(1);
    await expect(page.locator('.language-picker')).toHaveCount(1);
    const peers=page.locator('a.language');
    await expect(peers).toHaveCount(languages.length-1);
    expect(await peers.evaluateAll(links=>links.map(a=>a.getAttribute('data-lang'))))
      .toEqual(languages.filter(lang=>lang!=='en'));
    await expect(region).toBeHidden();
    await button.press('Enter');
    await expect(button).toHaveAttribute('aria-expanded','true');
    await page.keyboard.press('Tab');
    await expect(page.locator('nav a:focus')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(region).toBeHidden();
    await expect(button).toBeFocused();
    await button.click();
    await page.locator('.mast').click({position:{x:3,y:5}});
    await expect(region).toBeHidden();
    await button.press('Enter');
  }
  await page.keyboard.press('Escape');
  await navigate(page,'resources');
  await expect(page.locator('.explore-toggle')).toHaveAttribute('aria-current','true');
  await expect(page.locator('nav a[aria-current]')).toHaveAttribute('href',/en\/resources\/$/);
});

test('all sections and featured archive remain usable without scripts', async ({browser, baseURL})=>{
  const page=await browser.newPage({baseURL,javaScriptEnabled:false,viewport:{width:390,height:844}});
  await page.goto('zh/');
  await expect(page.locator('nav a[href$="/statistics/"]')).toBeVisible();
  await page.locator('.primary').click();
  await expect(page.locator('.prose')).toBeVisible();
  await page.close();
});
