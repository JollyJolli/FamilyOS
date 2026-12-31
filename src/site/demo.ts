import raw from '../demo/harborwick.ged?raw';
import { importGedcom } from '../genealogy/import';
import type { Person } from '../genealogy/model';

let graph: ReturnType<typeof importGedcom> | undefined;
export function demoTree() {
  return graph ??= importGedcom(raw);
}

export function demoPreview(): Person[] {
  const { people } = demoTree();
  return Array.from({ length: 7 }, (_, i) => people.get('@I' + (i + 1) + '@')!);
}
