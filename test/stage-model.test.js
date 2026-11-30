// The stage builder's logic on /stages: the floor grid, its presets, the size read-out and
// the text a built stage sends to the quote form.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as M from '../src/lib/stage-model.js';

const on = (cells) => cells.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);

test('the floor is 6 squares across and 4 deep, each 4 ft', () => {
  assert.equal(M.COLS, 6);
  assert.equal(M.ROWS, 4);
  assert.equal(M.CELL_FT, 4);
});

test('box fills a rectangle of columns and rows, both ends included', () => {
  const b = M.box(1, 4, 0, 2);
  assert.equal(b.length, 24);
  assert.ok(b.every((v) => typeof v === 'boolean'));
  assert.deepEqual(on(b), [1, 2, 3, 4, 7, 8, 9, 10, 13, 14, 15, 16]);
  assert.deepEqual(on(M.box(0, 0, 3, 3)), [18]);
  // An empty range gives an empty floor.
  assert.deepEqual(on(M.box(1, 0, 1, 0)), []);
});

test('presetCells knows the five presets and nothing else', () => {
  assert.deepEqual(M.presetCells('band34'), M.box(1, 4, 0, 2));
  assert.deepEqual(M.presetCells('band45'), M.box(1, 4, 0, 3));
  assert.deepEqual(M.presetCells('big'), M.box(0, 5, 0, 3));
  assert.deepEqual(M.presetCells('runway'), M.box(2, 3, 0, 3));
  assert.deepEqual(on(M.presetCells('clear')), []);
  assert.equal(M.presetCells('nope'), null);
  assert.equal(M.presetCells(''), null);
  assert.equal(M.presetCells('constructor'), null);
});

test('PRESETS lists them in menu order with their labels', () => {
  assert.deepEqual(M.PRESETS, [
    ['band34', '3-4 piece band, 12 x 16'],
    ['band45', '4-5 piece band, 16 x 16'],
    ['big', 'Big stage, 24 x 16'],
    ['runway', '8 ft runway'],
    ['clear', 'Clear the floor'],
  ]);
});

test('toggle flips one square and leaves the input alone', () => {
  const a = M.box(1, 4, 0, 2);
  const b = M.toggle(a, 0);
  assert.equal(a[0], false);
  assert.equal(b[0], true);
  assert.equal(M.toggle(b, 0)[0], false);
  assert.deepEqual(M.toggle(a, 99), a);
  assert.deepEqual(M.toggle(a, -1), a);
  assert.notEqual(M.toggle(a, 99), a);
});

test('measure reports the footprint in feet, the squares placed and the area', () => {
  assert.deepEqual(M.measure(M.box(1, 4, 0, 2)), { count: 12, width: 16, depth: 12, area: 192 });
  assert.deepEqual(M.measure(M.box(0, 5, 0, 3)), { count: 24, width: 24, depth: 16, area: 384 });
  assert.deepEqual(M.measure(M.box(1, 0, 1, 0)), { count: 0, width: 0, depth: 0, area: 0 });
  // Two squares in opposite corners: the footprint is the whole floor, the area is what was placed.
  const corners = M.toggle(M.toggle(M.box(1, 0, 1, 0), 0), 23);
  assert.deepEqual(M.measure(corners), { count: 2, width: 24, depth: 16, area: 32 });
});

test('fitLine says who the area suits', () => {
  assert.equal(M.fitLine(0), 'Tap a square to drop in your first deck.');
  assert.equal(M.fitLine(16), 'Good for a DJ booth or a sweetheart table.');
  assert.equal(M.fitLine(176), 'Good for a DJ booth or a sweetheart table.');
  assert.equal(M.fitLine(192), 'About right for a 3-4 piece band.');
  assert.equal(M.fitLine(240), 'About right for a 3-4 piece band.');
  assert.equal(M.fitLine(256), 'Room for a 4-5 piece band.');
  assert.equal(M.fitLine(384), 'Room for a 4-5 piece band.');
});

test('heightName writes inches under a foot and feet above', () => {
  assert.equal(M.heightName(8), '8 in');
  assert.equal(M.heightName(24), '2 ft');
  assert.equal(M.heightName(36), '3 ft');
  assert.equal(M.heightName(30), '2 ft 6 in');
});

