import { expect, test, type Page } from '@playwright/test';
import { sample551 } from '../fixtures/cases';
import { performanceGedcom } from '../fixtures/performance.mjs';

const upload = (page: Page, name: string, content: string) => page
  .getByLabel('Choose a GEDCOM file', { exact: true })
  .setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(content) });

test('opens direct, previews the fictional family, and explores a real demo profile', async ({ page }, info) => {
  await page.goto('/app');
  await expect(page.getByRole('heading', { name: 'Open your family tree' })).toBeVisible();
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Explore yours.');
  await page.screenshot({ path: info.outputPath('landing.png'), animations: 'disabled' });
  await page.getByRole('button', { name: /June Mercer/ }).click();
  await expect(page.getByRole('button', { name: /June Mercer/ })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Person profile' }).click();
  await expect(page).toHaveURL(/\/app\?demo$/);
  await expect(page.getByText('64 people · 23 families')).toBeVisible();
  await expect(page.getByText('5 branches')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'June Mercer' })).toBeVisible();
  await expect(page.getByText('ABT 1950', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Mara Vale/ }).click();
  await expect(page.getByRole('heading', { name: 'Mara Vale' })).toBeVisible();
  await expect(page.getByText('Harborwick community register (fictional)')).toBeVisible();
  await expect(page.locator('.camera-controls output')).toHaveText('130%');
  await page.screenshot({ path: info.outputPath('profile.png'), animations: 'disabled' });
  await page.getByRole('button', { name: 'Close profile' }).click();
  await expect(page.getByRole('complementary', { name: 'Person profile' })).toHaveCount(0);
  const canvas = page.locator('.stage canvas');
  await canvas.press('+');
  await expect(page.locator('.camera-controls output')).toHaveText('169%');
  await page.getByRole('button', { name: 'Fit entire tree' }).click();
  await expect(page.locator('.camera-controls output')).not.toHaveText('169%');
  await expect(page.locator('.stage')).toHaveAttribute('data-node-count', '64');
  await page.screenshot({ path: info.outputPath('overview.png'), animations: 'disabled' });
  const fullscreen = page.getByRole('button', { name: 'Enter fullscreen' });
  if (await fullscreen.isVisible()) {
    await fullscreen.click();
    await page.getByRole('button', { name: 'Exit fullscreen' }).click();
    await expect(fullscreen).toBeVisible();
  }
  await page.getByRole('button', { name: 'Close file' }).click();
  await expect(page.getByRole('heading', { name: 'Open your family tree' })).toBeVisible();
  await expect(page).toHaveURL(/\/app$/);
});

test('transfers a landing file in memory, renders text safely, retries and replaces data', async ({ page, baseURL }) => {
  const requests: string[] = [];
  const writes: string[] = [];
  const consoleMessages: string[] = [];
  page.on('request', request => {
    requests.push(request.url());
    if (request.method() !== 'GET' || request.postData() !== null) writes.push(request.method());
  });
  page.on('websocket', () => writes.push('WebSocket'));
  page.on('console', message => consoleMessages.push(message.text()));
  await page.goto('/');
  await page.getByRole('button', { name: 'Open GEDCOM' }).click();
  await upload(page, 'private-family.ged', sample551);
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByText('6 people · 2 families')).toBeVisible();
  await expect(page.getByText('3 branches')).toBeVisible();
  await expect(page.locator('.stage')).toHaveAttribute('data-node-count', '6');
  await page.getByText(/Import notes/).click();
  await expect(page.getByText(/@MISSING@/)).toBeVisible();
  await page.getByText(/Import notes/).click();

  await page.keyboard.press('/');
  const search = page.getByRole('combobox');
  await expect(search).toBeFocused();
  await search.fill('zoe wren');
  await expect(page.getByRole('option')).toHaveCount(2);
  await search.press('Enter');
  await expect(page.getByRole('heading', { name: 'Zoë Wren' })).toBeVisible();
  await expect(page.getByText(/BET 1901 AND 1904/)).toBeVisible();
  await expect(page.getByText(/<img src=/)).toBeVisible();
  await expect(page.locator('.profile .record-text img')).toHaveCount(0);
  expect(await page.evaluate(() => Reflect.get(window, 'noteRan'))).toBeUndefined();

  await search.fill('sol solo');
  await search.press('Enter');
  await expect(page.getByRole('heading', { name: 'Sól Solo' })).toBeVisible();
  await page.getByRole('button', { name: 'Fit entire tree' }).click();

  await upload(page, 'invalid.ged', 'this is not GEDCOM');
  await expect(page.getByRole('alert')).toContainText('does not look like a GEDCOM');
  await upload(page, 'try-again.gedcom', '0 HEAD\n1 GEDC\n2 VERS 7.0\n0 @R@ INDI\n1 NAME Retry /Person/\n0 TRLR');
  await expect(page.getByText('1 person · 0 families')).toBeVisible();
  await search.fill('wren');
  await expect(page.getByText('No people match your search.')).toBeVisible();
  await search.fill('retry');
  await search.press('Enter');
  await expect(page.getByRole('heading', { name: 'Retry Person' })).toBeVisible();
  expect(requests.every(url => url.startsWith(baseURL + '/'))).toBe(true);
  expect(writes).toEqual([]);
  expect(requests.join(' ')).not.toMatch(/private-family|familyos\.invalid|try-again|Wren/);
  expect(consoleMessages.join(' ')).not.toMatch(/private-family|familyos\.invalid|try-again|Wren/);
  const stored = await page.evaluate(() => [localStorage.length, sessionStorage.length]);
  expect(stored).toEqual([0, 0]);
});

