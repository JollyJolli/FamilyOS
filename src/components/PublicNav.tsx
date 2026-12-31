import { ArrowUpRight, CodeXml } from 'lucide-react';
import { copy } from '../ui/strings';
import { Brand } from './Brand';

export function PublicNav({ section, open = false }: { section?: 'guides'; open?: boolean }) {
  return <header className="site-header shell">
    <Brand />
    <nav className="public-nav" aria-label="Main navigation">
      <a className="public-nav-link" href="/guides" aria-current={section === 'guides' ? 'page' : undefined}>Guides</a>
      {open ? <a className="button primary public-open" href="/app">{copy.open}</a>
        : <a className="github-link" href={copy.github} target="_blank" rel="noreferrer"><CodeXml size={15} /> GitHub <ArrowUpRight size={13} /></a>}
    </nav>
  </header>;
}