test('HEIGHTS and SKIRTS are the choices offered', () => {
  assert.deepEqual(M.HEIGHTS, [8, 24, 36]);
  assert.deepEqual(M.SKIRTS, ['black', 'white', 'none']);
});

test('encodeStage packs the floor into six hex digits, then height and skirt', () => {
  assert.equal(M.encodeStage({ cells: M.box(1, 4, 0, 2), height: 8, skirt: 'black' }), '79e780-8-black');
  assert.equal(M.encodeStage({ cells: M.box(0, 5, 0, 3), height: 36, skirt: 'none' }), 'ffffff-36-none');
  assert.equal(M.encodeStage({ cells: M.box(1, 0, 1, 0), height: 24, skirt: 'white' }), '000000-24-white');
  assert.equal(M.encodeStage({ cells: M.box(5, 5, 3, 3), height: 8, skirt: 'black' }), '000001-8-black');
});

test('parseStage reads back what encodeStage wrote', () => {
  for (const id of ['band34', 'band45', 'big', 'runway']) {
    for (const height of M.HEIGHTS) {
      for (const skirt of M.SKIRTS) {
        const st = { cells: M.presetCells(id), height, skirt };
        assert.deepEqual(M.parseStage(M.encodeStage(st)), st);
      }
    }
  }
});

test('parseStage refuses anything it did not write', () => {
  for (const bad of [null, undefined, '', 'ffffff', 'ffffff-8', 'ffffff-9-black', 'ffffff-8-pink', 'fffff-8-black', 'fffffff-8-black',
    'gggggg-8-black', 'ffffff-8-black-x', '79E780-8-black ', ' 79e780-8-black', '79e780-08-black', '<script>-8-black', 42, {}]) {
    assert.equal(M.parseStage(bad), null, String(bad));
  }
  // Upper-case hex is accepted.
  assert.deepEqual(M.parseStage('79E780-8-black').cells, M.box(1, 4, 0, 2));
});

test('quoteText describes the stage for the office, with a plan of the floor', () => {
  assert.equal(
    M.quoteText({ cells: M.box(1, 4, 0, 2), height: 8, skirt: 'black' }),
    'Stage from the stage builder: 16 x 12 ft footprint, 192 sq ft (12 squares of 4 x 4 ft), 8 in high, black skirt.\n'
    + 'Plan, back wall at the top, each mark is 4 x 4 ft:\n'
    + '.####.\n.####.\n.####.\n......',
  );
  assert.equal(
    M.quoteText({ cells: M.box(2, 3, 0, 3), height: 36, skirt: 'none' }),
    'Stage from the stage builder: 8 x 16 ft footprint, 128 sq ft (8 squares of 4 x 4 ft), 3 ft high, no skirt.\n'
    + 'Plan, back wall at the top, each mark is 4 x 4 ft:\n'
    + '..##..\n..##..\n..##..\n..##..',
  );
  // One square says "square", and an empty floor has nothing to send.
  assert.match(M.quoteText({ cells: M.box(0, 0, 0, 0), height: 24, skirt: 'white' }), /16 sq ft \(1 square of 4 x 4 ft\), 2 ft high, white skirt\./);
  assert.equal(M.quoteText({ cells: M.box(1, 0, 1, 0), height: 8, skirt: 'black' }), '');
});

test('the model has no imports and no browser or Node globals, so the page can inline it', () => {
  const src = fs.readFileSync(path.resolve(import.meta.dirname, '..', 'src/lib/stage-model.js'), 'utf8');
  assert.doesNotMatch(src, /^\s*import\s/m);
  assert.doesNotMatch(src, /\b(document|window|process|require)\b/);
  // Every export is a plain `export const` or `export function`, which is what the page strips.
  for (const line of src.split(/\r?\n/).filter((l) => /^export\b/.test(l))) assert.match(line, /^export (const|function) /);
});

test('box ignores columns and rows that are off the floor', () => {
  const b = M.box(-3, 99, -1, 99);
  assert.equal(b.length, 24);
  assert.deepEqual(b, M.box(0, 5, 0, 3));
});
