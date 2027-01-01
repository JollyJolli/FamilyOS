import { useLayoutEffect, useMemo, useRef, type KeyboardEvent } from 'react';
import { ArrowLeft, ArrowRight, Focus, Minus, Plus, UsersRound } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { CARD_H, CARD_W, type Rect, type TreeLayout } from '../genealogy/layout';
import { attachCamera, personScale } from '../graph/camera';
import { hitPerson, paintTree, type CanvasOptions, type Highlight } from '../graph/render';
import { avatarSource, avatarVariant } from '../ui/avatar';
import type { Destination } from '../ui/navigation';
import { useViewer } from '../i18n/viewer';
import { languageTags } from '../i18n/locale';
import { treePalette } from '../ui/palette';
import { MAP_HEIGHT, MAP_WIDTH, Minimap, minimapTransform } from './Minimap';

type Props = {
  layout: TreeLayout; destination: Destination; revision: number;
  highlight?: Highlight; onSelect: (id: string) => void; onFit: () => void;
  onFamily: () => void; goBack: () => void; goForward: () => void; canBack: boolean; canForward: boolean;
};

export function TreeCanvas({ layout, destination, revision, highlight, onSelect, onFit,
  onFamily, goBack, goForward, canBack, canForward }: Props) {
  const { copy, prefs, locale } = useViewer();
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const readout = useRef<HTMLOutputElement>(null);
  const viewport = useRef<SVGRectElement>(null);
  const camera = useRef<ReturnType<typeof attachCamera> | undefined>(undefined);
  const size = useRef({ width: 0, height: 0, dpr: 1 });
  const active = useRef<Highlight | undefined>(undefined);
  const hover = useRef<string | undefined>(undefined);
  const mode = useRef<'destination' | 'free'>('destination');
  const invalidation = useRef(() => {});
  const systemReduced = useReducedMotion();
  const reduced = useRef(Boolean(systemReduced || prefs.reduceMotion));
  const options = useMemo<CanvasOptions>(() => ({
    copy, locale, branchColors: treePalette(prefs.colorblind, prefs.contrast), contrast: prefs.contrast,
    numbers: new Intl.NumberFormat(languageTags[locale], { maximumFractionDigits: 1 }),
  }), [copy, locale, prefs.colorblind, prefs.contrast]);
  const appearance = useRef(options);
  const map = useMemo(() => minimapTransform(layout), [layout]);
  const target = useRef<{ destination: Destination; bounds?: Rect }>({ destination });

  useLayoutEffect(() => {
    const surface = canvas.current;
    const container = stage.current;
    const context = surface?.getContext('2d');
    if (!surface || !container || !context) return;
    let frame = 0;
    let alive = true;
    const sprites = new Map<number, HTMLImageElement>();

    function avatar(id: string) {
      const key = avatarVariant(id);
      let img = sprites.get(key);
      if (!img) {
        img = new Image(96, 96);
        img.onload = schedule;
        img.src = avatarSource(key);
        sprites.set(key, img);
      }
      return img.complete && img.naturalWidth ? img : undefined;
    }

    function draw() {
      frame = 0;
      const transform = control.transform();
      const { width, height, dpr } = size.current;
      paintTree(context!, layout, transform, width, height, dpr, active.current, hover.current, avatar, appearance.current);
      const value = appearance.current.numbers.format(transform.k * 100) + '%';
      if (readout.current && readout.current.value !== value) readout.current.value = value;
      const rect = viewport.current;
      if (rect) {
        const left = map.x - transform.x / transform.k * map.k, top = map.y - transform.y / transform.k * map.k;
        const x = Math.max(1, Math.min(MAP_WIDTH - 3, left));
        const y = Math.max(1, Math.min(MAP_HEIGHT - 3, top));
        rect.setAttribute('x', String(x));
        rect.setAttribute('y', String(y));
        rect.setAttribute('width', String(Math.max(2, Math.min(MAP_WIDTH - 1, left + width / transform.k * map.k) - x)));
        rect.setAttribute('height', String(Math.max(2, Math.min(MAP_HEIGHT - 1, top + height / transform.k * map.k) - y)));
      }
      container!.dataset.ready = 'true';
    }
    function schedule() { if (!frame && alive) frame = requestAnimationFrame(draw); }
    const control = attachCamera(surface, schedule, () => reduced.current, layout.bounds);
    camera.current = control;
    invalidation.current = schedule;

    function resize() {
      const width = container!.clientWidth, height = container!.clientHeight;
      if (!width || !height) return;
      const dpr = window.devicePixelRatio || 1;
      if (width === size.current.width && height === size.current.height && dpr === size.current.dpr && surface!.width === Math.round(width * dpr)) return;
      const previous = size.current;
      size.current = { width, height, dpr };
      surface!.width = Math.round(width * dpr);
      surface!.height = Math.round(height * dpr);
      if (mode.current === 'destination') {
        const next = target.current;
        const person = next.destination.kind === 'person' ? layout.nodes.get(next.destination.id) : undefined;
        if (person) control.center(person, width, height, previous.width > 0
          && Math.abs(control.transform().k - personScale(previous.width)) > .02);
        else control.fit(width, height, false, next.bounds);
      } else control.pan((width - previous.width) / 2, (height - previous.height) / 2);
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
  }, [layout, map]);

  useLayoutEffect(() => {
    if (appearance.current.locale !== options.locale) mode.current = 'free';
    appearance.current = options;
    reduced.current = Boolean(systemReduced || prefs.reduceMotion);
    invalidation.current();
  }, [options, systemReduced, prefs.reduceMotion, prefs.minimap]);

  const familyIds = highlight?.relatives;
  useLayoutEffect(() => {
    active.current = highlight;
    invalidation.current();
  }, [highlight]);

  useLayoutEffect(() => {
    const { width, height } = size.current;
    const node = destination.kind === 'all' ? undefined : layout.nodes.get(destination.id);
    let bounds: Rect | undefined;
    if (destination.kind === 'family' && node) {
      let left = node.x, top = node.y, right = node.x + CARD_W, bottom = node.y + CARD_H;
      for (const id of familyIds ?? []) {
        const relative = layout.nodes.get(id);
        if (!relative) continue;
        left = Math.min(left, relative.x); top = Math.min(top, relative.y);
        right = Math.max(right, relative.x + CARD_W); bottom = Math.max(bottom, relative.y + CARD_H);
      }
      bounds = { x: left, y: top, w: right - left, h: bottom - top };
    }
    target.current = { destination, bounds };
    mode.current = 'destination';
    if (destination.kind === 'person' && node) camera.current?.center(node, width, height);
    else camera.current?.fit(width, height, destination.kind === 'family', bounds);
  }, [layout, destination, revision, familyIds]);

  const scale = (factor: number) => { mode.current = 'free'; camera.current?.scale(factor); };
  const pan = (x: number, y: number) => { mode.current = 'free'; camera.current?.pan(x, y); };

  function keys(event: KeyboardEvent<HTMLCanvasElement>) {
    const steps: Record<string, [number, number]> = { ArrowLeft: [70, 0], ArrowRight: [-70, 0], ArrowUp: [0, 70], ArrowDown: [0, -70] };
    const step = steps[event.key];
    if (step && !event.ctrlKey && !event.metaKey && !event.altKey) {
      pan(...step);
      event.preventDefault();
    }
  }

  function hit(x: number, y: number) {
    if (!camera.current || !canvas.current) return;
    const box = canvas.current.getBoundingClientRect();
    return hitPerson(layout, camera.current.transform(), x - box.left, y - box.top);
  }

  return <div className="stage" ref={stage} data-node-count={layout.nodes.size} data-view={destination.kind}>
    <canvas ref={canvas} tabIndex={0} role="img" aria-label={copy.workspace + '. ' + copy.keyboard}
      onKeyDown={keys}
      onClick={event => { const person = hit(event.clientX, event.clientY); if (person) onSelect(person); }}
      onPointerMove={event => {
        const id = event.buttons ? undefined : hit(event.clientX, event.clientY);
        if (id === hover.current) return;
        hover.current = id;
        event.currentTarget.classList.toggle('over-person', Boolean(id));
        invalidation.current();
      }}
      onPointerLeave={event => {
        hover.current = undefined;
        event.currentTarget.classList.remove('over-person');
        invalidation.current();
      }} />
    <div className="view-controls" role="group" aria-label={copy.history} data-tour="history">
      <button className="icon-button" title={copy.back} aria-label={copy.back} disabled={!canBack} onClick={goBack}><ArrowLeft size={17} /></button>
      <button className="icon-button" title={copy.forward} aria-label={copy.forward} disabled={!canForward} onClick={goForward}><ArrowRight size={17} /></button>
      <button className="button family-control" title={copy.focusFamily} aria-label={copy.focusFamily} data-tour="family" disabled={!highlight} onClick={onFamily}>
        <UsersRound size={16} /><span>{copy.focusFamily}</span>
      </button>
    </div>
    {prefs.minimap && <Minimap ref={viewport} layout={layout} pan={pan} jump={(x, y) => {
      mode.current = 'free';
      camera.current?.lookAt(x, y, size.current.width, size.current.height);
    }} />}
    <div className="canvas-key mono">
      {copy.canvasLegend.map(label => <span key={label}><i />{label}</span>)}
    </div>
    <div className="camera-controls" role="group" aria-label={copy.dragControls} data-tour="zoom">
      <button className="icon-button" title={copy.zoomOut} aria-label={copy.zoomOut} data-camera="out" onClick={() => scale(1 / 1.3)}><Minus size={16} /></button>
      <output className="mono" ref={readout} aria-label={copy.zoomLevel} aria-live="off">100%</output>
      <button className="icon-button" title={copy.zoomIn} aria-label={copy.zoomIn} data-camera="in" onClick={() => scale(1.3)}><Plus size={16} /></button>
      <button className="icon-button fit-control" title={copy.fit} aria-label={copy.fit} data-camera="fit" onClick={onFit}><Focus size={18} /></button>
    </div>
  </div>;
}
