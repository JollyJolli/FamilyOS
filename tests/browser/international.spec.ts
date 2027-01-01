import { expect, test, type Page } from '@playwright/test';
import axe from 'axe-core';
import { languageTags, locales, localPath, publicPaths } from '../../src/i18n/locale';
import { messages } from '../../src/i18n/messages';
import { sample551 } from '../fixtures/cases';

const origin = 'https://familyos.formen.cc';
const file = { name: 'keyboard-tree.ged', mimeType: 'text/plain', buffer: Buffer.from(sample551) };

async function hydrated(page: Page) {
  await expect(page.locator('input[type="file"]')).toHaveAttribute('data-ready', 'true');
}

async function checkAccessibility(page: Page) {
  await page.addScriptTag({ content: axe.source });
  const violations = await page.evaluate(async () => {
    const engine = (window as unknown as { axe: typeof axe }).axe;
    return (await engine.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } }))
      .violations.map(item => ({ id: item.id, nodes: item.nodes.map(node => node.target) }));
  });
  expect(violations).toEqual([]);
}

for (const locale of locales) {
  test('builds and links every ' + locale + ' page with reciprocal language metadata', async ({ page, request, baseURL }) => {
    test.setTimeout(60_000);
    const paths = [...publicPaths, '/404'];
    const checked = new Set<string>();
    const copy = messages(locale);
    for (const path of paths) {
      const route = localPath(locale, path);
      const response = await page.goto(route);
      expect(path === '/404' && locale === 'en' ? [200, 404] : [200]).toContain(response?.status());
      await expect(page.locator('html')).toHaveAttribute('lang', languageTags[locale]);
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', origin + route);
      await expect(page.locator('link[hreflang="x-default"]')).toHaveAttribute('href', origin + path);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', path === '/404' ? 'noindex, follow' : 'index, follow');
      for (const alternate of locales) {
        await expect(page.locator('link[hreflang="' + languageTags[alternate] + '"]')).toHaveAttribute('href', origin + localPath(alternate, path));
      }
      if (path === '/') await expect(page).toHaveTitle(copy.homeTitle);
      if (path === '/guides') await expect(page.getByRole('heading', { name: copy.guideHeading })).toBeVisible();
      const hrefs = await page.locator('main a[href]').evaluateAll(items => items.map(item => (item as HTMLAnchorElement).href));
      for (const href of hrefs) {
        if (checked.has(href)) continue;
        checked.add(href);
        const target = new URL(href);
        if (target.origin !== baseURL) continue;
        if (locale !== 'en' && !target.pathname.startsWith('/samples/')) expect(target.pathname).toMatch(new RegExp('^/' + locale + '(?:/|$)'));
        if (target.hash && target.pathname.replace(/\/$/, '') === route.replace(/\/$/, '')) {
          expect(await page.evaluate(id => Boolean(document.getElementById(id)), decodeURIComponent(target.hash.slice(1)))).toBe(true);
        } else expect((await request.get(href)).ok(), href).toBe(true);
      }
    }
    await page.goto(localPath(locale, '/app?demo'));
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /^noindex/);
    await expect(page.getByRole('combobox', { name: copy.search })).toBeVisible();
    await expect(page.locator('.stage')).toHaveAttribute('data-node-count', '64');
  });
}

test('suggests the browser language without a redirect and remembers non-sensitive preferences', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, locale: 'es-MX' });
  try {
    const page = await context.newPage();
    await page.goto('/');
    await expect(page).toHaveURL(baseURL + '/');
    await page.getByRole('button', { name: 'Español' }).click();
    await expect(page).toHaveURL(baseURL + '/es/');
    await expect(page.getByRole('button', { name: 'Abrir GEDCOM' })).toBeVisible();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('familyos.preferences')!));
    expect(stored).toEqual({ language: 'es', textSize: 'normal', reduceMotion: false, contrast: false, colorblind: false, shortcuts: true, minimap: true });
  } finally { await context.close(); }
});

