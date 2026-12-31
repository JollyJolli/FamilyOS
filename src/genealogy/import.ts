import parser from '@treeviz/gedcom-parser';
import type { Common } from '@treeviz/gedcom-parser/classes';
import type { MultiTag } from '@treeviz/gedcom-parser/types';
import type { ChildLink, Family, Genealogy, Note, Person, Source, VitalEvent } from './model.ts';

const linePattern = /^(\d+)[ \t]+(?:(@[^@\s]+@)[ \t]+)?([A-Z_][A-Z0-9_]*)(?:[ \t](.*))?$/i;
const pointer = /^@[^@\s]+@$/;
const tags = new Set(['HEAD', 'GEDC', 'VERS', 'CHAR', 'INDI', 'FAM', 'NAME', 'SURN', 'GIVN',
  'BIRT', 'DEAT', 'DATE', 'PLAC', 'PHRASE', 'FAMC', 'FAMS', 'PEDI', 'STAT', 'HUSB', 'WIFE',
  'CHIL', 'NOTE', 'SNOTE', 'CONT', 'CONC', 'SOUR', 'TITL', 'PAGE', 'DATA', 'TEXT', 'TRLR']);
type RecordInfo = { id: string; recordId?: string; tag: string; key: string };
type MutableFamily = { family: Family; partners: Set<string>; children: Map<string, ChildLink> };

export function decodeGedcom(bytes: ArrayBuffer) {
  const head = new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 4));
  try {
    if (head[0] === 0xff && head[1] === 0xfe) return new TextDecoder('utf-16le', { fatal: true }).decode(bytes);
    if (head[0] === 0xfe && head[1] === 0xff) return new TextDecoder('utf-16be', { fatal: true }).decode(bytes);
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    if (text.includes('\0')) throw new Error();
    return text;
  } catch {
    throw new Error('This file uses an unsupported text encoding. Export it as UTF-8 GEDCOM and try again.');
  }
}

function values(node: Common | undefined, tag: string): Common[] {
  return node?.get(tag as MultiTag)?.toList().values().filter((item): item is Common => Boolean(item)) ?? [];
}

const first = (node: Common | undefined, tag: string) => values(node, tag)[0];
const value = (node: Common | undefined) => node?.originalValue;
const field = (node: Common | undefined, tag: string) => value(first(node, tag));
const text = (node: Common | undefined): string | undefined => {
  if (!node) return undefined;
  const body = [node.originalValue ?? '', ...values(node, 'CONT').map(line => line.originalValue ?? '')].join('\n');
  return body ? body.replaceAll('@@', '@') : undefined;
};

