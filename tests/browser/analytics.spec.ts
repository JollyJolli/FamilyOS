import { expect, test } from '@playwright/test';
import { locales, localPath } from '../../src/i18n/locale';

test('loads analytics only on public production documents and suppresses workspace navigation', async ({ page }) => {
  test.setTimeout(90_000);
  const production = process.env.VERCEL_ENV === 'production';
  let scripts = 0;
  await page.route('**/_vercel/insights/script.js', route => {
    scripts++;
    return route.fulfill({ contentType: 'application/javascript', body: '' });
  });
  for (const locale of locales) {
    const path = localPath(locale, '/');
    await page.goto(path + '?file=private.ged#profile');
    await expect(page.locator('[data-public-analytics]')).toHaveCount(production ? 1 : 0);
    if (production) {
      await expect.poll(() => scripts).toBe(locales.indexOf(locale) + 1);
      await expect(page.locator('script[data-disable-auto-track]')).toHaveCount(1);
      const queued = await page.evaluate(() => window.vaq?.find(([kind]) => kind === 'pageview')?.[1]);
      expect(queued).toEqual({ path });
    }
    await page.goto(localPath(locale, '/app?demo'));
    await expect(page.locator('[data-public-analytics]')).toHaveCount(0);
    expect(await page.evaluate(() => window.vaq)).toBeUndefined();
  }
  await page.goto('/');
  if (!production) { expect(scripts).toBe(0); return; }
  await expect.poll(() => scripts).toBe(7);
  await expect(page.locator('input[type="file"]')).toHaveAttribute('data-ready', 'true');
  await page.getByRole('link', { name: 'Explore demo' }).click();
  await expect(page).toHaveURL(/\/app\?demo/);
  const checked = await page.evaluate(() => {
    const filter = window.vaq?.find(([kind]) => kind === 'beforeSend')?.[1] as (event: { type: string; url: string }) => unknown;
    return {
      views: window.vaq?.filter(([kind]) => kind === 'pageview').length,
      workspace: filter({ type: 'pageview', url: location.href }),
    };
  });
  expect(checked).toEqual({ views: 1, workspace: null });
});
