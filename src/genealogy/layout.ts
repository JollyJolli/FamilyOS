import { avatarIndex, displayName, initials, lifeYears, type Genealogy } from './model.ts';

export const CARD_W = 196;
export const CARD_H = 78;
const COLUMN = 246;
const ROW = 158;
const PADDING = 38;
const GAP = 36;

type Point = { x: number; y: number };
export type Rect = Point & { w: number; h: number };
export type TreeNode = Point & { id: string; name: string; years: string; initials: string; color: number };
export type TreeEdge = { ids: string[]; kind: 'partner' | 'child'; qualified: boolean; points: Point[]; bounds: Rect };
export interface TreeLayout {
  nodes: Map<string, TreeNode>;
  edges: TreeEdge[];
  groups: (Rect & { count: number })[];
  bounds: Rect;
  cyclic: boolean;
}

function grouping(keys: Iterable<string>) {
  const parents = new Map(Array.from(keys, key => [key, key]));
  const sizes = new Map(Array.from(parents.keys(), key => [key, 1]));
  function root(key: string) {
    let current = key;
    while (parents.get(current) !== current) {
      const next = parents.get(current)!;
      parents.set(current, parents.get(next)!);
      current = next;
    }
    return current;
  }
  function join(a: string, b: string) {
    let left = root(a), right = root(b);
    if (left === right) return;
    if (sizes.get(left)! < sizes.get(right)!) [left, right] = [right, left];
    parents.set(right, left);
    sizes.set(left, sizes.get(left)! + sizes.get(right)!);
  }
  return { root, join };
}

