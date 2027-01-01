export const ink = '#181521';
export const cream = '#fffdf5';
export const lime = '#ceff46';
export const purple = '#7941ed';

export const branchColors = [
  { paper: '#f4edff', color: '#cbb5f6', line: '#674ca2' },
  { paper: '#e7fafb', color: '#96e5eb', line: '#316f77' },
  { paper: '#fff0f6', color: '#ffb9d9', line: '#974867' },
  { paper: '#fff7dc', color: '#ffdd75', line: '#876828' },
  { paper: '#eafaed', color: '#a3e4af', line: '#43784f' },
] as const;

export type BranchPalette = readonly { paper: string; color: string; line: string }[];
const colorblindColors: BranchPalette = [
  { paper: '#e8f5ff', color: '#8ecfff', line: '#005782' },
  { paper: '#fff3d9', color: '#ffcd67', line: '#785000' },
  { paper: '#f4ecf9', color: '#deb4f2', line: '#694379' },
  { paper: '#f4f7e3', color: '#dce383', line: '#4e5900' },
  { paper: '#f4f3f1', color: '#bfbdb5', line: '#49443c' },
];
export function treePalette(colorblind: boolean, contrast: boolean): BranchPalette {
  const palette = colorblind ? colorblindColors : branchColors;
  return contrast ? palette.map(color => ({ ...color, paper: '#ffffff', line: '#181521' })) : palette;
}
