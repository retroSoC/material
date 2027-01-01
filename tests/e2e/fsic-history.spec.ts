import {test,expect} from '@playwright/test';
import {languages} from '../../schemas/archive';
import {switchLanguage} from './navigation';

for(const lang of languages) test(lang+' · FSiC edition, session, evidence and component round trip',async({page})=>{
  test.setTimeout(60000);
  const requests:string[]=[];
  page.on('request',r=>requests.push(r.url()));
  await page.goto(lang+'/wiki/fsic/');
  await expect(page.locator('.program-years a')).toHaveCount(6);
  await page.locator('.program-years a[href*="fsic-2024/"]').click();
  await expect(page.locator('#program .program-link')).toHaveCount(59);
  await page.locator('#session-fsic-2024-s042').click();
  await expect(page.locator('a.program-out[href*="details/fsic-2024-s042-"]')).toHaveCount(6);
  await page.locator('a[href$="/details/fsic-2024-s042-a/"]').click();
  await expect(page.locator('.program-parent a[href$="/details/fsic-2024-s042/"]')).toBeVisible();
  // The university links G. Roussilhe to the researcher’s page.
  await page.locator('.program-credits a[href$="/wiki/fsic-person-gauthier-roussilhe/"]').click();
  await expect(page.locator('a.program-link[href$="/details/fsic-2024-s042-a/"]')).toBeVisible();
  // Keep an unresolved abbreviated credit distinct from a confirmed identity.
  await page.goto(lang+'/details/fsic-2024-s042-b/');
  await page.locator('.program-credits a[href*="/names/"]').click();
  await expect(page.locator('a[href$="/details/fsic-2024-s042-b/"]')).toBeVisible();

  await page.goto(lang+'/program/?year=2025&person=leo-moser&topic=FABulous');
  await expect(page.locator('[data-results] a')).toHaveCount(1);
  await page.locator('[data-results] a').click();
  await expect(page.locator('[data-program-detail=fsic-2025-s014]')).toBeVisible();
  await page.locator('a[href$="/wiki/fsic-cv32e40x/"]').click();
  await page.locator('a.program-link[href$="/details/fsic-2025-s014/"]').click();
  await page.locator('.program-bar a').first().click();
  await expect(page).toHaveURL(/events\/fsic-2025\/#session-fsic-2025-s014$/);
  await expect(page.locator('#session-fsic-2025-s014')).toBeInViewport();

  await page.goto(lang+'/events/fsic-platform-slides/');
  await page.locator('a.program-link[href$="/details/fsic-2025-s066/"]').click();
  await expect(page.locator('.program-credits li')).toHaveCount(3);
  await expect(page.locator('a[href$="/events/fsic-platform-slides/"]')).toBeVisible();

  await page.goto(lang+'/details/fsic-2026-s006/');
  await expect(page.locator('.program-recording a')).toHaveAttribute('href',/peertube\.f-si\.org\/api\/v1\/videos\//);
  await expect(page.locator('a[href*="KeplerFormal.pdf"]')).toBeVisible();
  expect(requests.some(u=>u.includes('/api/v1/'))).toBe(false);
});

test('restore filters and page after a language switch, distinguish invitations and absences',async({page})=>{
  await page.goto('en/program/?year=2026&edition=fsic-2026');
  await expect(page.locator('.program-pager span')).toHaveText('1 / 6');
  await page.locator('.program-pager button').last().click();
  await switchLanguage(page,'ja');
  await expect(page.locator('.program-pager span')).toHaveText('2 / 6');
  await expect(page.locator('[name=year]')).toHaveValue('2026');
  await page.goto('en/events/fsic-2022-invite/');
  await page.locator('.program-links a[href$="/events/fsic-2022/"]').click();
  await expect(page.locator('#session-fsic-2022-s026')).toContainText('Absent');
  await expect(page.locator('#session-fsic-2022-s027')).toContainText('Confirmed');
  await page.goto('en/details/fsic-2023-s040/');
  await expect(page.locator('a[href*="o9ezQYd9kGxDiy7Ks88onF"]').first()).toBeVisible();
  await expect(page.locator('a[href*="fdf248b9-633c-464c-99d7-4979ed99e545"]')).toHaveCount(0);
});
