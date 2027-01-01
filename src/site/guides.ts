import { getCollection, getEntry } from 'astro:content';
import { guideSlugs, type GuideSlug, type Locale } from '../i18n/locale';

export const guideId = (locale: Locale, slug: GuideSlug) => locale === 'en' ? slug : locale + '/' + slug;

export async function directory(locale: Locale) {
  const entries = await getCollection('guides');
  return guideSlugs.map(slug => {
    const entry = entries.find(guide => guide.id === guideId(locale, slug));
    if (!entry) throw new Error('Missing guide: ' + locale + '/' + slug);
    return { slug, ...entry };
  }).sort((a, b) => a.data.order - b.data.order);
}

export async function getGuide(locale: Locale, slug: GuideSlug) {
  const entry = await getEntry('guides', guideId(locale, slug));
  if (!entry) throw new Error('Missing guide: ' + locale + '/' + slug);
  return entry;
}
