import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { locales, localPath } from '../../src/i18n/locale';

const origin = 'https://familyos.formen.cc';
const guides = ['what-is-gedcom', 'open-gedcom', 'ancestry', 'myheritage', 'familysearch', 'troubleshooting'];
const publicPaths = ['/', '/guides', ...guides.map(slug => '/guides/' + slug), '/privacy', '/changelog'];

test('builds unique SEO metadata, crawlable noindex pages, and valid public links', async ({ page, request }) => {
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  const siteUrls = new Set<string>();
  for (const path of publicPaths) {
    await page.goto(path);
    expect(await page.locator('h1').count()).toBe(1);
    expect(await page.locator('main').count()).toBe(1);
    const canonical = origin + path;
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', canonical);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', origin + '/familyos-social.png');
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow');
    titles.add(await page.title());
    descriptions.add((await page.locator('meta[name="description"]').getAttribute('content'))!);
    const links = await page.locator('a[href]').evaluateAll(nodes => nodes.map(node => node.getAttribute('href')!));
    for (const href of links) {
      if (href.startsWith('#')) expect(await page.evaluate(id => Boolean(document.getElementById(id)), href.slice(1))).toBe(true);
      else if (href.startsWith('/')) siteUrls.add(href);
    }
    if (path === '/' || path.startsWith('/guides')) {
      const schema = JSON.parse((await page.locator('#page-structured-data').textContent())!);
      expect(schema['@context']).toBe('https://schema.org');
      expect(schema['@graph'].length).toBeGreaterThanOrEqual(2);
    }
  }
  expect(titles.size).toBe(publicPaths.length);
  expect(descriptions.size).toBe(publicPaths.length);
  expect(titles.has('FamilyOS — Free GEDCOM Viewer & Interactive Family Tree')).toBe(true);
  for (const href of siteUrls) expect((await request.get(href.split('#')[0])).ok(), href).toBe(true);

  for (const path of ['/app', '/app?demo', '/app?demo&tour']) {
    await page.goto(path);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', origin + '/app');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /^noindex/);
  }
  await page.goto('/');
  await page.locator('astro-island:not([ssr])').waitFor({ state: 'attached' });
  expect(await page.evaluate(() => performance.getEntriesByType('resource').some(entry => /\/_astro\/import\.[^/]+\.js$/.test(entry.name)))).toBe(false);
  await page.getByRole('link', { name: 'Explore demo' }).click();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /^noindex/);
  await expect(page.getByText('64 people · 23 families')).toBeVisible();
  await page.getByRole('link', { name: 'FamilyOS' }).click();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow');

  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.ok()).toBe(true);
  const urls = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  expect(urls.sort()).toEqual(locales.flatMap(locale => publicPaths.map(path => origin + localPath(locale, path))).sort());
  expect(await sitemap.text()).toContain('hreflang="pt-BR"');
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Sitemap: ' + origin + '/sitemap.xml');
  expect(robots).not.toMatch(/Disallow:\s*\/app/);

  const missing = await page.goto('/a-branch-that-does-not-exist');
  expect(missing?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Wrong branch.' })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /^noindex/);
});

test('filters the guide hub and serves the original fictional sample and branded assets', async ({ page, request }, info) => {
  await page.goto('/guides');
  await expect(page.getByRole('heading', { name: 'GEDCOM guides' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('guides-desktop.png'), animations: 'disabled' });
  const search = page.getByRole('searchbox', { name: 'Search guides' });
  await search.fill('rootsmagic');
  await expect(page.getByRole('status')).toHaveText('1 guide found');
  await expect(page.getByRole('link', { name: /How to get a GEDCOM from FamilySearch/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /How to export a GEDCOM from Ancestry/ })).toHaveCount(0);
  await search.fill('a totally unknown genealogy product');
  await expect(page.getByText(/No guides match/)).toBeVisible();
  await search.clear();
  await expect(page.getByRole('status')).toHaveText('6 guides found');

  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: /Download fictional sample/ }).click();
  const downloaded = await download;
  expect(downloaded.suggestedFilename()).toBe('harborwick.ged');
  const source = await readFile(new URL('../../src/demo/harborwick.ged', import.meta.url));
  const sample = await request.get('/samples/harborwick.ged');
  expect(sample.ok()).toBe(true);
  expect(await sample.body()).toEqual(source);
  expect(await readFile(await downloaded.path())).toEqual(source);

  const images = await page.evaluate(async () => Promise.all(
    ['/familyos-social.png', '/apple-touch-icon.png', '/favicon.svg'].map(async url => {
      const img = new Image();
      img.src = url;
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    }),
  ));
  expect(images.slice(0, 2)).toEqual([[1200, 630], [180, 180]]);
  expect(images[2][0]).toBeGreaterThan(0);
});

