import { cream, ink, purple } from './palette';

const bodies = [
  'M16 57C10 43 16 31 28 25C31 10 45 10 53 20C65 12 75 20 76 31C91 37 87 61 77 71C64 87 29 87 16 57Z',
  'M16 33Q10 19 20 16Q28 13 38 24Q54 18 65 25Q78 14 84 21Q91 27 80 39Q93 68 73 78Q49 89 25 78Q7 69 16 33Z',
  'M14 53Q11 35 24 33Q26 13 43 23Q49 9 63 20Q75 18 77 33Q94 36 85 59Q83 81 55 83Q24 86 14 63Z',
  'M17 41Q27 19 50 20Q79 23 84 48Q94 72 72 81Q49 89 26 78Q10 69 17 41Z',
];
const colors = ['#bc9dfb', '#86dfe7', '#ffaaca', '#ffda68', '#9ee2ad', '#ffac7a'];
const eyes = [
  '<ellipse cx="36" cy="50" rx="12" ry="15"/><ellipse cx="61" cy="47" rx="13" ry="15"/><path fill="#181521" d="M40 46v6m25-8v6"/>',
  '<circle cx="35" cy="49" r="13"/><circle cx="60" cy="49" r="13"/><path fill="#181521" d="M33 47v6m25-6v6"/>',
  '<ellipse cx="35" cy="46" rx="11" ry="13"/><ellipse cx="59" cy="49" rx="12" ry="15"/><path fill="#181521" d="M38 47v5m24-4v5"/>',
];
const mouths = [
  '<path d="M36 65q12 9 25-1" fill="none"/><path d="M61 64l3 2" fill="none"/>',
  '<path d="M36 65q11 3 25-1q-5 18-16 12q-6-3-9-11Z"/><path d="M48 68l1 5" fill="none"/>',
  '<path d="M43 70q6-10 13-1q3 6-4 7q-10 2-9-6Z" fill="#e778a0"/>',
];
const accessories = [
  '',
  '<path d="M56 21q9-14 20-7l-3 10l9 6q-10 6-23-1" fill="#ceff46"/><path d="M65 22l7 3" fill="none"/>',
  '<path d="M22 35q4-22 23-21q17 0 26 13q-20-5-46 10Z" fill="#7941ed"/><path d="M59 27q12-2 20 1q-2 7-15 7" fill="#7941ed"/>',
  '<path d="M65 19l5-9l5 9l8 4l-8 3l-4 9l-4-9l-9-3Z" fill="#ffda68"/>',
  '<path d="M25 59q9 5 19 1m9-2q8 4 18 0" fill="none" stroke="#7941ed"/>',
];

export function avatarVariant(id: string) {
  let hash = 2166136261;
  for (const character of id) hash = Math.imul(hash ^ character.codePointAt(0)!, 16777619);
  return (hash >>> 0) % 360;
}

const sources = new Map<number, string>();
export function avatarSource(variant: number) {
  const cached = sources.get(variant);
  if (cached) return cached;
  const shape = bodies[variant % bodies.length];
  const color = colors[Math.floor(variant / 4) % colors.length];
  const expression = eyes[Math.floor(variant / 5) % eyes.length];
  const mouth = mouths[Math.floor(variant / 13) % mouths.length];
  const accessory = accessories[Math.floor(variant / 7) % accessories.length];
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">'
    + '<g stroke="' + ink + '" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="' + cream + '">'
    + '<path fill="' + ink + '" transform="translate(2 3)" d="' + shape + '"/>'
    + '<path fill="' + color + '" d="' + shape + '"/>'
    + expression + mouth + accessory + '</g><path d="M24 63l4 2m41-4l-3 3" stroke="' + purple + '" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const url = 'data:image/svg+xml,' + encodeURIComponent(svg);
  sources.set(variant, url);
  return url;
}
