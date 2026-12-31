import { ShieldCheck } from 'lucide-react';
import { copy } from '../ui/strings';

export function PublicFooter() {
  return <footer className="landing-footer shell">
    <div><ShieldCheck size={17} /><span>{copy.local}</span><span className="footer-detail">{copy.staysLocal}</span></div>
    <nav className="footer-links" aria-label="Footer">
      <a href="/guides">Guides</a>
      <a href="/privacy">Privacy</a>
      <a href="/changelog">Changelog</a>
    </nav>
  </footer>;
}