test('handles a mobile viewport, touch controls, drag and drop, and reduced motion', async ({ browser, baseURL }, info) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
    baseURL });
  const page = await context.newPage();
  try {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Explore demo' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await page.screenshot({ path: info.outputPath('mobile-landing.png'), fullPage: true });
    await page.evaluate(content => {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File([content], 'dropped.ged', { type: 'text/plain' }));
      document.querySelector('.app-root')!.dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }));
    }, sample551);
    await expect(page.getByText('dropped.ged')).toBeVisible();
    const search = page.getByRole('combobox');
    await search.fill('sol solo');
    await page.getByRole('option').tap();
    await expect(page.getByRole('heading', { name: 'Sól Solo' })).toBeVisible();
    const stage = page.locator('.stage');
    await expect(stage).toHaveAttribute('data-ready', 'true');
    expect(await stage.evaluate(node => node.clientHeight)).toBeGreaterThan(140);
    const scale = page.locator('.camera-controls output');
    const before = await scale.textContent();
    await page.getByRole('button', { name: 'Zoom in' }).tap();
    await expect(scale).not.toHaveText(before!);
    await page.screenshot({ path: info.outputPath('mobile-workspace.png') });
    await page.getByRole('button', { name: 'Close profile' }).tap();
    await page.getByRole('button', { name: 'Fit entire tree' }).tap();
    await expect(page.getByRole('complementary', { name: 'Person profile' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Previous view' }).tap();
    await expect(page.getByRole('heading', { name: 'Sól Solo' })).toBeVisible();
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  } finally {
    await context.close();
  }
});