test('offers a skippable replayable demo tour and keeps personal-file sessions separate', async ({ page }, info) => {
  await page.goto('/app?demo');
  await expect(page.getByText('64 people · 23 families')).toBeVisible();
  await expect(page.locator('.tour-tooltip')).toHaveCount(0);
  await page.getByRole('button', { name: 'Help', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Workspace help' })).toBeVisible();
  await page.getByRole('button', { name: 'Replay demo tour' }).click();
  await expect(page.getByRole('heading', { name: 'Find a person' })).toBeFocused();
  const titles = ['See the details', 'Follow a relative', 'Get your bearings', 'Focus on a family', 'Retrace your steps'];
  for (const title of titles) {
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
  }
  await page.screenshot({ path: info.outputPath('tour-desktop.png'), animations: 'disabled' });
  await page.getByRole('button', { name: 'Finish tour' }).click();
  await expect(page.locator('.tour-tooltip')).toHaveCount(0);
  await page.getByRole('button', { name: 'Help', exact: true }).click();
  await page.getByRole('button', { name: 'Replay demo tour' }).click();
  await page.getByRole('button', { name: 'Skip tour' }).click();
  await expect(page.locator('.tour-tooltip')).toHaveCount(0);

  const picker = page.getByLabel('Choose a GEDCOM file', { exact: true });
  await picker.setInputFiles({ name: 'local-example.ged', mimeType: 'text/plain',
    buffer: Buffer.from('0 HEAD\n1 GEDC\n2 VERS 7.0\n0 @I1@ INDI\n1 NAME Loren /Fictional/\n0 TRLR') });
  await expect(page.getByText('local-example.ged')).toBeVisible();
  await expect(page.locator('.tour-tooltip')).toHaveCount(0);
  await page.getByRole('button', { name: 'Help', exact: true }).click();
  await expect(page.getByRole('link', { name: /Open demo tour in a new tab/ })).toHaveAttribute('target', '_blank');
  await expect(page.getByText('local-example.ged')).toBeVisible();
  await page.keyboard.press('Escape');
  await picker.setInputFiles({ name: 'bad.ged', mimeType: 'text/plain', buffer: Buffer.from('invalid') });
  await expect(page.getByRole('link', { name: /Troubleshoot this file/ })).toHaveAttribute('href', '/guides/troubleshooting');
});

test('keeps public guides and onboarding usable at mobile widths', async ({ browser, baseURL }, info) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    await page.goto('/guides');
    await expect(page.getByRole('searchbox')).toBeVisible();
    await page.screenshot({ path: info.outputPath('guides-mobile.png'), fullPage: true, animations: 'disabled' });
    await page.getByRole('searchbox').fill('familysearch');
    await page.getByRole('link', { name: /How to get a GEDCOM from FamilySearch/ }).tap();
    await expect(page.getByRole('heading', { name: 'How to get a GEDCOM from FamilySearch' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await page.screenshot({ path: info.outputPath('article-mobile.png'), fullPage: true, animations: 'disabled' });

    await page.goto('/app?demo&tour');
    const tooltip = page.getByRole('dialog', { name: 'Find a person' });
    await expect(tooltip).toBeVisible();
    const box = (await tooltip.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    await page.screenshot({ path: info.outputPath('tour-mobile.png'), animations: 'disabled' });
    await page.getByRole('combobox', { name: 'Find a person' }).fill('Mara Vale');
    await page.getByRole('option', { name: /Mara Vale/ }).tap();
    await expect(page.getByRole('heading', { name: 'Mara Vale' })).toBeVisible();
    await page.getByRole('button', { name: 'Skip tour' }).tap();
    await expect(tooltip).toHaveCount(0);
  } finally {
    await context.close();
  }
});
