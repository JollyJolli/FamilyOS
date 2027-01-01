export interface Name {
  full: string;
  surname?: string;
}

export interface VitalEvent {
  date?: string;
  place?: string;
  notes: Note[];
  sources: Source[];
}

export interface Note {
  reference?: string;
  text?: string;
}

export interface Source {
  reference?: string;
  title?: string;
  page?: string;
  text?: string;
}

export interface Person {
  id: string;
  recordId?: string;
  names: Name[];
  birth: VitalEvent[];
  death: VitalEvent[];
  notes: Note[];
  sources: Source[];
}

export interface ChildLink {
  person: string;
  pedigree?: string;
  status?: string;
}

export interface Family {
  id: string;
  recordId?: string;
  partners: string[];
  children: ChildLink[];
}

export interface Genealogy {
  people: Map<string, Person>;
  families: Family[];
  version?: string;
  diagnostics: ImportIssue[];
}

export const displayName = (person: Person, unnamed = 'Unnamed person') => person.names[0]?.full || unnamed;

export function lifeYears(person: Person) {
  const year = (event: VitalEvent | undefined) => {
    const date = event?.date;
    if (!date) return '';
    const years = date.match(/\b\d{3,4}\b/g);
    if (!years) return '';
    const qualifier = /^(ABT|CAL|EST|BEF|AFT|BET|FROM|TO|INT)\b/i.exec(date)?.[0].toUpperCase();
    const prefix = qualifier && ({ BEF: '<', AFT: '>', TO: '≤', FROM: '≥' }[qualifier] || 'c. ');
    return years.length > 1 ? years.join('–') : (prefix || '') + years[0];
  };
  const birth = year(person.birth[0]);
  const death = year(person.death[0]);
  return birth && death ? birth + ' – ' + death : birth ? 'b. ' + birth : death ? 'd. ' + death : '';
}

export function initials(person: Person) {
  return displayName(person).trim().split(/\s+/).slice(0, 2)
    .map(word => Array.from(word)[0]).join('').toLocaleUpperCase();
}

export function avatarIndex(id: string) {
  let hash = 0;
  for (const char of id) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
  return hash % 5;
}
export type ImportIssue =
  | { key: 'encodingError' | 'emptyFile' | 'noIndividuals' | 'notGedcom' | 'missingHeader' | 'missingTrailer' | 'missingId' | 'badStructure' | 'ansel' }
  | { key: 'badLines'; values: { count: number } }
  | { key: 'duplicateId'; values: { id: string } }
  | { key: 'otherVersion'; values: { version: string } }
  | { key: 'badReference'; values: { type: string; id: string } };