test('navigates between people, their immediate family, and the complete tree', async ({ page }, info) => {
  await page.goto('/app?demo');
  const stage = page.locator('.stage');
  await expect(stage).toHaveAttribute('data-view', 'all');
  await expect(stage).toHaveAttribute('data-ready', 'true');
  const minimap = page.getByRole('button', { name: 'Tree minimap' });
  await expect(minimap).toBeVisible();
  const initial = await stage.locator('canvas').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  const mapBox = (await minimap.boundingBox())!;
  await page.mouse.click(mapBox.x + mapBox.width * .78, mapBox.y + mapBox.height * .32);
  await expect.poll(() => stage.locator('canvas').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())).not.toBe(initial);

  const search = page.getByRole('combobox');
  await search.fill('Mara Vale');
  await search.press('Enter');
  await expect(page.getByRole('heading', { name: 'Mara Vale' })).toBeVisible();
  await page.getByRole('button', { name: 'Focus family' }).click();
  await expect(stage).toHaveAttribute('data-view', 'family');
  await expect(page.getByRole('heading', { name: 'Mara Vale' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lena Ortiz' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Dorian Reed' })).toBeVisible();
  await expect(page.locator('.camera-controls output')).not.toHaveText('130%');
  await page.waitForFunction(() => Array.from(document.images)
    .filter(img => img.classList.contains('avatar')).every(img => img.complete));
  await page.screenshot({ path: info.outputPath('family-focus.png'), animations: 'disabled' });
  await page.getByRole('button', { name: 'Fit entire tree' }).click();
  await expect(stage).toHaveAttribute('data-view', 'all');
  await expect(page.getByRole('complementary', { name: 'Person profile' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Previous view' }).click();
  await expect(stage).toHaveAttribute('data-view', 'family');
  await page.getByRole('button', { name: 'Previous view' }).click();
  await expect(stage).toHaveAttribute('data-view', 'person');
  await page.getByRole('button', { name: 'Next view' }).click();
  await expect(stage).toHaveAttribute('data-view', 'family');
  await page.getByRole('button', { name: 'Theo Vale' }).click();
  await expect(page.getByRole('heading', { name: 'Theo Vale' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next view' })).toBeDisabled();
});

test('benchmarks the production viewer with 1,000 people', async ({ page, browser }, info) => {
  await page.goto('/app');
  await page.getByRole('button', { name: 'Open GEDCOM', exact: true }).last().waitFor();
  // Wait for hydration before instrumenting the file input.
  await page.locator('astro-island').evaluate(island => new Promise<void>(resolve => {
    if (!island.hasAttribute('ssr')) resolve();
    else island.addEventListener('astro:hydrate', () => resolve(), { once: true });
  }));
  await page.evaluate(() => {
    const marks: Record<string, number[]> = {};
    Reflect.set(window, 'benchmark', marks);
    const mark = (name: string, value: number) => (marks[name] ??= []).push(value);
    document.addEventListener('change', event => {
      if ((event.target as HTMLInputElement).type !== 'file') return;
      const start = performance.now();
      const watcher = new MutationObserver(() => {
        if (!document.querySelector('.stage[data-ready="true"]')) return;
        mark('import', performance.now() - start);
        watcher.disconnect();
      });
      watcher.observe(document.body, { attributes: true, childList: true, subtree: true });
    }, true);
    document.addEventListener('input', event => {
      if (!(event.target as Element).matches('[role="combobox"]')) return;
      const start = performance.now();
      const watcher = new MutationObserver(() => {
        if (!document.querySelector('[role="option"]')) return;
        mark('search', performance.now() - start);
        watcher.disconnect();
      });
      watcher.observe(document.body, { childList: true, subtree: true });
    }, true);
    function afterFrame(type: string) {
      const start = performance.now();
      requestAnimationFrame(() => setTimeout(() => mark(type, performance.now() - start), 0));
    }
    window.addEventListener('mousemove', event => {
      if (event.buttons && document.querySelector('.stage')) afterFrame('pan');
    }, true);
    document.addEventListener('wheel', event => {
      if (event.target instanceof HTMLCanvasElement) afterFrame('zoom');
    }, { capture: true, passive: true });
  });

  await upload(page, 'synthetic-1000.ged', performanceGedcom());
  await expect(page.getByText('1,000 people · 325 families')).toBeVisible();
  await expect(page.getByText('25 branches')).toBeVisible();
  const stage = page.locator('.stage');
  await expect(stage).toHaveAttribute('data-node-count', '1000');
  await expect(stage).toHaveAttribute('data-ready', 'true');
  await page.screenshot({ path: info.outputPath('1000-overview.png'), animations: 'disabled' });

  const canvas = stage.locator('canvas');
  const box = (await canvas.boundingBox())!;
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  const initial = await canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL());
  await page.mouse.down();
  await page.mouse.move(x + 130, y + 65, { steps: 24 });
  await page.mouse.up();
  await expect.poll(() => canvas.evaluate((node: HTMLCanvasElement) => node.toDataURL())).not.toBe(initial);
  const scale = page.locator('.camera-controls output');
  const overview = await scale.textContent();
  for (let i = 0; i < 14; i++) await page.mouse.wheel(0, i % 2 ? 165 : -170);
  await expect(scale).not.toHaveText(overview!);

  const search = page.getByRole('combobox');
  await search.fill('person 39 branch 24');
  await expect(page.getByRole('option', { name: /Person 39 Branch 24/ })).toBeVisible();
  await search.press('Enter');
  await expect(page.getByRole('heading', { name: 'Person 39 Branch 24' })).toBeVisible();
  await expect(scale).toHaveText('130%');
  await page.screenshot({ path: info.outputPath('1000-detail.png'), animations: 'disabled' });

  const timing = await page.evaluate(() => Reflect.get(window, 'benchmark') as Record<string, number[]>);
  expect(timing.import).toHaveLength(1);
  expect(timing.search?.length).toBeGreaterThan(0);
  expect(timing.pan?.length).toBeGreaterThan(10);
  expect(timing.zoom?.length).toBeGreaterThan(10);
  const summarize = (values: number[]) => {
    const ordered = [...values].sort((a, b) => a - b);
    return { samples: values.length, median: Number(ordered[Math.floor((values.length - 1) / 2)].toFixed(1)),
      p95: Number(ordered[Math.ceil(values.length * .95) - 1].toFixed(1)) };
  };
  console.log('FamilyOS benchmark Chromium ' + browser.version(), Object.fromEntries(
    Object.entries(timing).map(([key, values]) => [key, summarize(values)]),
  ));
});

test('fits and explores a single connected 1,000-person component', async ({ page }, info) => {
  await page.goto('/app');
  await page.locator('astro-island:not([ssr])').waitFor({ state: 'attached' });
  await upload(page, 'connected-1000.ged', performanceGedcom(true));
  await expect(page.getByText('1,000 people · 349 families')).toBeVisible();
  await expect(page.getByText('1 branch', { exact: true })).toBeVisible();
  const stage = page.locator('.stage');
  await expect(stage).toHaveAttribute('data-node-count', '1000');
  await expect(stage).toHaveAttribute('data-ready', 'true');
  await page.screenshot({ path: info.outputPath('1000-connected.png'), animations: 'disabled' });
  await page.getByRole('combobox').fill('person 39 branch 24');
  await page.getByRole('combobox').press('Enter');
  await expect(page.getByRole('heading', { name: 'Person 39 Branch 24' })).toBeVisible();
  await expect(page.locator('.camera-controls output')).toHaveText('130%');
  await expect(page.getByRole('button', { name: 'Tree minimap' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('1000-connected-detail.png'), animations: 'disabled' });
});
