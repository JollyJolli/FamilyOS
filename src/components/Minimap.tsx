import { forwardRef, useMemo, type PointerEvent } from 'react';
import { CARD_H, CARD_W, type TreeLayout } from '../genealogy/layout';
import { treePalette } from '../ui/palette';
import { useViewer } from '../i18n/viewer';

export const MAP_WIDTH = 146;
export const MAP_HEIGHT = 78;

export function minimapTransform(layout: TreeLayout) {
  const k = Math.min((MAP_WIDTH - 8) / Math.max(1, layout.bounds.w), (MAP_HEIGHT - 8) / Math.max(1, layout.bounds.h));
  return { k, x: (MAP_WIDTH - layout.bounds.w * k) / 2, y: (MAP_HEIGHT - layout.bounds.h * k) / 2 };
}

type Props = { layout: TreeLayout; jump: (x: number, y: number) => void; pan: (x: number, y: number) => void };
export const Minimap = forwardRef<SVGRectElement, Props>(function Minimap({ layout, jump, pan }, viewport) {
  const { copy, prefs } = useViewer();
  const branchColors = useMemo(() => treePalette(prefs.colorblind, prefs.contrast), [prefs.colorblind, prefs.contrast]);
  const { k, x, y } = useMemo(() => minimapTransform(layout), [layout]);
  const drawings = useMemo(() => {
    const paths = branchColors.map(() => '');
    for (const node of layout.nodes.values()) {
      paths[node.group % paths.length] += 'M' + node.x + ' ' + node.y + 'h' + CARD_W + 'v' + CARD_H + 'h-' + CARD_W + 'Z';
    }
    return paths;
  }, [layout, branchColors]);

  function move(event: PointerEvent<HTMLButtonElement>) {
    const svg = event.currentTarget.querySelector('svg')!;
    const box = svg.getBoundingClientRect();
    const worldX = ((event.clientX - box.left) * MAP_WIDTH / box.width - x) / k;
    const worldY = ((event.clientY - box.top) * MAP_HEIGHT / box.height - y) / k;
    jump(Math.max(0, Math.min(layout.bounds.w, worldX)), Math.max(0, Math.min(layout.bounds.h, worldY)));
  }
  return <button className="minimap" aria-label={copy.minimap} title={copy.minimapHelp} data-tour="minimap"
    onPointerDown={event => {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      move(event);
    }}
    onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) move(event); }}
    onClick={event => { if (!event.detail) jump(layout.bounds.w / 2, layout.bounds.h / 2); }}
    onKeyDown={event => {
      const steps: Record<string, [number, number]> = { ArrowLeft: [70, 0], ArrowRight: [-70, 0], ArrowUp: [0, 70], ArrowDown: [0, -70] };
      const step = steps[event.key];
      if (step) { event.preventDefault(); pan(...step); }
    }}>
    <svg aria-hidden="true" viewBox={'0 0 ' + MAP_WIDTH + ' ' + MAP_HEIGHT}>
      <g transform={'translate(' + x + ' ' + y + ') scale(' + k + ')'}>
        {layout.groups.map((group, index) => <rect key={index} x={group.x} y={group.y} width={group.w} height={group.h}
          fill={branchColors[index % branchColors.length].paper} stroke="#b2a2c6" strokeWidth=".6" vectorEffect="non-scaling-stroke" />)}
        {drawings.map((path, index) => <path key={index} d={path} fill={branchColors[index].line} />)}
      </g>
      <rect ref={viewport} className="map-viewport" />
    </svg>
    <span className="mono">{copy.minimap}</span>
  </button>;
});
