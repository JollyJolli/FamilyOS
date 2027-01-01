import { languageTags, locales, localPath, socialLocales, type Locale } from '../i18n/locale.ts';
import { messages } from '../i18n/messages.ts';

export const siteName = 'FamilyOS';
export const socialPath = '/familyos-social.png';

export interface PageMeta {
  path: string;
  title: string;
  description: string;
  noindex?: boolean;
  type?: 'website' | 'article';
  locale?: Locale;
}

export function viewerMeta(page: 'home' | 'app', locale: Locale): PageMeta {
  const copy = messages(locale);
  return page === 'home' ? { path: '/', title: copy.homeTitle, description: copy.homeDescription, locale }
    : { path: '/app', title: copy.appTitle, description: copy.appDescription, locale, noindex: true };
}

export function alternateLinks(path: string, site: string | URL) {
  return [...locales.map(locale => ({ lang: languageTags[locale], url: new URL(localPath(locale, path), site).href })),
    { lang: 'x-default', url: new URL(path, site).href }];
}

export function applyViewerMeta(meta: PageMeta, site: string) {
  const locale = meta.locale ?? 'en';
  const copy = messages(locale);
  const url = new URL(localPath(locale, meta.path), site).href;
  document.documentElement.lang = languageTags[locale];
  document.title = meta.title;
  const fields = {
    '[name="description"]': meta.description,
    '[name="robots"]': meta.noindex ? 'noindex, follow' : 'index, follow',
    '[property="og:title"]': meta.title,
    '[property="og:description"]': meta.description,
    '[property="og:url"]': url,
    '[property="og:locale"]': socialLocales[locale],
    '[property="og:image:alt"]': copy.socialAlt,
    '[name="twitter:title"]': meta.title,
    '[name="twitter:description"]': meta.description,
    '[name="twitter:image:alt"]': copy.socialAlt,
  };
  for (const [selector, content] of Object.entries(fields)) {
    document.head.querySelector('meta' + selector)?.setAttribute('content', content);
  }
  document.head.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
  for (const { lang, url } of alternateLinks(meta.path, site)) {
    document.head.querySelector('link[rel="alternate"][hreflang="' + lang + '"]')?.setAttribute('href', url);
  }
  let schema = document.querySelector<HTMLScriptElement>('#page-structured-data');
  if (meta.noindex) schema?.remove();
  else {
    if (!schema) {
      schema = document.createElement('script');
      schema.type = 'application/ld+json';
      schema.id = 'page-structured-data';
      document.head.append(schema);
    }
    schema.textContent = JSON.stringify(viewerSchema(site, locale));
  }
}

export function viewerSchema(site: string | URL, locale: Locale = 'en') {
  const copy = messages(locale);
  const root = new URL(localPath(locale, '/'), site).href;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': root + '#website', url: root, name: siteName, inLanguage: languageTags[locale] },
      { '@type': 'WebApplication', '@id': root + '#viewer', name: siteName, url: root,
        description: copy.homeDescription, applicationCategory: 'UtilitiesApplication', inLanguage: languageTags[locale],
        operatingSystem: copy.browserOS, isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' } },
    ],
  };
}

export function breadcrumbs(site: URL, items: { name: string; path: string }[], locale: Locale = 'en') {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(({ name, path }, index) => ({
      '@type': 'ListItem', position: index + 1, name, item: new URL(localPath(locale, path), site).href,
    })),
  };
}
