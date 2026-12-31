import { CARD_H, CARD_W, type Rect, type TreeLayout } from '../genealogy/layout';
import { avatarColors } from '../ui/palette';

export type CameraTransform = { x: number; y: number; k: number };

export function hitPerson(layout: TreeLayout, camera: CameraTransform, x: number, y: number) {
  const px = (x - camera.x) / camera.k, py = (y - camera.y) / camera.k;
  for (const node of layout.nodes.values()) {
    if (px >= node.x && px <= node.x + CARD_W && py >= node.y && py <= node.y + CARD_H) return node.id;
  }
}

function inside(rect: Rect, view: Rect) {
  return rect.x < view.x + view.w && rect.y < view.y + view.h
    && rect.x + rect.w > view.x && rect.y + rect.h > view.y;
}

function trimLabel(context: CanvasRenderingContext2D, label: string, width: number) {
  if (context.measureText(label).width <= width) return label;
  const characters = Array.from(label);
  let low = 0, high = characters.length;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (context.measureText(characters.slice(0, middle).join('') + '…').width <= width) low = middle;
    else high = middle - 1;
  }
  return characters.slice(0, low).join('') + '…';
}

function cardLabel(context: CanvasRenderingContext2D, name: string, width: number) {
  if (context.measureText(name).width <= width) return [name];
  const words = name.split(/\s+/);
  let first = words.shift() ?? '';
  while (words.length > 1 && context.measureText(first + ' ' + words[0]).width <= width) {
    first += ' ' + words.shift();
  }
  if (!words.length) return [trimLabel(context, first, width)];
  return [trimLabel(context, first, width), trimLabel(context, words.join(' '), width)];
}

export function paintTree(context: CanvasRenderingContext2D, layout: TreeLayout, t: CameraTransform,
  width: number, height: number, dpr: number, selected?: string, hovered?: string) {
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  context.clearRect(0, 0, width, height);
  context.translate(t.x, t.y);
  context.scale(t.k, t.k);
  const view = { x: -t.x / t.k, y: -t.y / t.k, w: width / t.k, h: height / t.k };
  const detail = t.k >= 0.62;
  const label = t.k >= 0.36;
  const line = Math.max(1, 1 / t.k);

  context.lineWidth = line;
  for (const group of layout.groups) {
    if (!inside(group, view)) continue;
    context.beginPath();
    context.roundRect(group.x, group.y, group.w, group.h, 14);
    context.fillStyle = '#141416';
    context.fill();
    context.strokeStyle = '#2d2d31';
    context.stroke();
  }

  for (const edge of layout.edges) {
    if (!inside(edge.bounds, view)) continue;
    const active = selected !== undefined && edge.ids.includes(selected);
    context.beginPath();
    context.strokeStyle = active ? '#c1ff00' : edge.kind === 'partner' ? '#8f78b3' : '#636369';
    context.lineWidth = active ? line * 1.4 : line;
    context.setLineDash(edge.qualified ? [6 / t.k, 4 / t.k] : []);
    context.lineJoin = 'round';
    context.moveTo(edge.points[0].x, edge.points[0].y);
    for (const point of edge.points.slice(1)) context.lineTo(point.x, point.y);
    context.stroke();
  }
  context.setLineDash([]);
  context.textBaseline = 'middle';

  for (const node of layout.nodes.values()) {
    const { x, y } = node;
    if (!inside({ x, y, w: CARD_W, h: CARD_H }, view)) continue;
    const active = node.id === selected;
    const hot = node.id === hovered;
    const [background, foreground] = avatarColors[node.color];
    if (!label) {
      const minSize = Math.min(20, 1.5 / t.k);
      context.fillStyle = active ? '#c1ff00' : hot ? '#fafafa' : foreground;
      context.fillRect(x, y, Math.max(CARD_W, minSize), Math.max(CARD_H, minSize));
      continue;
    }

    context.beginPath();
    context.roundRect(x, y, CARD_W, CARD_H, 9);
    context.fillStyle = active ? '#242c15' : '#222226';
    context.fill();
    context.strokeStyle = active ? '#c1ff00' : hot ? '#aaaab0' : '#414148';
    context.lineWidth = active ? line * 1.6 : line;
    context.stroke();

    const offset = detail ? 62 : 13;
    if (detail) {
      context.fillStyle = background;
      context.beginPath();
      context.roundRect(x + 12, y + 19, 40, 40, 9);
      context.fill();
      context.fillStyle = foreground;
      context.font = 'bold 15px "JetBrains Mono Variable", monospace';
      context.textAlign = 'center';
      context.fillText(node.initials, x + 32, y + 40, 32);
      context.textAlign = 'left';
    }
    context.fillStyle = '#fafafa';
    context.font = detail ? '700 15px "Space Grotesk Variable", sans-serif' : '700 20px "Space Grotesk Variable", sans-serif';
    const nameWidth = CARD_W - offset - 11;
    const lines = detail ? cardLabel(context, node.name, nameWidth) : [trimLabel(context, node.name, nameWidth)];
    const nameY = node.years && detail ? (lines.length === 1 ? 30 : 21) : (lines.length === 1 ? 40 : 31);
    lines.forEach((line, index) => context.fillText(line, x + offset, y + nameY + index * 16));
    if (detail && node.years) {
      context.fillStyle = '#b1b1b9';
      context.font = '11px "JetBrains Mono Variable", monospace';
      context.fillText(node.years, x + offset, y + (lines.length === 1 ? 51 : 59), nameWidth);
    }
  }
}
