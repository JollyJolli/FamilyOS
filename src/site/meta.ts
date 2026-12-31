export const siteName = 'FamilyOS';

export const homeMeta = {
  path: '/',
  title: 'FamilyOS — Free GEDCOM Viewer & Interactive Family Tree',
  description: 'Open a GEDCOM file and explore your family tree in a free browser viewer. Search for relatives and see every branch. Your file stays on your device.',
} as const;

export const appMeta = {
  path: '/app',
  title: 'GEDCOM Workspace · FamilyOS',
  description: 'Open a local GEDCOM file, search for relatives, and explore the family tree in your browser.',
  noindex: true,
} as const;

export interface PageMeta {
  path: string;
  title: string;
  description: string;
  noindex?: boolean;
  type?: 'website' | 'article';
}

export const socialPath = '/familyos-social.png';
export const socialAlt = 'FamilyOS mascot beside the words “Every family has lore. Explore yours.” and a stylized family tree.';

export function applyViewerMeta(meta: PageMeta, site: string) {
  const url = new URL(meta.path, site).href;
  document.title = meta.title;
  const fields = {
    '[name="description"]': meta.description,
    '[name="robots"]': meta.noindex ? 'noindex, follow' : 'index, follow',
    '[property="og:title"]': meta.title,
    '[property="og:description"]': meta.description,
    '[property="og:url"]': url,
    '[name="twitter:title"]': meta.title,
    '[name="twitter:description"]': meta.description,
  };
  for (const [selector, content] of Object.entries(fields)) {
    document.head.querySelector('meta' + selector)?.setAttribute('content', content);
  }
  document.head.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
  let schema = document.querySelector<HTMLScriptElement>('#page-structured-data');
  if (meta.noindex) schema?.remove();
  else {
    if (!schema) {
      schema = document.createElement('script');
      schema.type = 'application/ld+json';
      schema.id = 'page-structured-data';
      document.head.append(schema);
    }
    schema.textContent = JSON.stringify(viewerSchema(site));
  }
}

export function viewerSchema(site: string | URL) {
  const root = new URL('/', site).href;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': root + '#website', url: root, name: siteName, inLanguage: 'en' },
      { '@type': 'WebApplication', '@id': root + '#viewer', name: siteName, url: root,
        description: homeMeta.description, applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any with a modern web browser', isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' } },
    ],
  };
}

export function breadcrumbs(site: URL, items: { name: string; path: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(({ name, path }, index) => ({
      '@type': 'ListItem', position: index + 1, name, item: new URL(path, site).href,
    })),
  };
}
