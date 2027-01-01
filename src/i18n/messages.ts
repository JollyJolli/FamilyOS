import { languageTags, locales, type Locale } from './locale.ts';
import { core } from './core.ts';
import { workspace } from './workspace.ts';
import { site } from './site.ts';

export type Versions = readonly [string, string, string, string, string, string];
// Columns follow locales: English, Spanish, Brazilian Portuguese, Italian, German, French.
export const catalog = { ...core, ...workspace, ...site };
export type MessageKey = keyof typeof catalog;

export function format(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => String(values[key] ?? match));
}

const dictionaries = Object.fromEntries(locales.map((locale, index) => {
  const words = Object.fromEntries(Object.entries(catalog).map(([key, values]) => [key, values[index]])) as Record<MessageKey, string>;
  return [locale, {
    ...words, brand: 'FamilyOS', github: 'https://github.com/JollyJolli/FamilyOS', demoFile: 'harborwick.ged',
    slogan: [words.slogan1, words.slogan2, words.slogan3],
    canvasLegend: [words.parentChild, words.partnerLink, words.qualifiedLink],
  }];
})) as Record<Locale, Record<MessageKey, string> & {
  brand: string; github: string; demoFile: string; slogan: string[]; canvasLegend: string[];
}>;

export const messages = (locale: Locale) => dictionaries[locale];
export const countLabel = (locale: Locale, count: number, singular: string, plural: string) =>
  count.toLocaleString(languageTags[locale]) + ' ' + (count === 1 ? singular : plural);