export function importGedcom(input: string): Genealogy {
  if (!input.trim()) throw new Error('This file is empty. Choose a GEDCOM that contains people.');
  const original = input.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/);
  const diagnostics = new Set<string>();
  const records: RecordInfo[] = [];
  const referencedIds = new Set(original.flatMap(line => {
    const match = linePattern.exec(line);
    return [match?.[2], match?.[4]].filter((entry): entry is string => Boolean(entry));
  }));
  let hasHeader = false;
  let hasTrailer = false;
  let lastLevel = -1;
  let skipAfter = Infinity;
  let skipped = 0;
  const normalized: string[] = [];

  for (const line of original) {
    if (!line.trim()) continue;
    const match = linePattern.exec(line);
    if (!match) { skipped++; continue; }
    const [, depth, recordId, rawTag, payload] = match;
    const level = Number(depth);
    const tag = rawTag.toUpperCase();
    if (level > skipAfter) continue;
    skipAfter = Infinity;
    if (level > lastLevel + 1 || (level && recordId)) { skipped++; skipAfter = level; continue; }
    lastLevel = level;
    if (level === 0 && tag === 'HEAD') hasHeader = true;
    if (level === 0 && tag === 'TRLR') hasTrailer = true;
    if (!tags.has(tag) || (level === 0 && !['HEAD', 'TRLR', 'INDI', 'FAM', 'NOTE', 'SNOTE', 'SOUR'].includes(tag))) {
      skipAfter = level;
      continue;
    }
    if (!level && !['HEAD', 'TRLR'].includes(tag)) {
      // Give the parser private keys so duplicate IDs survive and pointers stay inert.
      let key = '@FO_INTERNAL_' + records.length + '@';
      while (referencedIds.has(key)) key = key.replace('@FO_', '@FO_X');
      const id = recordId ?? key;
      records.push({ id, recordId, tag, key });
      normalized.push('0 ' + key + ' ' + tag + (payload === undefined ? '' : ' ' + payload));
      continue;
    }
    normalized.push(level + ' ' + tag + (payload === undefined ? '' : ' ' + payload));
  }

  if (!records.some(record => record.tag === 'INDI')) {
    throw new Error(hasHeader ? 'This GEDCOM contains no individual records.' : 'This does not look like a GEDCOM file. Choose a .ged or .gedcom export.');
  }
  if (!hasHeader) diagnostics.add('The GEDCOM header is missing.');
  if (!hasTrailer) diagnostics.add('The GEDCOM trailer is missing.');
  if (skipped) diagnostics.add('Skipped malformed lines: ' + skipped);

  const registry = new Map<string, RecordInfo>();
  const ambiguous = new Set<string>();
  for (const record of records) {
    if (!record.recordId && (record.tag === 'INDI' || record.tag === 'FAM')) diagnostics.add('A record is missing its GEDCOM identifier.');
    if (registry.has(record.id)) {
      ambiguous.add(record.id);
      diagnostics.add('Duplicate record identifier ' + record.id + '. References to it are ambiguous.');
    }
    registry.set(record.id, record);
  }

  let root: Common;
  try {
    root = parser.parse(normalized.join('\n')).gedcom;
  } catch {
    throw new Error('The GEDCOM structure could not be read. Try a fresh export from your genealogy program.');
  }
  const header = first(root, 'HEAD');
  const version = field(first(header, 'GEDC'), 'VERS');
  const charset = field(header, 'CHAR');
  if (charset?.toUpperCase() === 'ANSEL') throw new Error('This file declares ANSEL encoding. Export it as UTF-8 GEDCOM and try again.');
  if (version && version !== '5.5.1' && !/^7(?:\.|$)/.test(version)) {
    diagnostics.add('GEDCOM ' + version + ' was opened with best-effort compatibility.');
  }

  const parsed = new Map<string, Common>();
  for (const tag of ['INDI', 'FAM', 'NOTE', 'SNOTE', 'SOUR']) {
    for (const node of values(root, '@@' + tag)) if (node.id) parsed.set(node.id, node);
  }
  const resolve = (id: string | undefined, allowed: string[]) => {
    if (id && !ambiguous.has(id)) {
      const record = registry.get(id);
      if (record && allowed.includes(record.tag)) return record;
      diagnostics.add('Missing or invalid ' + allowed.join('/') + ' reference ' + id + '.');
    }
  };
  const notes = (node: Common): Note[] => [...values(node, 'NOTE'), ...values(node, 'SNOTE')].map(note => {
    const ref = value(note);
    if (!ref || !pointer.test(ref)) return { text: text(note) };
    const target = resolve(ref, ['NOTE', 'SNOTE']);
    return { reference: ref, text: target && text(parsed.get(target.key)) };
  });
  const sources = (node: Common): Source[] => values(node, 'SOUR').map(citation => {
    const ref = value(citation);
    const reference = ref && pointer.test(ref) ? ref : undefined;
    const target = reference && resolve(reference, ['SOUR']);
    const source = target ? parsed.get(target.key) : undefined;
    return { reference, title: reference ? text(first(source, 'TITL')) : text(citation),
      page: text(first(citation, 'PAGE')), text: text(first(first(citation, 'DATA'), 'TEXT')) ?? text(first(source, 'TEXT')) };
  });
  const events = (person: Common, tag: string): VitalEvent[] => values(person, tag).map(event => {
    const date = first(event, 'DATE');
    const phrase = field(date, 'PHRASE');
    return { date: [value(date), phrase].filter(Boolean).join(' · ') || undefined,
      place: field(event, 'PLAC'), notes: notes(event), sources: sources(event) };
  });

  const familyMap = new Map<string, MutableFamily>();
  const people = new Map<string, Person>();
  const localId = (record: RecordInfo) => ambiguous.has(record.id) ? record.key : record.id;

  for (const record of records) {
    const node = parsed.get(record.key);
    const id = localId(record);
    if (record.tag === 'INDI') {
      people.set(id, { id, recordId: record.recordId, names: values(node, 'NAME').map(name => {
        const raw = value(name) ?? '';
        const surname = field(name, 'SURN') ?? /\/([^/]+)\//.exec(raw)?.[1];
        const full = raw.replace(/\/([^/]*)\//g, '$1').replace(/\s+/g, ' ').trim()
          || [field(name, 'GIVN'), surname].filter(Boolean).join(' ');
        return { full, surname };
      }).filter(name => name.full), birth: node ? events(node, 'BIRT') : [], death: node ? events(node, 'DEAT') : [],
      notes: node ? notes(node) : [], sources: node ? sources(node) : [] });
    } else if (record.tag === 'FAM') {
      const partners = new Set<string>();
      const children = new Map<string, ChildLink>();
      for (const link of [...values(node, 'HUSB'), ...values(node, 'WIFE'), ...values(node, 'CHIL')]) {
        const target = resolve(value(link), ['INDI']);
        if (!target) continue;
        const person = localId(target);
        if (link.type === 'CHIL') children.set(person, { person });
        else partners.add(person);
      }
      familyMap.set(id, { family: { id, recordId: record.recordId, partners: [], children: [] }, partners, children });
    }
  }

  for (const record of records) {
    if (record.tag !== 'INDI') continue;
    const person = localId(record);
    const node = parsed.get(record.key);
    for (const link of [...values(node, 'FAMC'), ...values(node, 'FAMS')]) {
      const target = resolve(value(link), ['FAM']);
      if (!target) continue;
      const entry = familyMap.get(localId(target));
      if (!entry) continue;
      if (link.type === 'FAMS') entry.partners.add(person);
      else {
        const prior = entry.children.get(person);
        const pedigree = field(link, 'PEDI') ?? prior?.pedigree;
        const status = field(link, 'STAT') ?? prior?.status;
        entry.children.set(person, { person, pedigree, status });
      }
    }
  }
  const families = Array.from(familyMap.values(), ({ family, partners, children }) => ({
    ...family, partners: [...partners], children: [...children.values()],
  }));
  return { people, families, version, diagnostics: [...diagnostics] };
}
