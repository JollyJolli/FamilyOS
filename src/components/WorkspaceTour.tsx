import { useLayoutEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { useViewer } from '../i18n/viewer';
import { format } from '../i18n/messages';

export const tourSteps = [
  { target: 'search', title: 'search', text: 'tourSearch' },
  { target: 'zoom', title: 'tourZoomTitle', text: 'tourZoom' },
  { target: 'profile', title: 'tourProfileTitle', text: 'tourProfile' },
  { target: 'minimap', title: 'tourMapTitle', text: 'tourMap' },
  { target: 'family', title: 'tourFamilyTitle', text: 'tourFamily' },
  { target: 'history', title: 'tourHistoryTitle', text: 'tourHistory' },
] as const;

export function WorkspaceTour({ step, move, close }: { step: number; move: (step: number) => void; close: () => void }) {
  const { copy } = useViewer();
  const item = tourSteps[step];
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const mask = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const host = root.current?.parentElement;
    const tip = bubble.current;
    const ring = mask.current;
    if (!host || !tip || !ring) return;
    const observer = new ResizeObserver(position);
    const watched = new Set<Element>();
    function position() {
      const target = host!.querySelector('[data-tour="' + item.target + '"]');
      if (target && !watched.has(target)) { observer.observe(target); watched.add(target); }
      const frame = host!.getBoundingClientRect();
      const anchor = target?.getBoundingClientRect();
      if (!anchor || !anchor.width || !anchor.height) {
        ring!.hidden = true;
        tip!.style.inset = 'auto 12px 16px auto';
        return;
      }
      ring!.hidden = false;
      const left = anchor.left - frame.left;
      const top = anchor.top - frame.top;
      const bottom = anchor.bottom - frame.top;
      const width = tip!.offsetWidth, height = tip!.offsetHeight;
      const gap = 13;
      const below = bottom + gap + height <= frame.height - 9;
      const above = top - gap - height >= 9;
      const side = !below && !above && left >= width + gap;
      const x = side ? left - width - gap : Math.max(9, Math.min(left, frame.width - width - 12));
      const y = item.target === 'search' ? frame.height - height - 75
        : below ? bottom + gap : above ? top - height - gap
        : side ? Math.min(top, frame.height - height - 9) : frame.height - height - 12;
      tip!.style.inset = Math.max(9, y) + 'px auto auto ' + x + 'px';
      Object.assign(ring!.style, {
        left: left - 3 + 'px', top: top - 3 + 'px', width: anchor.width + 6 + 'px', height: anchor.height + 6 + 'px',
      });
    }
    observer.observe(host);
    observer.observe(tip);
    position();
    // A step can open the profile on the same render that positions the tooltip.
    const mutations = new MutationObserver(position);
    mutations.observe(host.querySelector('.workspace-main') ?? host, { childList: true, subtree: true });
    heading.current?.focus({ preventScroll: true });
    return () => { observer.disconnect(); mutations.disconnect(); };
  }, [item]);

  return <div className="tour-layer" ref={root}>
    <div className="tour-highlight" aria-hidden="true" ref={mask} />
    <div className="tour-tooltip" role="dialog" aria-labelledby="tour-title" aria-describedby="tour-text" ref={bubble}>
      <div className="tour-top"><p className="mono">{format(copy.tourProgress, { step: step + 1, total: tourSteps.length })}</p>
        <button className="icon-button" type="button" onClick={close} aria-label={copy.skipTour}><X size={16} /></button>
      </div>
      <div className="tour-copy">
        <img src="/mascot-tour.svg" alt="" width="54" height="45" />
        <div><h2 id="tour-title" tabIndex={-1} ref={heading}>{copy[item.title]}</h2><p id="tour-text">{copy[item.text]}</p></div>
      </div>
      <div className="tour-actions">
        <button className="button secondary" disabled={step === 0} onClick={() => move(step - 1)}><ArrowLeft size={15} /> {copy.goBack}</button>
        {step + 1 < tourSteps.length
          ? <button className="button primary" onClick={() => move(step + 1)}>{copy.next} <ArrowRight size={15} /></button>
          : <button className="button primary" onClick={close}>{copy.finishTour}</button>}
      </div>
    </div>
  </div>;
}
