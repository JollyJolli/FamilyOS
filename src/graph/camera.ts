import { select } from 'd3-selection';
import 'd3-transition';
import { zoom, zoomIdentity, zoomTransform, type ZoomTransform } from 'd3-zoom';
import { CARD_H, CARD_W, type Rect, type TreeNode } from '../genealogy/layout';

export const personScale = (width: number) => Math.min(1.3, Math.max(.66, (width - 36) / CARD_W));

export function fitTransform(bounds: Rect, width: number, height: number) {
  const margin = Math.min(34, width * .10, height * .10);
  const top = Math.min(width <= 500 ? 70 : 117, height * .24);
  const bottom = Math.min(53, height * .17);
  const available = height - top - bottom;
  const k = Math.min(1.55, (width - margin * 2) / Math.max(1, bounds.w), available / Math.max(1, bounds.h));
  return zoomIdentity.translate((width - bounds.w * k) / 2 - bounds.x * k,
    top + (available - bounds.h * k) / 2 - bounds.y * k).scale(k);
}

export function attachCamera(canvas: HTMLCanvasElement, onChange: (transform: ZoomTransform) => void,
  reduced: () => boolean, bounds: Rect) {
  const surface = select(canvas);
  const behavior = zoom<HTMLCanvasElement, unknown>()
    .scaleExtent([Math.min(.02, 10 / Math.max(1, bounds.w, bounds.h)), 3.5])
    .touchable(() => true)
    .on('zoom', event => onChange(event.transform as ZoomTransform));

  surface.call(behavior).on('dblclick.zoom', null);
  behavior.on('start.interrupt', event => {
    if (event.sourceEvent) surface.interrupt();
  });

  function move(target: ZoomTransform, animate: boolean) {
    surface.interrupt();
    if (animate && !reduced()) surface.transition().duration(440).call(behavior.transform, target);
    else surface.call(behavior.transform, target);
  }

  return {
    transform: () => zoomTransform(canvas),
    fit(width: number, height: number, animate = false, target = bounds) {
      move(fitTransform(target, width, height), animate);
    },
    center(node: TreeNode, width: number, height: number, animate = true) {
      const k = personScale(width);
      move(zoomIdentity.translate(width / 2 - (node.x + CARD_W / 2) * k,
        height / 2 - (node.y + CARD_H / 2) * k).scale(k), animate);
    },
    lookAt(x: number, y: number, width: number, height: number) {
      const { k } = zoomTransform(canvas);
      move(zoomIdentity.translate(width / 2 - x * k, height / 2 - y * k).scale(k), false);
    },
    scale(factor: number) {
      surface.interrupt();
      surface.call(behavior.scaleBy, factor);
    },
    pan(x: number, y: number) {
      surface.interrupt();
      const { k } = zoomTransform(canvas);
      surface.call(behavior.translateBy, x / k, y / k);
    },
    destroy() {
      surface.interrupt().on('.zoom', null);
    },
  };
}
