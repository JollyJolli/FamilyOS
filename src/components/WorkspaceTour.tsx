import { useLayoutEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';

export const tourSteps = [
  { target: 'search', title: 'Find a person', text: 'Search across every branch by name or surname. Try Mara Vale and choose a result to fly to their card.' },
  { target: 'zoom', title: 'See the details', text: 'Use plus and minus to zoom. The lime Fit button brings every branch back into view.' },
  { target: 'profile', title: 'Follow a relative', text: 'A person’s profile shows recorded dates, places and immediate relatives. Choose a relative to jump to them.' },
  { target: 'minimap', title: 'Get your bearings', text: 'The purple rectangle shows your current view. Tap or drag anywhere on the minimap to move there.' },
  { target: 'family', title: 'Focus on a family', text: 'Focus family fits the selected person and their immediate relatives. Their cards are outlined in purple.' },
  { target: 'history', title: 'Retrace your steps', text: 'The arrows revisit people, family views and the overview within this file. Fit returns to the complete tree.' },
] as const;

export function WorkspaceTour({ step, move, close }: { step: number; move: (step: number) => void; close: () => void }) {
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
      <div className="tour-top"><p className="mono">Demo tour · {step + 1} of {tourSteps.length}</p>
        <button className="icon-button" type="button" onClick={close} aria-label="Skip tour"><X size={16} /></button>
      </div>
      <div className="tour-copy">
        <img src="/mascot-tour.svg" alt="" width="54" height="45" />
        <div><h2 id="tour-title" tabIndex={-1} ref={heading}>{item.title}</h2><p id="tour-text">{item.text}</p></div>
      </div>
      <div className="tour-actions">
        <button className="button secondary" disabled={step === 0} onClick={() => move(step - 1)}><ArrowLeft size={15} /> Back</button>
        {step + 1 < tourSteps.length
          ? <button className="button primary" onClick={() => move(step + 1)}>Next <ArrowRight size={15} /></button>
          : <button className="button primary" onClick={close}>Finish tour</button>}
      </div>
    </div>
  </div>;
}
