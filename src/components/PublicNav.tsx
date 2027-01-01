import { ArrowUpRight, CodeXml } from 'lucide-react';
import { messages } from '../i18n/messages';
import { languageNames, languageTags, locales, localPath, type Locale } from '../i18n/locale';
import { Brand } from './Brand';

export function PublicNav({ section, open = false, locale = 'en', path = '/', settings }: {
  section?: 'guides'; open?: boolean; locale?: Locale; path?: string; settings?: React.ReactNode;
}) {
  const copy = messages(locale);
  return <header className="site-header shell">
    <Brand locale={locale} />
    <nav className="public-nav" aria-label={copy.mainNav}>
      <a className="public-nav-link" href={localPath(locale, '/guides')} aria-current={path === '/guides' ? 'page' : section === 'guides' ? 'location' : undefined}>{copy.guides}</a>
      {open ? <a className="button primary public-open" href={localPath(locale, '/app')}>{copy.open}</a>
        : <a className="github-link" href={copy.github} target="_blank" rel="noreferrer"><CodeXml size={15} /> GitHub <ArrowUpRight size={13} /></a>}
      {settings ?? <details className="language-links">
        <summary aria-label={languageNames[locale] + ' · ' + copy.language}>{languageNames[locale]}</summary>
        <ul>{locales.map(option => <li key={option}><a lang={languageTags[option]} hrefLang={languageTags[option]}
          href={localPath(option, path)} data-preferred-language={option} aria-current={option === locale ? 'page' : undefined}>
          {languageNames[option]}
        </a></li>)}</ul>
      </details>}
    </nav>
  </header>;
}
