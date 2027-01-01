import { displayName, lifeYears, type Genealogy } from './model.ts';

export const CARD_W = 206;
export const CARD_H = 88;
const COLUMN = 246;
const PARTNER_COLUMN = 232;
export const GENERATION_STEP = 154;
const PADDING = 52;
export const GROUP_HEADER = 66;
const GAP = 36;

type Point = { x: number; y: number };
export type Rect = Point & { w: number; h: number };
export type TreeNode = Point & { id: string; name: string; years: string; group: number };
export type TreeEdge = { ids: string[]; kind: 'partner' | 'child'; qualified: boolean; points: Point[]; bounds: Rect };
export type TreeGroup = Rect & { count: number; surname: string; generations: number; generationRows: number[] };
export interface TreeLayout {
  nodes: Map<string, TreeNode>;
  edges: TreeEdge[];
  groups: TreeGroup[];
  bounds: Rect;
  cyclic: boolean;
}

function arrangePartners(members: string[], adjacent: Map<string, Set<string>>) {
  if (members.length < 3) return members;
  const center = members.reduce((best, id) => adjacent.get(id)!.size > adjacent.get(best)!.size ? id : best);
  const used = new Set([center]);
  const left: string[] = [], right: string[] = [];
  const pending = [...(adjacent.get(center) ?? [])];
  for (let cursor = 0; cursor < pending.length; cursor++) {
    const id = pending[cursor];
    if (used.has(id)) continue;
    used.add(id);
    (left.length <= right.length ? left : right).push(id);
    for (const partner of adjacent.get(id) ?? []) if (!used.has(partner)) pending.push(partner);
  }
  return [...left.reverse(), center, ...right];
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
  const adjacent = new Map<string, Set<string>>();
  let cyclic = false;

  for (const family of data.families) {
    const members = [...family.partners, ...family.children.map(child => child.person)];
    for (const member of members.slice(1)) components.join(members[0], member);
    for (const partner of family.partners.slice(1)) partners.join(family.partners[0], partner);
    for (const [index, partner] of family.partners.entries()) {
      const links = adjacent.get(partner) ?? new Set<string>();
      // The ordered chain is only used for placing cards within the recorded family.
      for (const neighbor of family.partners.slice(Math.max(0, index - 1), index + 2)) {
        if (neighbor !== partner) links.add(neighbor);
      }
      adjacent.set(partner, links);
    }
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
  for (const [id, members] of blocks) blocks.set(id, arrangePartners(members, adjacent));

  const blockWidth = (id: string) => CARD_W + (blocks.get(id)!.length - 1) * PARTNER_COLUMN;

  const positions = new Map<string, Point>();
  const boxes = [...groups.values()].map(members => {
    const roots = [...new Set(members.map(id => partners.root(id)))];
    const incoming = new Map(roots.map(id => [id, predecessors.get(id)?.size ?? 0]));
    const queue = roots.filter(id => !incoming.get(id));
    const ranks = new Map<string, number>();
    const visited = new Set<string>();
    const orderedBlocks: string[] = [];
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
        orderedBlocks.push(id);
        for (const next of children.get(id) ?? []) {
          if (visited.has(next)) continue;
          ranks.set(next, Math.max(ranks.get(next) ?? 0, rank + 1));
          const count = incoming.get(next)! - 1;
          incoming.set(next, count);
          if (!count) queue.push(next);
        }
      }
    }
    // Longest paths keep each recorded child below every known parent.
    // Founders with no recorded predecessors can sit immediately above their earliest child.
    for (const id of orderedBlocks) {
      const targets = children.get(id);
      if (predecessors.has(id) || !targets?.size) continue;
      let firstChild = Infinity;
      for (const child of targets) firstChild = Math.min(firstChild, ranks.get(child) ?? 0);
      ranks.set(id, Math.max(0, firstChild - 1));
    }
    const rows = new Map<number, string[]>();
    for (const id of orderedBlocks) {
      const rank = ranks.get(id) ?? 0;
      const row = rows.get(rank) ?? [];
      row.push(id);
      rows.set(rank, row);
    }
    const gap = COLUMN - CARD_W;
    const rowWidths = new Map([...rows].map(([rank, row]) => [
      rank, row.reduce((sum, id) => sum + blockWidth(id) + gap, -gap),
    ]));
    const width = [...rowWidths.values()].reduce((max, size) => Math.max(max, size), 0);
    const centers = new Map<string, number>();
    const order = [...rows].sort(([a], [b]) => a - b);
    const reverse = [...order].reverse();
    function score(id: string, neighbors: Map<string, Set<string>>) {
      const known = [...(neighbors.get(id) ?? [])].map(prior => centers.get(prior)).filter(value => value !== undefined);
      return known.length ? known.reduce((sum, value) => sum + value, 0) / known.length
        : centers.get(id) ?? PADDING + width / 2;
    }
    function place(byRank: typeof order, neighbors: Map<string, Set<string>>) {
      for (const [rank, row] of byRank) {
        const scores = new Map(row.map(id => [id, score(id, neighbors)]));
        row.sort((a, b) => scores.get(a)! - scores.get(b)!);
        let x = PADDING + (width - rowWidths.get(rank)!) / 2;
        for (const id of row) {
          centers.set(id, x + blockWidth(id) / 2);
          x += blockWidth(id) + gap;
        }
      }
    }
    place(order, predecessors);
    place(reverse, children);
    place(order, predecessors);

    // Use the extra space in narrower rows to align relatives while retaining
    // the crossing-reducing order and reserving room for remaining blocks.
    function align(byRank: typeof order, neighbors: Map<string, Set<string>>) {
      for (const [rank, row] of byRank) {
        let left = PADDING;
        let right = PADDING + width - rowWidths.get(rank)!;
        for (const id of row) {
          const size = blockWidth(id);
          const x = Math.max(left, Math.min(right, score(id, neighbors) - size / 2));
          centers.set(id, x + size / 2);
          left = x + size + gap;
          right += size + gap;
        }
      }
    }
    align(order, predecessors);
    align(reverse, children);
    for (const [rank, row] of order) {
      for (const id of row) {
        const x = centers.get(id)! - blockWidth(id) / 2;
        blocks.get(id)!.forEach((person, i) => positions.set(person, {
          x: x + i * PARTNER_COLUMN, y: GROUP_HEADER + rank * GENERATION_STEP,
        }));
      }
    }
    const surnames = new Map<string, number>();
    for (const id of members) {
      const surname = data.people.get(id)?.names[0]?.surname?.trim();
      if (surname) surnames.set(surname, (surnames.get(surname) ?? 0) + 1);
    }
    let name = '', most = 0;
    for (const [surname, count] of surnames) if (count > most) { name = surname; most = count; }
    const generations = order.at(-1)![0] + 1;
    return { members, surname: name, generations, generationRows: Array.from({ length: generations }, (_, rank) => rank),
      w: width + PADDING * 2, h: (generations - 1) * GENERATION_STEP + CARD_H + GROUP_HEADER + PADDING / 2 };
  }).sort((a, b) => b.h - a.h || b.w - a.w);

  const area = boxes.reduce((sum, box) => sum + (box.w + GAP) * (box.h + GAP), 0);
  const leadingPair = boxes.length > 2 ? boxes[0].w + boxes[1].w + GAP : 0;
  const shelf = boxes.reduce((max, box) => Math.max(max, box.w), Math.max(leadingPair, Math.sqrt(area * 2.8)));
  const bounds = { x: 0, y: 0, w: 0, h: 0 };
  let x = 0, y = 0, shelfHeight = 0;
  const groupOf = new Map<string, number>();
  const packed = boxes.map((box, group) => {
    if (x && x + box.w > shelf) { x = 0; y += shelfHeight + GAP; shelfHeight = 0; }
    const rect = { x, y, w: box.w, h: box.h, count: box.members.length, surname: box.surname,
      generations: box.generations, generationRows: box.generationRows };
    for (const id of box.members) {
      const point = positions.get(id)!;
      groupOf.set(id, group);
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
  const lanes = new Map<number, number>();
  for (const family of data.families) {
    const adults = [...family.partners].sort((a, b) => positions.get(a)!.x - positions.get(b)!.x);
    const adultPoints = adults.map(id => positions.get(id)!);
    const junctionX = adultPoints.reduce((sum, point) => sum + point.x + CARD_W / 2, 0) / adultPoints.length;
    const adultY = adultPoints[0]?.y ?? 0;
    const lane = lanes.get(adultY) ?? 0;
    lanes.set(adultY, lane + 1);
    const junctionY = adultY + CARD_H + 12 + (lane % 4) * 7;
    for (let i = 1; i < adultPoints.length; i++) {
      const a = adultPoints[i - 1], b = adultPoints[i];
      const start = a.x + CARD_W, end = b.x;
      const middle = a.y + CARD_H / 2;
      const points = end - start <= PARTNER_COLUMN - CARD_W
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
      edge(adults, 'child', [{ x: junctionX, y: adultY + CARD_H }, { x: junctionX, y: junctionY }]);
    }
    for (const child of family.children) {
      if (!adults.length) continue;
      const to = positions.get(child.person)!;
      const target = to.x + CARD_W / 2;
      const downward = to.y > junctionY;
      const branch = junctionY + 10;
      const group = packed[groupOf.get(child.person)!];
      const left = group.x + 34, right = group.x + group.w - 17;
      const rail = junctionX + target < left + right ? left - (lane % 3) * 4 : right + (lane % 3) * 4;
      // Links spanning rows travel down a spare side channel, clear of unrelated cards.
      const points = downward && to.y - adultY === GENERATION_STEP
        ? [{ x: junctionX, y: junctionY }, { x: junctionX, y: branch }, { x: target, y: branch }, { x: target, y: to.y }]
        : [{ x: junctionX, y: junctionY }, { x: junctionX, y: branch }, { x: rail, y: branch },
          { x: rail, y: to.y - 9 }, { x: target, y: to.y - 9 }, { x: target, y: to.y }];
      edge([...adults, child.person], 'child', points,
        Boolean(!downward || child.status || (child.pedigree && child.pedigree.toUpperCase() !== 'BIRTH')));
    }
  }

  const nodes = new Map(Array.from(data.people, ([id, person]) => [id, {
    ...positions.get(id)!, id, name: displayName(person, ''), years: lifeYears(person),
    group: groupOf.get(id)!,
  }]));
  return { nodes, edges, groups: packed, bounds, cyclic };
}
