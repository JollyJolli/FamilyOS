export const loadImporter = () => import('../genealogy/import');
export const loadFictionalDemo = () => import('./demo');

export async function demoPreview() {
  const { demoTree } = await loadFictionalDemo();
  const { people } = await demoTree();
  return Array.from({ length: 7 }, (_, i) => people.get('@I' + (i + 1) + '@')!);
}
