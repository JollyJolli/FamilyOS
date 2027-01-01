import type { BeforeSendEvent } from '@vercel/analytics';
import { parsePath, publicPaths } from '../i18n/locale.ts';

const trackedPaths = new Set([...publicPaths, '/404']);

export function publicAnalyticsPath(pathname: string) {
  return trackedPaths.has(parsePath(pathname).path.replace(/\/$/, '') || '/');
}

export function sanitizePageView(event: BeforeSendEvent, location: URL): BeforeSendEvent | null {
  if (event.type !== 'pageview' || !publicAnalyticsPath(location.pathname)) return null;
  const url = URL.parse(event.url, location.origin);
  if (!url || url.origin !== location.origin || !publicAnalyticsPath(url.pathname)) return null;
  return { type: 'pageview', url: url.origin + url.pathname };
}
