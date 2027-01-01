import { ShieldCheck } from 'lucide-react';
import { messages } from '../i18n/messages';
import { localPath, type Locale } from '../i18n/locale';

export function PublicFooter({ locale = 'en' }: { locale?: Locale }) {
  const copy = messages(locale);
  return <footer className="landing-footer shell">
    <div><ShieldCheck size={17} /><span>{copy.local}</span><span className="footer-detail">{copy.staysLocal}</span></div>
    <nav className="footer-links" aria-label={copy.footer}>
      <a href={localPath(locale, '/guides')}>{copy.guides}</a>
      <a href={localPath(locale, '/privacy')}>{copy.privacy}</a>
      <a href={localPath(locale, '/changelog')}>{copy.changelog}</a>
    </nav>
  </footer>;
}
