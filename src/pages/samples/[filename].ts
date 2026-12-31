import type { APIRoute, GetStaticPaths } from 'astro';
import sample from '../../demo/harborwick.ged?raw';

export const prerender = true;

// Keep the extension in the URL parameter so the genealogy ignore rules
// protect data files and backups without excluding the endpoint source.
const filename = 'harborwick.ged';

export const getStaticPaths: GetStaticPaths = () => [{ params: { filename } }];

export const GET: APIRoute = () => new Response(sample, {
  headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Disposition': 'attachment; filename="' + filename + '"' },
});
