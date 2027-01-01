import assert from 'node:assert/strict';
import { issueText } from '../../src/i18n/records.ts';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { decodeGedcom, importGedcom } from '../../src/genealogy/import.ts';
import { CARD_H, CARD_W, GENERATION_STEP, layoutTree } from '../../src/genealogy/layout.ts';
import { createSearch, relatives, indexFamilies } from '../../src/genealogy/relationships.ts';
import { sample551, cycle } from '../fixtures/cases.ts';
import { performanceGedcom } from '../fixtures/performance.mjs';

test('reads GEDCOM 5.5.1 fields, preserves uncertainty and separates same-name people', () => {
  const data = importGedcom(sample551);
  assert.equal(data.version, '5.5.1');
  assert.equal(data.people.size, 6);
  assert.equal(data.families.length, 2);
  assert.deepEqual(createSearch(data)('zoe wren').map(person => person.id), ['@A@', '@B@']);
  assert.equal(createSearch(data)('vale')[0].id, '@A@');
  assert.equal(createSearch(data)('sol solo')[0].id, '@Z@');
  const a = data.people.get('@A@')!;
  assert.equal(a.birth[0].date, 'BET 1901 AND 1904');
  assert.equal(a.birth[0].place, 'São Vicente');
  assert.match(a.notes[0].text!, /<img.*\nsecond line!/);
  assert.deepEqual(a.sources[0], { reference: '@S@', title: 'Test archive', page: 'Page 7', text: undefined });
  assert.match(data.diagnostics.map(issue => issueText(issue, 'en')).join(' '), /@MISSING@/);
  const family = relatives(indexFamilies(data), '@B@');
  assert.equal(family.parents[0].person, '@A@');
  assert.equal(family.parents[0].link?.pedigree, 'adopted');
  assert.equal(family.siblings[0].person, '@C@');
});

test('imports the fictional GEDCOM 7 demo including marriages, shared notes and an isolate', () => {
  const data = importGedcom(readFileSync(new URL('../../src/demo/harborwick.ged', import.meta.url), 'utf8'));
  assert.equal(data.version, '7.0');
  assert.equal(data.people.size, 64);
  assert.equal(data.families.length, 23);
  assert.equal(layoutTree(data).groups.length, 5);
  assert.equal(data.people.get('@I2@')!.birth[0].date, 'ABT 1950');
  assert.match(data.people.get('@I3@')!.notes[0].text!, /terminal\.\nHer workshop/);
  assert.equal(relatives(indexFamilies(data), '@I3@').partners.length, 2);
  assert.deepEqual(relatives(indexFamilies(data), '@I64@'), { parents: [], partners: [], children: [], siblings: [] });
});

test('includes every person exactly once with deterministic coordinates, including disconnected records', () => {
  const data = importGedcom(sample551);
  const first = layoutTree(data);
  assert.deepEqual(first, layoutTree(data));
  assert.deepEqual(first.groups.map(group => group.count).sort(), [1, 2, 3]);
  assert.equal(first.nodes.size, data.people.size);
  const nodes = [...first.nodes.values()];
  for (const [i, a] of nodes.entries()) {
    assert.ok(a.x >= 0 && a.x + CARD_W <= first.bounds.w);
    assert.ok(a.y >= 0 && a.y + CARD_H <= first.bounds.h);
    for (const b of nodes.slice(i + 1)) {
      assert.ok(Math.abs(a.x - b.x) >= CARD_W || Math.abs(a.y - b.y) >= CARD_H);
    }
  }
  assert.ok(first.edges.some(edge => edge.qualified && edge.ids.includes('@B@')));
});

test('handles shared ancestors and malformed cycles without repeating or inventing people', () => {
  const graph = importGedcom(cycle);
  const visual = layoutTree(graph);
  assert.equal(visual.nodes.size, 3);
  assert.equal(visual.cyclic, true);
  assert.equal(visual.groups.length, 1);
  assert.ok(visual.edges.some(edge => edge.qualified));
  const shared = importGedcom(cycle.replace('1 CHIL @A@', '1 CHIL @D@').replace(
    '1 CHIL @C@\n0 TRLR', '1 CHIL @D@\n0 @D@ INDI\n1 NAME Shared /Dune/\n0 TRLR'));
  assert.equal(layoutTree(shared).cyclic, false);
  assert.equal(relatives(indexFamilies(shared), '@D@').parents.length, 2);
  assert.equal(layoutTree(shared).nodes.size, 4);
});

test('keeps ambiguous records and refuses to bind their references', () => {
  const data = importGedcom(sample551.replace('0 @Z@ INDI', '0 @A@ INDI'));
  assert.equal(data.people.size, 6);
  assert.equal([...data.people.values()].filter(person => person.recordId === '@A@').length, 2);
  assert.equal(data.families[0].partners.length, 0);
  assert.match(data.diagnostics.map(issue => issueText(issue, 'en')).join(' '), /Duplicate record identifier @A@/);
});

test('rejects empty, invalid, unsupported byte encodings, and person-free files', () => {
  assert.throws(() => importGedcom(''), /empty/);
  assert.throws(() => importGedcom('plain text'), /does not look/);
  assert.throws(() => importGedcom('0 HEAD\n0 TRLR'), /no individual/);
  assert.throws(() => decodeGedcom(Uint8Array.of(0xc0, 0xff).buffer), /encoding/);
  const utf16 = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(sample551, 'utf16le')]);
  assert.equal(importGedcom(decodeGedcom(Uint8Array.from(utf16).buffer)).people.size, 6);
});

