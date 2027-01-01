import { displayName, type ChildLink, type Family, type Genealogy, type Person } from './model.ts';

export type FamilyIndex = Map<string, Family[]>;
export type Relative = { person: string; link?: ChildLink };

export function indexFamilies(data: Genealogy): FamilyIndex {
  const index: FamilyIndex = new Map();
  for (const family of data.families) {
    for (const id of new Set([...family.partners, ...family.children.map(child => child.person)])) {
      const families = index.get(id) ?? [];
      families.push(family);
      index.set(id, families);
    }
  }
  return index;
}

export function relatives(index: FamilyIndex, id: string) {
  const parents: Relative[] = [], partners: Relative[] = [], children: Relative[] = [], siblings: Relative[] = [];
  for (const family of index.get(id) ?? []) {
    const child = family.children.find(link => link.person === id);
    if (child) {
      parents.push(...family.partners.map(person => ({ person, link: child })));
      siblings.push(...family.children.map(link => ({ person: link.person, link })));
    }
    if (family.partners.includes(id)) {
      partners.push(...family.partners.map(person => ({ person })));
      children.push(...family.children.map(link => ({ person: link.person, link })));
    }
  }
  const clean = (group: Relative[]) => [...new Map(group.filter(item => item.person !== id)
    .map(item => [JSON.stringify([item.person, item.link?.pedigree, item.link?.status]), item])).values()];
  return { parents: clean(parents), partners: clean(partners), children: clean(children), siblings: clean(siblings) };
}

const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function createSearch(data: Genealogy, locale = 'en', unnamed = 'Unnamed person') {
  const entries = Array.from(data.people.values(), person => ({
    person, text: fold(person.names.flatMap(name => [name.full, name.surname ?? '']).join(' ') || displayName(person, unnamed)),
  })).sort((a, b) => displayName(a.person, unnamed).localeCompare(displayName(b.person, unnamed), locale));
  return (input: string): Person[] => {
    const terms = fold(input).trim().split(/\s+/);
    return entries.filter(item => terms.every(term => item.text.includes(term))).map(item => item.person);
  };
}
