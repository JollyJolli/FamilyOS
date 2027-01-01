import assert from 'node:assert/strict';
import test from 'node:test';
import { catalog, format, messages } from '../../src/i18n/messages.ts';
import { locales, localPath, parsePath, preferredLocale } from '../../src/i18n/locale.ts';

test('every language has each message and preserves interpolation parameters', () => {
  for (const [key, cells] of Object.entries(catalog)) {
    assert.equal(cells.length, locales.length, key);
    const placeholders = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(match => match[0]).sort();
    for (const [index, text] of cells.entries()) {
      assert.ok(text.trim(), key + ' in ' + locales[index]);
      assert.deepEqual(placeholders(text), placeholders(cells[0]), key + ' in ' + locales[index]);
    }
  }
  for (const locale of locales) {
    assert.equal(messages(locale).slogan.length, 3);
    assert.match(format(messages(locale).duplicateId, { id: '@I190@' }), /@I190@/);
  }
});

test('keeps English URLs and normalizes browser language without losing route identity', () => {
  assert.equal(localPath('en', '/app'), '/app');
  assert.equal(localPath('pt-br', '/'), '/pt-br/');
  assert.deepEqual(parsePath('/de/guides/open-gedcom'), { locale: 'de', path: '/guides/open-gedcom' });
  assert.equal(preferredLocale(['ja-JP', 'pt-PT', 'es-MX']), 'pt-br');
  assert.equal(preferredLocale(['fr-CA', 'en']), 'fr');
  assert.equal(preferredLocale(['ja-JP']), 'en');
});
