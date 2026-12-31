import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

export const GET: APIRoute = async ({ site }) => {
  const guides = await getCollection('guides');
  const paths = ['/', '/guides', '/privacy', '/changelog', ...guides.map(guide => '/guides/' + guide.id).sort()];
  const entries = paths.map(path => '  <url><loc>' + new URL(path, site).href + '</loc></url>').join('\n');
  return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + entries + '\n</urlset>\n', { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