test('lays out all 1,000 people across 25 branches and imports beyond the benchmark size', () => {
  const raw = performanceGedcom();
  const data = importGedcom(raw);
  const layout = layoutTree(data);
  assert.equal(data.people.size, 1000);
  assert.equal(data.families.length, 325);
  assert.equal(layout.nodes.size, 1000);
  assert.equal(layout.groups.length, 25);
  assert.equal(createSearch(data)('person 39 branch 24')[0].id, '@I24_39@');
  const larger = importGedcom(raw.replace('0 TRLR', '0 @EXTRA@ INDI\n1 NAME Extra /Person/\n0 TRLR'));
  assert.equal(layoutTree(larger).nodes.size, 1001);
});

test('keeps 1,000 connected people in a single labeled region', () => {
  const data = importGedcom(performanceGedcom(true));
  const layout = layoutTree(data);
  assert.equal(layout.groups.length, 1);
  assert.equal(layout.groups[0].count, 1000);
  assert.ok(layout.groups[0].generations > 10);
  assert.equal(layout.groups[0].generationRows.length, layout.groups[0].generations);
  assert.equal(new Set([...layout.nodes.values()].map(node => node.y)).size, layout.groups[0].generations);
  assert.equal(layout.nodes.size, 1000);
  assert.equal(layout.cyclic, false);
});

test('keeps twelve cousins in one row, grouped beneath their respective parents', () => {
  const parents = ['A', 'B', 'C', 'D'];
  const children = (parent: string) => [1, 2, 3].map(index => parent + index);
  const people = ['G', ...parents, ...parents.map(id => id + 'P'), ...parents.flatMap(children)];
  const families = [
    ['G', '', ...parents],
    ...parents.map(id => [id, id + 'P', ...children(id)]),
  ];
  const layout = layoutTree(importGedcom(familyFixture(people, families)));
  const node = (id: string) => layout.nodes.get('@' + id + '@')!;
  const cousins = parents.flatMap(children).map(node);
  assert.equal(layout.groups.length, 1);
  assert.equal(layout.nodes.size, people.length);
  assert.deepEqual(layout.groups[0].generationRows, [0, 1, 2]);
  assert.equal(new Set(cousins.map(person => person.y)).size, 1);
  const ordered = [...cousins].sort((a, b) => a.x - b.x);
  for (const parent of parents) {
    const siblings = children(parent).map(node);
    const left = ordered.indexOf(siblings[0]);
    assert.deepEqual(ordered.slice(left, left + 3), siblings);
    assert.equal(siblings[0].y - node(parent).y, GENERATION_STEP);
    assert.equal(node(parent + 'P').y, node(parent).y);
    assert.ok(Math.abs(node(parent + 'P').x - node(parent).x) < CARD_W + 40);
    const parentCenter = (node(parent).x + node(parent + 'P').x) / 2;
    assert.ok(parentCenter >= siblings[0].x && parentCenter <= siblings[2].x);
  }
});

test('aligns a founder with a later branch without shortening the deeper ancestry path', () => {
  const layout = layoutTree(importGedcom(familyFixture(
    ['G', 'A', 'B', 'C', 'F'], [['G', '', 'A'], ['A', '', 'B'], ['B', '', 'C'], ['F', '', 'C']],
  )));
  const y = (id: string) => layout.nodes.get('@' + id + '@')!.y;
  assert.equal(layout.cyclic, false);
  assert.equal(y('C') - y('G'), 3 * GENERATION_STEP);
  assert.equal(y('F'), y('B'));
  assert.equal(y('C') - y('F'), GENERATION_STEP);
});

function familyFixture(people: string[], families: string[][]) {
  return [
    '0 HEAD', '1 GEDC', '2 VERS 7.0',
    ...people.flatMap(id => ['0 @' + id + '@ INDI', '1 NAME ' + id + ' /Fixture/']),
    ...families.flatMap(([parent, partner, ...children], index) => [
      '0 @F' + index + '@ FAM', '1 HUSB @' + parent + '@',
      ...(partner ? ['1 WIFE @' + partner + '@'] : []),
      ...children.map(child => '1 CHIL @' + child + '@'),
    ]),
    '0 TRLR',
  ].join('\n');
}

test('places both partners beside a person with two recorded partnerships', () => {
  const raw = readFileSync(new URL('../../src/demo/harborwick.ged', import.meta.url), 'utf8');
  const data = importGedcom(raw);
  const layout = layoutTree(data);
  const mara = layout.nodes.get('@I3@')!;
  const lena = layout.nodes.get('@I5@')!;
  const dorian = layout.nodes.get('@I8@')!;
  assert.equal(mara.y, lena.y);
  assert.equal(mara.y, dorian.y);
  assert.ok((mara.x - lena.x) * (mara.x - dorian.x) < 0);
  assert.ok(Math.abs(mara.x - lena.x) < CARD_W + 40);
  assert.ok(Math.abs(mara.x - dorian.x) < CARD_W + 40);
});
