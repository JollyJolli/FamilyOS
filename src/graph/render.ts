import { CARD_H, CARD_W, GENERATION_STEP, GROUP_HEADER, type Rect, type TreeLayout } from '../genealogy/layout';
import { cream, ink, lime, purple, type BranchPalette } from '../ui/palette';
import { format, type messages } from '../i18n/messages';
import { localizedYears } from '../i18n/records';
import type { Locale } from '../i18n/locale';

export type CameraTransform = { x: number; y: number; k: number };

export function hitPerson(layout: TreeLayout, camera: CameraTransform, x: number, y: number) {
  const px = (x - camera.x) / camera.k, py = (y - camera.y) / camera.k;
  for (const node of layout.nodes.values()) {
    if (px >= node.x && px <= node.x + CARD_W && py >= node.y && py <= node.y + CARD_H) return node.id;
  }
}

function inside(rect: Rect, view: Rect) {
  return rect.x <= view.x + view.w && rect.y <= view.y + view.h
    && rect.x + rect.w >= view.x && rect.y + rect.h >= view.y;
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
  while (words.length > 1 && context.measureText(first + ' ' + words[0]).width <= width) first += ' ' + words.shift();
  return words.length ? [trimLabel(context, first, width), trimLabel(context, words.join(' '), width)]
    : [trimLabel(context, first, width)];
}

function rounded(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, color: string) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = color;
  c.fill();
}

export type Highlight = { person: string; relatives: ReadonlySet<string> };

type Stroke = { path: Path2D; color: string; width: number; dashed: boolean };

function drawEdges(c: CanvasRenderingContext2D, layout: TreeLayout, view: Rect, scale: number, line: number,
  branchColors: BranchPalette, contrast: boolean, person?: string) {
  const batches = new Map<string, Stroke>();
  const markers = new Map<string, Path2D>();
  for (const edge of layout.edges) {
    if (!inside(edge.bounds, view)) continue;
    const active = person !== undefined && edge.ids.includes(person);
    const partner = edge.kind === 'partner';
    const group = (layout.nodes.get(edge.ids[0])?.group ?? 0) % branchColors.length;
    const key = (active ? 'active' : partner ? 'partner' + group : 'child') + (edge.qualified ? '-dashed' : '');
    let batch = batches.get(key);
    if (!batch) {
      batch = { path: new Path2D(), color: active ? purple : partner ? branchColors[group].line : contrast ? ink : '#554c66',
        width: active ? line * 2.1 : partner ? line * 1.6 : line, dashed: edge.qualified };
      batches.set(key, batch);
    }
    const [a, b] = edge.points;
    batch.path.moveTo(a.x, a.y);
    for (let i = 1; i < edge.points.length; i++) batch.path.lineTo(edge.points[i].x, edge.points[i].y);
    if (partner && scale >= .34 && (edge.points.length === 2 || edge.points.length === 4)) {
      const dots = markers.get(batch.color) ?? new Path2D();
      const start = edge.points.length === 2 ? a : b;
      const end = edge.points.length === 2 ? b : edge.points[2];
      const x = (start.x + end.x) / 2;
      dots.moveTo(x - 4, start.y);
      dots.lineTo(x, start.y - 4);
      dots.lineTo(x + 4, start.y);
      dots.lineTo(x, start.y + 4);
      dots.closePath();
      markers.set(batch.color, dots);
    }
  }
  c.lineJoin = 'round';
  for (const batch of batches.values()) {
    c.strokeStyle = batch.color;
    c.lineWidth = batch.width;
    c.setLineDash(batch.dashed ? [5 / scale, 4 / scale] : []);
    c.stroke(batch.path);
  }
  c.setLineDash([]);
  for (const [color, path] of markers) {
    c.fillStyle = cream;
    c.fill(path);
    c.strokeStyle = color;
    c.lineWidth = line;
    c.stroke(path);
  }
}

function drawOverview(c: CanvasRenderingContext2D, layout: TreeLayout, view: Rect, scale: number,
  branchColors: BranchPalette, highlight?: Highlight, hovered?: string) {
  const batches = new Map<string, Path2D>();
  function add(color: string, x: number, y: number, w: number, h: number) {
    let path = batches.get(color);
    if (!path) { path = new Path2D(); batches.set(color, path); }
    path.rect(x, y, w, h);
  }
  const inset = 1.3 / scale;
  for (const node of layout.nodes.values()) {
    if (!inside({ ...node, w: CARD_W, h: CARD_H }, view)) continue;
    const color = branchColors[node.group % branchColors.length];
    add(node.id === highlight?.person ? lime : highlight?.relatives.has(node.id) ? purple : color.line,
      node.x, node.y, CARD_W, CARD_H);
  }
  if (scale >= .09) for (const node of layout.nodes.values()) {
    if (!inside({ ...node, w: CARD_W, h: CARD_H }, view)) continue;
    const color = branchColors[node.group % branchColors.length];
    if (node.id !== highlight?.person && !highlight?.relatives.has(node.id)) {
      add(node.id === hovered ? cream : color.color, node.x + inset, node.y + inset, CARD_W - inset * 2, CARD_H - inset * 2);
    }
  }
  for (const [color, path] of batches) { c.fillStyle = color; c.fill(path); }
}

