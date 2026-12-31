import { copy } from '../ui/strings';

export function Brand({ onHome, small }: { onHome?: () => void; small?: boolean }) {
  return <a className={'brand' + (small ? ' brand-small' : '')} href="/" onClick={event => {
    if (onHome && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      onHome();
    }
  }}>
    <img src="/familyos.svg" alt="" width={small ? 31 : 36} height={small ? 31 : 36} />
    <span>{copy.brand.slice(0, -2)}<strong>OS</strong></span>
  </a>;
}
