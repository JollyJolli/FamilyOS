import type { APIRoute } from 'astro';
import { alternateLinks } from '../site/meta';
import { locales, localPath, publicPaths } from '../i18n/locale';

export const GET: APIRoute = ({ site }) => {
  const entries = publicPaths.flatMap(path => {
    const links = alternateLinks(path, site!).map(({ lang, url }) => '<xhtml:link rel="alternate" hreflang="' + lang + '" href="' + url + '"/>').join('');
    return locales.map(locale => '  <url><loc>' + new URL(localPath(locale, path), site).href + '</loc>' + links + '</url>');
  }).join('\n');
  return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
    + entries + '\n</urlset>\n', { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
