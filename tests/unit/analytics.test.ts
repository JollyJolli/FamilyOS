import assert from 'node:assert/strict';
import test from 'node:test';
import { locales, localPath, publicPaths } from '../../src/i18n/locale.ts';
import { sanitizePageView } from '../../src/site/analytics.ts';

const origin = 'https://familyos.formen.cc';
const event = (path: string) => ({ type: 'pageview' as const, url: origin + path });

test('only sends known public page views and strips queries and fragments in all locales', () => {
  for (const locale of locales) {
    for (const path of [...publicPaths, '/404']) {
      const url = localPath(locale, path);
      const full = url + '?filename=private.ged#profile';
      assert.deepEqual(sanitizePageView(event(full), new URL(origin + full)), event(url));
    }
    const app = localPath(locale, '/app/') + '?demo#profile';
    assert.equal(sanitizePageView(event(app), new URL(origin)), null);
    assert.equal(sanitizePageView(event('/'), new URL(origin + app)), null);
  }
  assert.equal(sanitizePageView(event('/unknown/private.ged'), new URL(origin)), null);
  assert.equal(sanitizePageView({ ...event('/'), type: 'event' }, new URL(origin)), null);
  assert.equal(sanitizePageView({ type: 'pageview', url: 'https://other.example/' }, new URL(origin)), null);
});