export type CanvasOptions = { copy: ReturnType<typeof messages>; locale: Locale; branchColors: BranchPalette; contrast: boolean; numbers: Intl.NumberFormat };

export function paintTree(c: CanvasRenderingContext2D, layout: TreeLayout, t: CameraTransform,
  width: number, height: number, dpr: number, highlight: Highlight | undefined, hovered: string | undefined,
  avatar: (id: string) => HTMLImageElement | undefined, { copy, locale, branchColors, contrast, numbers }: CanvasOptions) {
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, width, height);
  c.translate(t.x, t.y);
  c.scale(t.k, t.k);
  const view = { x: -t.x / t.k, y: -t.y / t.k, w: width / t.k, h: height / t.k };
  const detail = t.k >= .59;
  const label = t.k >= .33;
  const line = Math.max(1.3, .85 / t.k);
  c.textBaseline = 'middle';

  for (const [index, group] of layout.groups.entries()) {
    if (!inside(group, view)) continue;
    const color = branchColors[index % branchColors.length];
    rounded(c, group.x, group.y, group.w, group.h, 17, color.paper);
    c.strokeStyle = color.line;
    c.lineWidth = line;
    c.stroke();
    if (t.k < .10 && layout.groups.length > 7) continue;
    const badgeSize = Math.max(16, 10 / t.k);
    c.font = '700 ' + badgeSize + 'px "Space Grotesk Variable", sans-serif';
    const badgeX = Math.max(group.x + 5, view.x + 10 / t.k);
    const badgeY = group.y + 5;
    const available = Math.min(group.x + group.w, view.x + view.w) - badgeX - 10 / t.k;
    if (available > 48 / t.k && badgeY >= view.y) {
      const name = group.count === 1 ? copy.isolated : group.surname ? format(copy.branchName, { name: group.surname }) : copy.familyBranch;
      const title = trimLabel(c, name + ' · ' + numbers.format(group.count), available - 24);
      const badgeWidth = c.measureText(title).width + 24;
      rounded(c, badgeX, badgeY, badgeWidth, badgeSize + 13, 7, color.color);
      c.strokeStyle = ink;
      c.stroke();
      c.fillStyle = ink;
      c.fillText(title, badgeX + 12, badgeY + 6 + badgeSize / 2);
    }
    if (t.k < .47 || group.generations < 2) continue;
    for (let row = 0; row < group.generationRows.length; row++) {
      const top = group.y + GROUP_HEADER + row * GENERATION_STEP;
      if (top + CARD_H < view.y || top > view.y + view.h) continue;
      c.font = '700 11px "JetBrains Mono Variable", monospace';
      c.fillStyle = color.line;
      c.fillText(format(copy.generation, { count: group.generationRows[row] + 1 }), group.x + 10, top + CARD_H / 2, 27);
    }
  }

  drawEdges(c, layout, view, t.k, line, branchColors, contrast, highlight?.person);
  if (!label) {
    drawOverview(c, layout, view, t.k, branchColors, highlight, hovered);
    return;
  }

  for (const node of layout.nodes.values()) {
    const { x, y } = node;
    if (!inside({ x, y, w: CARD_W, h: CARD_H }, view)) continue;
    const active = node.id === highlight?.person;
    const relative = highlight?.relatives.has(node.id);
    const hot = node.id === hovered;
    const color = branchColors[node.group % branchColors.length];
    if (detail) rounded(c, x + 3, y + 4, CARD_W, CARD_H, 12, ink);
    rounded(c, x, y, CARD_W, CARD_H, 12, active ? lime : relative ? color.color : hot ? color.paper : cream);
    c.strokeStyle = active || relative ? purple : ink;
    c.lineWidth = active || relative ? 3.4 : 2.5;
    c.stroke();
    if (!detail && !active && !relative) {
      rounded(c, x + 10, y + 32, 8, 24, 3, color.color);
    }
    const offset = detail ? 70 : 26;
    if (detail) {
      const image = avatar(node.id);
      if (image) {
        if (hot) {
          c.save();
          c.translate(x + 35, y + 44);
          c.rotate(-.08);
          c.drawImage(image, -34, -34, 68, 68);
          c.restore();
        } else c.drawImage(image, x + 6, y + 13, 62, 62);
      } else rounded(c, x + 16, y + 20, 42, 46, 12, color.color);
    }
    c.fillStyle = ink;
    c.font = '700 ' + (detail ? 17 : 22) + 'px "Space Grotesk Variable", sans-serif';
    const nameWidth = CARD_W - offset - 11;
    const lines = cardLabel(c, node.name || copy.unnamed, nameWidth);
    const nameY = node.years && detail ? (lines.length === 1 ? 34 : 24) : (lines.length === 1 ? 44 : 34);
    lines.forEach((line, index) => c.fillText(line, x + offset, y + nameY + index * 18));
    if (detail && node.years) {
      c.fillStyle = '#463b55';
      c.font = '700 11px "JetBrains Mono Variable", monospace';
      c.fillText(localizedYears(node.years, locale), x + offset, y + (lines.length === 1 ? 56 : 64), nameWidth);
    }
  }
}
