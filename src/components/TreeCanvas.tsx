import { useEffect, useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { Focus, Minus, Plus } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import type { TreeLayout } from '../genealogy/layout';
import { attachCamera } from '../graph/camera';
import { hitPerson, paintTree } from '../graph/render';
import { copy } from '../ui/strings';

type Selection = { id: string; serial: number };
type Props = { layout: TreeLayout; selection?: Selection; onSelect: (id: string) => void };

export function TreeCanvas({ layout, selection, onSelect }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const readout = useRef<HTMLOutputElement>(null);
  const camera = useRef<ReturnType<typeof attachCamera> | undefined>(undefined);
  const size = useRef({ width: 0, height: 0, dpr: 1 });
  const active = useRef<string | undefined>(undefined);
  const hover = useRef<string | undefined>(undefined);
  const mode = useRef<'fit' | 'focus' | 'free'>('fit');
  const invalidate = useRef(() => {});
  const reduced = useReducedMotion();

  useLayoutEffect(() => {
    const surface = canvas.current;
    const container = stage.current;
    const context = surface?.getContext('2d');
    if (!surface || !container || !context) return;
    let frame = 0;
    let alive = true;
    function draw() {
      frame = 0;
      const transform = control.transform();
      const { width, height, dpr } = size.current;
      paintTree(context!, layout, transform, width, height, dpr, active.current, hover.current);
      const value = Math.round(transform.k * 1000) / 10 + '%';
      if (readout.current && readout.current.value !== value) readout.current.value = value;
      container!.dataset.ready = 'true';
    }
    const schedule = () => { if (!frame && alive) frame = requestAnimationFrame(draw); };
    const control = attachCamera(surface, schedule, Boolean(reduced), layout.bounds);
    camera.current = control;
    invalidate.current = schedule;
    function resize() {
      const width = container!.clientWidth, height = container!.clientHeight;
      if (!width || !height) return;
      const dpr = window.devicePixelRatio || 1;
      if (width === size.current.width && height === size.current.height && dpr === size.current.dpr && surface!.width === Math.round(width * dpr)) return;
      const previous = size.current;
      size.current = { width, height, dpr };
      surface!.width = Math.round(width * dpr);
      surface!.height = Math.round(height * dpr);
      const person = active.current ? layout.nodes.get(active.current) : undefined;
      if (mode.current === 'focus' && person) control.center(person, width, height, false);
      else if (mode.current === 'fit') control.fit(width, height, false);
      else control.pan((width - previous.width) / 2, (height - previous.height) / 2);
      schedule();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    window.addEventListener('resize', resize);
    const free = () => { mode.current = 'free'; };
    surface.addEventListener('wheel', free, { passive: true });
    surface.addEventListener('pointerdown', free);
    resize();
    schedule();
    void document.fonts.ready.then(schedule);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', resize);
      surface.removeEventListener('wheel', free);
      surface.removeEventListener('pointerdown', free);
      control.destroy();
    };
  }, [layout, reduced]);

  useEffect(() => {
    active.current = selection?.id;
    if (selection) {
      const node = layout.nodes.get(selection.id);
      if (node) {
        mode.current = 'focus';
        const { width, height } = size.current;
        camera.current?.center(node, width, height);
      }
    }
    invalidate.current();
  }, [layout, selection]);

  const fit = () => {
    mode.current = 'fit';
    camera.current?.fit(size.current.width, size.current.height);
  };
  const scale = (factor: number) => {
    mode.current = 'free';
    camera.current?.scale(factor);
  };
  function keys(event: KeyboardEvent<HTMLCanvasElement>) {
    const steps: Record<string, [number, number]> = { ArrowLeft: [70, 0], ArrowRight: [-70, 0], ArrowUp: [0, 70], ArrowDown: [0, -70] };
    const step = steps[event.key];
    if (step) {
      mode.current = 'free';
      camera.current?.pan(...step);
    } else if (event.key === '+' || event.key === '=') scale(1.3);
    else if (event.key === '-') scale(1 / 1.3);
    else if (event.key === '0') fit();
    else return;
    event.preventDefault();
  }

  function hit(x: number, y: number) {
    if (!camera.current || !canvas.current) return;
    const box = canvas.current.getBoundingClientRect();
    return hitPerson(layout, camera.current.transform(), x - box.left, y - box.top);
  }

  return <div className="stage" ref={stage} data-node-count={layout.nodes.size}>
    <canvas ref={canvas} tabIndex={0} aria-label={copy.workspace + '. ' + copy.keyboard + ' ' + copy.search + ' in the toolbar.'}
      onKeyDown={keys}
      onClick={event => {
        const person = hit(event.clientX, event.clientY);
        if (person) onSelect(person);
      }}
      onPointerMove={event => {
        const id = event.buttons ? undefined : hit(event.clientX, event.clientY);
        if (id === hover.current) return;
        hover.current = id;
        event.currentTarget.classList.toggle('over-person', Boolean(id));
        invalidate.current();
      }}
      onPointerLeave={event => {
        hover.current = undefined;
        event.currentTarget.classList.remove('over-person');
        invalidate.current();
      }} />
    <div className="canvas-key mono" aria-hidden="true">
      {copy.canvasLegend.map(label => <span key={label}><i />{label}</span>)}
    </div>
    <div className="camera-controls" aria-label={copy.dragControls}>
      <button className="icon-button" title={copy.zoomOut} aria-label={copy.zoomOut} onClick={() => scale(1 / 1.3)}><Minus size={16} /></button>
      <output className="mono" ref={readout} aria-label={copy.zoomLevel} aria-live="off">100%</output>
      <button className="icon-button" title={copy.zoomIn} aria-label={copy.zoomIn} onClick={() => scale(1.3)}><Plus size={16} /></button>
      <button className="icon-button fit-control" title={copy.fit} aria-label={copy.fit} onClick={fit}><Focus size={18} /></button>
    </div>
  </div>;
}
