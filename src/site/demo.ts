import raw from '../demo/harborwick.ged?raw';
import type { Genealogy } from '../genealogy/model';

let graph: Genealogy | undefined;
export async function demoTree() {
  const { importGedcom } = await import('../genealogy/import');
  return graph ??= importGedcom(raw);
}
