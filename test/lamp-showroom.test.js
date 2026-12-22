import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FLOOR_LAMPS, FULL_HEIGHT, LAMP_BOX, SHOWROOM_JS, SHOWROOM_PATH, heightInches, lampCut, placard, standHeight } from '../src/lib/lamp-showroom.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('placard: a quoted nickname becomes the name and the rest the kind', () => {
  assert.deepEqual(placard('"Remy" Wireless Modern Lamp'), { name: 'Remy', kind: 'Wireless Modern Lamp' });
  assert.deepEqual(placard('"Maeve" Wireless Crystal & Gold Lamp'), { name: 'Maeve', kind: 'Wireless Crystal & Gold Lamp' });
});

test('placard: a dash after the nickname is dropped', () => {
  assert.deepEqual(placard('"Executive" - Wireless Gold Light'), { name: 'Executive', kind: 'Wireless Gold Light' });
  assert.deepEqual(placard('"Summit" – Wireless White Lamp'), { name: 'Summit', kind: 'Wireless White Lamp' });
});

test('placard: curly quotes and accents are handled', () => {
  assert.deepEqual(placard('“Aimée” Adjustable Gold Table Lamp'), { name: 'Aimée', kind: 'Adjustable Gold Table Lamp' });
});

test('placard: a name with no nickname is kept whole', () => {
  assert.deepEqual(placard('LED Globe Light'), { name: 'LED Globe Light', kind: '' });
  assert.deepEqual(placard('  LED Globe Light ​'), { name: 'LED Globe Light', kind: '' });
});

test('placard: empty input and empty quotes do not throw', () => {
  assert.deepEqual(placard(''), { name: '', kind: '' });
  assert.deepEqual(placard(undefined), { name: '', kind: '' });
  assert.deepEqual(placard('"" Lamp'), { name: '"" Lamp', kind: '' });
});

test('placard: a nickname with nothing after it has no kind', () => {
  assert.deepEqual(placard('"Remy"'), { name: 'Remy', kind: '' });
});

test('every product on the showroom page exists and has a photo', () => {
  const page = fs.readFileSync(path.join(ROOT, 'content/pages', `${SHOWROOM_PATH.slice(1).replace(/\//g, '__')}.md`), 'utf8');
  const items = JSON.parse(page.match(/^items: (.+)$/m)[1]);
  assert.ok(items.length >= 10, `only ${items.length} products listed`);
  for (const p of items) {
    const file = path.join(ROOT, 'content/products', `${p.slice(1).replace(/\//g, '__')}.md`);
    assert.ok(fs.existsSync(file), `${p} has no product file`);
    assert.match(fs.readFileSync(file, 'utf8'), /\(wix:[^)]+\)/, `${p} has no photo`);
  }
});

test('heightInches: reads the height from a Dimensions line', () => {
  assert.equal(heightInches('text\n\n- Dimensions 6"W x 12"H Weight (lbs) 1.25 Bulbs LED'), 12);
  assert.equal(heightInches('- Dimensions 22"-30"H, 6" Base, 11" Shade Weight 5lbs'), 30);
  assert.equal(heightInches('- Dimensions 16" Tall / 4" Wide Weight (lbs) 1'), 16);
  assert.equal(heightInches('- Dimensions 12.5"H'), 12.5);
});

test('heightInches: null when the page gives no height', () => {
  assert.equal(heightInches('A lamp with no specs.'), null);
  assert.equal(heightInches('- Dimensions 6" Base'), null);
  assert.equal(heightInches('It is 24"H tall, says the copy.'), null);
  assert.equal(heightInches(undefined), null);
});

test('standHeight: taller lamps stand taller, capped at the shelf', () => {
  assert.equal(standHeight(24), 100);
  assert.equal(standHeight(12), 75);
  assert.equal(standHeight(16), 83);
  assert.equal(standHeight(30), 100);
  assert.equal(standHeight(null), 90);
  assert.equal(standHeight(0), 90);
});

test('lampCut: a lamp filling the middle half of a square photo', () => {
  assert.equal(lampCut([0.25, 0.25, 0.75, 0.75], 1000, 1000), '--a:1;--iw:200%;--x:-50%;--y:-50%');
});

test('lampCut: the shape of the photo is part of the shape of the lamp', () => {
  assert.equal(lampCut([0, 0, 0.5, 1], 2000, 1000), '--a:1;--iw:200%;--x:0%;--y:0%');
});

test('lampCut: null without a usable box or photo size', () => {
  assert.equal(lampCut(undefined, 1000, 1000), null);
  assert.equal(lampCut([0.5, 0.2, 0.5, 0.8], 1000, 1000), null);
  assert.equal(lampCut([0.2, 0.2, 0.8, 0.8], 0, 1000), null);
});

test('every lamp box is inside its photo and names a product on the page', () => {
  const page = fs.readFileSync(path.join(ROOT, 'content/pages', `${SHOWROOM_PATH.slice(1).replace(/\//g, '__')}.md`), 'utf8');
  const items = new Set([...JSON.parse(page.match(/^items: (.+)$/m)[1]), ...FLOOR_LAMPS]);
  for (const p of items) assert.ok(LAMP_BOX[p], `${p} has no box`);
  for (const [p, [x0, y0, x1, y1]] of Object.entries(LAMP_BOX)) {
    assert.ok(items.has(p), `${p} is not on the page`);
    assert.ok(x0 >= 0 && y0 >= 0 && x1 <= 1 && y1 <= 1 && x1 > x0 && y1 > y0, `${p} has a bad box`);
  }
});

test('the lighting script parses, and gives each lamp a ramp between 0.9 and 2.8 seconds', () => {
  const js = SHOWROOM_JS.replace(/^<script>|<\/script>$/g, '');
  assert.doesNotThrow(() => new Function(js));
  const ramp = (i) => 900 + i * 7 % 5 * 380 + i % 3 * 150;
  assert.ok(js.includes('900+i*7%5*380+i%3*150'), 'the ramp formula changed: update this test');
  const ramps = Array.from({ length: 15 }, (_, i) => ramp(i));
  assert.ok(Math.min(...ramps) >= 900 && Math.max(...ramps) <= 2800, ramps.join(' '));
  assert.ok(new Set(ramps.slice(0, 5)).size === 5, 'the five lamps on a shelf share a ramp');
});

test('every floor lamp exists, has a photo and gives its height', () => {
  assert.equal(new Set(FLOOR_LAMPS).size, FLOOR_LAMPS.length);
  for (const p of FLOOR_LAMPS) {
    const file = path.join(ROOT, 'content/products', `${p.slice(1).replace(/\//g, '__')}.md`);
    assert.ok(fs.existsSync(file), `${p} has no product file`);
    const body = fs.readFileSync(file, 'utf8');
    assert.match(body, /\(wix:[^)]+\)/, `${p} has no photo`);
    const inches = heightInches(body);
    assert.ok(inches > 36 && inches <= FULL_HEIGHT.floor, `${p}: height ${inches}`);
  }
});

test('standHeight: on the floor a lamp post fills the level and the 64" floor lamp stands lower', () => {
  assert.equal(standHeight(88.93, FULL_HEIGHT.floor), 100);
  assert.equal(standHeight(64, FULL_HEIGHT.floor), 86);
  assert.equal(standHeight(null, FULL_HEIGHT.floor), 90);
});
