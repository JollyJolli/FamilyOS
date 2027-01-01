import { localPath, type Locale } from '../i18n/locale';

export function Brand({ onHome, small, locale = 'en' }: { onHome?: () => void; small?: boolean; locale?: Locale }) {
  return <a className={'brand' + (small ? ' brand-small' : '')} href={localPath(locale, '/')} onClick={event => {
    if (onHome && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      onHome();
    }
  }}>
    <img src="/familyos.svg" alt="" width={small ? 31 : 36} height={small ? 31 : 36} />
    <span>Family<strong>OS</strong></span>
  </a>;
}