test('keyboard import, text exploration and locale switching preserve the active GEDCOM and camera', async ({ page }) => {
  await page.goto('/app');
  await hydrated(page);
  const open = page.locator('.import-actions').getByRole('button', { name: 'Open GEDCOM' });
  await expect(open).toBeVisible();
  // Start at the skip link, then open the file picker via the toolbar.
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to workspace' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'FamilyOS' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Open file', exact: true })).toBeFocused();
  const chooser = page.waitForEvent('filechooser');
  await page.keyboard.press('Enter');
  await (await chooser).setFiles(file);
  await expect(page.getByText('keyboard-tree.ged')).toBeVisible();
  await expect(page.locator('.stage')).toHaveAttribute('data-node-count', '6');
  await page.keyboard.press('/');
  const search = page.getByRole('combobox', { name: 'Find a person' });
  await expect(search).toBeFocused();
  await page.keyboard.type('sol solo');
  await search.press('ArrowDown');
  await search.press('Enter');
  await expect(page.getByRole('heading', { name: 'Sól Solo' })).toBeVisible();
  const directory = page.getByRole('button', { name: 'Browse people (text view)' });
  await directory.press('Space');
  const panel = page.getByRole('dialog', { name: 'Browse people (text view)' });
  await expect(panel).toBeVisible();
  await panel.getByRole('searchbox').fill('imani');
  await panel.getByRole('button', { name: /Imani Wren/ }).press('Enter');
  await expect(page.getByRole('heading', { name: 'Imani Wren' })).toBeFocused();
  await page.getByRole('button', { name: /Zoë Wren/ }).first().press('Enter');
  await expect(page.getByRole('heading', { name: 'Zoë Wren' })).toBeFocused();

  const canvas = page.locator('.stage canvas');
  await expect(page.locator('.camera-controls output')).toHaveText('130%');
  await canvas.press('+');
  await expect(page.locator('.camera-controls output')).toHaveText('169%');
  await canvas.press('ArrowLeft');
  const transform = () => canvas.evaluate(node => {
    const t = Reflect.get(node, '__zoom');
    return [t.k, t.x, t.y];
  });
  const before = await transform();
  await page.getByRole('button', { name: 'Settings', exact: true }).press('Enter');
  const settings = page.getByRole('dialog', { name: 'Settings' });
  await settings.getByLabel('Language').selectOption('de');
  await expect(page).toHaveURL(/\/de\/app$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Einstellungen', exact: true })).toBeFocused();
  await expect(page.getByRole('heading', { name: 'Zoë Wren' })).toBeVisible();
  expect(await transform()).toEqual(before);
  await expect(page.getByText('keyboard-tree.ged')).toBeVisible();
  await page.getByRole('button', { name: 'Vorherige Ansicht' }).press('Enter');
  await expect(page.getByRole('heading', { name: 'Imani Wren' })).toBeVisible();
  const stored = await page.evaluate(() => localStorage.getItem('familyos.preferences'));
  expect(stored).not.toMatch(/keyboard-tree|Wren|camera|record|history|selection/);
});

test('checks shortcuts, high contrast, reduced motion and axe on desktop', async ({ page }) => {
  await page.goto('/');
  await hydrated(page);
  await checkAccessibility(page);
  await page.goto('/guides');
  await checkAccessibility(page);
  await page.goto('/app?demo');
  await expect(page.locator('.stage')).toHaveAttribute('data-ready', 'true');
  await checkAccessibility(page);
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  await dialog.getByLabel('High contrast').check();
  await dialog.getByLabel('Reduce motion').check();
  await dialog.getByLabel('Color vision-friendly palette').check();
  await dialog.getByLabel('Text size').selectOption('larger');
  await dialog.getByLabel('Single-character shortcuts').uncheck();
  await dialog.getByLabel('Show minimap').uncheck();
  await checkAccessibility(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Tree minimap' })).toHaveCount(0);
  await expect(page.locator('html')).toHaveAttribute('data-contrast', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-colorblind', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-text-size', 'larger');
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const previousZoom = await page.locator('output').textContent();
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await expect(page.locator('output')).not.toHaveText(previousZoom!);
  const zoom = await page.locator('output').textContent();
  await page.locator('canvas').press('-');
  await expect(page.locator('output')).toHaveText(zoom!);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-text-size', 'larger');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Reset preferences' }).click();
  await expect(dialog.getByLabel('Show minimap')).toBeChecked();
});

test('keeps long German labels usable on a 320px mobile viewport', async ({ browser, baseURL }, info) => {
  const context = await browser.newContext({ baseURL, locale: 'de-DE', viewport: { width: 320, height: 760 },
    isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    expect((await page.goto('/de/unknown-branch'))?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Falscher Zweig.' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    for (const path of ['/de/', '/de/guides/familysearch', '/de/app?demo']) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    }
    await expect(page.getByRole('combobox', { name: 'Person suchen' })).toBeVisible();
    await page.getByRole('button', { name: 'Einstellungen', exact: true }).tap();
    const dialog = page.getByRole('dialog', { name: 'Einstellungen' });
    await expect(dialog.getByLabel('Palette für Farbsehschwächen')).toBeInViewport();
    await checkAccessibility(page);
    await page.screenshot({ path: info.outputPath('de-mobile-settings.png') });
  } finally { await context.close(); }
});
