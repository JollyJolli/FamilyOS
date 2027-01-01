export const locales = ['en', 'es', 'pt-br', 'it', 'de', 'fr'] as const;
export type Locale = typeof locales[number];
export const languageNames: Record<Locale, string> = {
  en: 'English', es: 'Español', 'pt-br': 'Português (Brasil)', it: 'Italiano', de: 'Deutsch', fr: 'Français',
};
export const languageTags: Record<Locale, string> = { en: 'en', es: 'es', 'pt-br': 'pt-BR', it: 'it', de: 'de', fr: 'fr' };
export const socialLocales: Record<Locale, string> = { en: 'en_US', es: 'es_ES', 'pt-br': 'pt_BR', it: 'it_IT', de: 'de_DE', fr: 'fr_FR' };
export const guideSlugs = ['what-is-gedcom', 'open-gedcom', 'ancestry', 'myheritage', 'familysearch', 'troubleshooting'] as const;
export type GuideSlug = typeof guideSlugs[number];
export const publicPaths = ['/', '/guides', ...guideSlugs.map(slug => '/guides/' + slug), '/privacy', '/changelog'];
export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && locales.some(locale => locale === value);
}
export function preferredLocale(languages: readonly string[]) {
  for (const language of languages) {
    const tag = language.toLowerCase().split('-')[0];
    if (tag === 'pt') return 'pt-br';
    if (isLocale(tag)) return tag;
  }
  return 'en';
}
export function localPath(locale: Locale, path: string) {
  return locale === 'en' || path.startsWith('/samples/') ? path : '/' + locale + path;
}
export function parsePath(path: string): { locale: Locale; path: string } {
  const segment = path.split('/')[1];
  return isLocale(segment) && segment !== 'en' ? { locale: segment, path: path.slice(segment.length + 1) || '/' }
    : { locale: 'en', path };
}