export function layoutTree(data: Genealogy): TreeLayout {
  const components = grouping(data.people.keys());
  const partners = grouping(data.people.keys());
  const children = new Map<string, Set<string>>();
  const predecessors = new Map<string, Set<string>>();
  const groups = new Map<string, string[]>();
  let cyclic = false;

  for (const family of data.families) {
    const members = [...family.partners, ...family.children.map(child => child.person)];
    for (const member of members.slice(1)) components.join(members[0], member);
    for (const partner of family.partners.slice(1)) partners.join(family.partners[0], partner);
  }
  for (const family of data.families) {
    if (!family.partners.length) continue;
    const parent = partners.root(family.partners[0]);
    const targets = children.get(parent) ?? new Set<string>();
    for (const child of family.children) {
      const next = partners.root(child.person);
      if (next === parent) { cyclic = true; continue; }
      targets.add(next);
      const prior = predecessors.get(next) ?? new Set<string>();
      prior.add(parent);
      predecessors.set(next, prior);
    }
    children.set(parent, targets);
  }

  const blocks = new Map<string, string[]>();
  for (const id of data.people.keys()) {
    const component = components.root(id);
    const members = groups.get(component) ?? [];
    members.push(id);
    groups.set(component, members);
    const block = partners.root(id);
    const linked = blocks.get(block) ?? [];
    linked.push(id);
    blocks.set(block, linked);
  }

  const positions = new Map<string, Point>();
  const boxes = [...groups.values()].map(members => {
    const roots = [...new Set(members.map(id => partners.root(id)))];
    const incoming = new Map(roots.map(id => [id, predecessors.get(id)?.size ?? 0]));
    const queue = roots.filter(id => !incoming.get(id));
    const ranks = new Map<string, number>();
    const visited = new Set<string>();
    const rows = new Map<number, string[]>();
    let cursor = 0;
    for (const seed of [undefined, ...roots]) {
      if (seed !== undefined) {
        if (visited.has(seed)) continue;
        cyclic = true;
        queue.push(seed);
      }
      while (cursor < queue.length) {
        const id = queue[cursor++];
        if (visited.has(id)) continue;
        visited.add(id);
        const rank = ranks.get(id) ?? 0;
        const row = rows.get(rank) ?? [];
        row.push(id);
        rows.set(rank, row);
        for (const next of children.get(id) ?? []) {
          if (visited.has(next)) continue;
          ranks.set(next, Math.max(ranks.get(next) ?? 0, rank + 1));
          const count = incoming.get(next)! - 1;
          incoming.set(next, count);
          if (!count) queue.push(next);
        }
      }
    }
    const rowWidths = new Map<number, number>();
    let width = 0, height = 0;
    for (const [rank, row] of rows) {
      const size = row.reduce((sum, id) => sum + blocks.get(id)!.length * COLUMN, 0) - (COLUMN - CARD_W);
      rowWidths.set(rank, size);
      width = Math.max(width, size);
      height = Math.max(height, rank * ROW + CARD_H);
    }
    const centers = new Map<string, number>();
    for (const [rank, row] of [...rows].sort(([a], [b]) => a - b)) {
      const scores = new Map(row.map(id => {
        const known = [...(predecessors.get(id) ?? [])].map(prior => centers.get(prior)).filter(value => value !== undefined);
        return [id, known.length ? known.reduce((sum, value) => sum + value, 0) / known.length : width / 2];
      }));
      row.sort((a, b) => scores.get(a)! - scores.get(b)!);
      let x = PADDING + (width - rowWidths.get(rank)!) / 2;
      for (const id of row) {
        const block = blocks.get(id)!;
        centers.set(id, x + (block.length - 1) * COLUMN / 2 + CARD_W / 2);
        for (const person of block) {
          positions.set(person, { x, y: PADDING + rank * ROW });
          x += COLUMN;
        }
      }
    }
    return { members, w: width + PADDING * 2, h: height + PADDING * 2 };
  }).sort((a, b) => b.h - a.h || b.w - a.w);

  const area = boxes.reduce((sum, box) => sum + (box.w + GAP) * (box.h + GAP), 0);
  const leadingPair = boxes.length > 2 ? boxes[0].w + boxes[1].w + GAP : 0;
  const shelf = boxes.reduce((max, box) => Math.max(max, box.w), Math.max(leadingPair, Math.sqrt(area * 2.8)));
  const bounds = { x: 0, y: 0, w: 0, h: 0 };
  let x = 0, y = 0, shelfHeight = 0;
  const packed = boxes.map(box => {
    if (x && x + box.w > shelf) { x = 0; y += shelfHeight + GAP; shelfHeight = 0; }
    const rect = { x, y, w: box.w, h: box.h, count: box.members.length };
    for (const id of box.members) {
      const point = positions.get(id)!;
      point.x += x;
      point.y += y;
    }
    x += box.w + GAP;
    shelfHeight = Math.max(shelfHeight, box.h);
    bounds.w = Math.max(bounds.w, rect.x + rect.w);
    bounds.h = Math.max(bounds.h, rect.y + rect.h);
    return rect;
  });

  const edges: TreeEdge[] = [];
  function edge(ids: string[], kind: TreeEdge['kind'], points: Point[], qualified = false) {
    const xs = points.map(point => point.x), ys = points.map(point => point.y);
    const x = Math.min(...xs), y = Math.min(...ys);
    edges.push({ ids, kind, qualified, points, bounds: { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y } });
  }
  for (const family of data.families) {
    const adults = [...family.partners].sort((a, b) => positions.get(a)!.x - positions.get(b)!.x);
    const adultPoints = adults.map(id => positions.get(id)!);
    const junctionX = adultPoints.reduce((sum, point) => sum + point.x + CARD_W / 2, 0) / adultPoints.length;
    const junctionY = (adultPoints[0]?.y ?? 0) + CARD_H + 17;
    for (let i = 1; i < adultPoints.length; i++) {
      const a = adultPoints[i - 1], b = adultPoints[i];
      const start = a.x + CARD_W, end = b.x;
      const middle = a.y + CARD_H / 2;
      const points = end - start <= COLUMN - CARD_W
        ? [{ x: start, y: middle }, { x: end, y: middle }]
        : [{ x: a.x + CARD_W / 2, y: a.y + CARD_H }, { x: a.x + CARD_W / 2, y: junctionY },
          { x: b.x + CARD_W / 2, y: junctionY }, { x: b.x + CARD_W / 2, y: b.y + CARD_H }];
      edge([adults[i - 1], adults[i]], 'partner', points);
      if (family.children.length && points.length === 2) {
        const center = (start + end) / 2;
        edge(adults, 'partner', [{ x: center, y: middle }, { x: center, y: junctionY },
          { x: junctionX, y: junctionY }]);
      }
    }
    if (adults.length === 1 && family.children.length) {
      edge(adults, 'child', [{ x: junctionX, y: junctionY - 17 }, { x: junctionX, y: junctionY }]);
    }
    for (const child of family.children) {
      if (!adults.length) continue;
      const to = positions.get(child.person)!;
      const target = to.x + CARD_W / 2;
      const downward = to.y > junctionY;
      // Route backwards edges around the cards when a file contains a cycle.
      const branch = downward ? junctionY + 17 : Math.min(to.x, junctionX) - 18;
      const points = downward
        ? [{ x: junctionX, y: junctionY }, { x: junctionX, y: branch }, { x: target, y: branch }, { x: target, y: to.y }]
        : [{ x: junctionX, y: junctionY }, { x: branch, y: junctionY }, { x: branch, y: to.y - 12 },
          { x: target, y: to.y - 12 }, { x: target, y: to.y }];
      edge([...adults, child.person], 'child', points,
        Boolean(!downward || child.status || (child.pedigree && child.pedigree.toUpperCase() !== 'BIRTH')));
    }
  }

  const nodes = new Map(Array.from(data.people, ([id, person]) => [id, {
    ...positions.get(id)!, id, name: displayName(person), years: lifeYears(person),
    initials: initials(person), color: avatarIndex(id),
  }]));
  return { nodes, edges, groups: packed, bounds, cyclic };
}
