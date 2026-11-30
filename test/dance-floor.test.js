// Sizing for the LED dance floor page: how big a floor a party of a given size needs.
// Rule of thumb (see src/lib/dance-floor.js): 45% of guests dance at once, 4.5 sq ft each,
// built from 2 ft panels, never smaller than 8 ft x 8 ft or larger than 20 ft x 20 ft, as square as the panels allow.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BANDS, bandFor, floorFor } from '../src/lib/dance-floor.js';

test('floorFor: known party sizes', () => {
  const cases = [
    // guests, dancers, cols, rows, width ft, depth ft, area sq ft, capped
    [20, 9, 4, 4, 8, 8, 64, false],
    [50, 23, 6, 5, 12, 10, 120, false],
    [100, 45, 8, 7, 16, 14, 224, false],
    [150, 68, 9, 9, 18, 18, 324, false],
    [196, 88, 10, 10, 20, 20, 400, false],
    [197, 89, 10, 10, 20, 20, 400, true],
    [250, 113, 10, 10, 20, 20, 400, true],
    [300, 135, 10, 10, 20, 20, 400, true],
  ];
  for (const [guests, dancers, cols, rows, width, depth, area, capped] of cases) {
    assert.deepEqual(floorFor(guests), { guests, dancers, cols, rows, width, depth, area, capped }, `${guests} guests`);
  }
});

test('floorFor: the floor holds the dancers unless it is capped, and stays between 8 x 8 and 20 x 20', () => {
  for (let g = 1; g <= 400; g++) {
    const f = floorFor(g);
    assert.equal(f.dancers, Math.round((g * 45) / 100), `dancers for ${g}`);
    assert.equal(f.capped, f.area < f.dancers * 4.5, `capped for ${g}`);
    if (f.capped) assert.deepEqual([f.cols, f.rows], [10, 10], `a capped floor is the largest, ${g}`);
    assert.ok(f.rows >= 4 && f.cols >= 4, `minimum for ${g}`);
    assert.ok(f.rows <= 10 && f.cols <= 10, `maximum for ${g}`);
    assert.ok(f.cols === f.rows || f.cols === f.rows + 1, `near square for ${g}`);
    assert.equal(f.width, f.cols * 2);
    assert.equal(f.depth, f.rows * 2);
    assert.equal(f.area, f.width * f.depth);
  }
});

test('floorFor: it is the smallest floor that fits', () => {
  for (let g = 1; g <= 400; g++) {
    const f = floorFor(g);
    if (f.cols === 4 && f.rows === 4) continue;
    // One step down in the sequence 4x4, 5x4, 5x5, 6x5, 6x6 ... must be too small.
    const prev = f.cols === f.rows ? [f.cols, f.rows - 1] : [f.cols - 1, f.rows];
    assert.ok(prev[0] * prev[1] * 4 < f.dancers * 4.5, `${g} guests could use a smaller floor`);
  }
});

test('floorFor: never shrinks as the party grows', () => {
  let last = 0;
  for (let g = 1; g <= 400; g++) {
    const a = floorFor(g).area;
    assert.ok(a >= last, `shrank at ${g}`);
    last = a;
  }
});

test('floorFor: odd input', () => {
  assert.deepEqual(floorFor(0), { guests: 1, dancers: 0, cols: 4, rows: 4, width: 8, depth: 8, area: 64, capped: false });
  assert.deepEqual(floorFor(-5), floorFor(1));
  assert.deepEqual(floorFor(NaN), floorFor(1));
  assert.deepEqual(floorFor('100'), floorFor(100));
  assert.deepEqual(floorFor(99.6), floorFor(100));
});

test('floorFor: stands alone, so the page can inline its source', () => {
  const copy = new Function(`return (${floorFor.toString()})`)();
  for (const g of [1, 20, 77, 100, 251, 300]) assert.deepEqual(copy(g), floorFor(g));
});

test('BANDS: the five party sizes on the page', () => {
  assert.deepEqual(BANDS, [
    { min: 20, max: 50, label: '20-50' },
    { min: 51, max: 100, label: '51-100' },
    { min: 101, max: 150, label: '101-150' },
    { min: 151, max: 250, label: '151-250' },
    { min: 251, max: 300, label: '251+' },
  ]);
});

test('bandFor: which band a guest count falls in', () => {
  assert.equal(bandFor(20), 0);
  assert.equal(bandFor(50), 0);
  assert.equal(bandFor(51), 1);
  assert.equal(bandFor(100), 1);
  assert.equal(bandFor(101), 2);
  assert.equal(bandFor(150), 2);
  assert.equal(bandFor(151), 3);
  assert.equal(bandFor(250), 3);
  assert.equal(bandFor(251), 4);
  assert.equal(bandFor(300), 4);
  assert.equal(bandFor(5), 0);
  assert.equal(bandFor(1000), 4);
});
