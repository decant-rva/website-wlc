// Run after `npm run build`.
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { NOT_OFFERED, productService, addButton, dimensions } from '../src/lib/quote-services.js';
import { CATALOGS, catalogFor } from '../src/lib/quote-catalogs.js';
import { SERVICE_ICONS } from '../src/lib/service-icons.js';

const DIST = path.resolve(import.meta.dirname, '..', 'dist');
const read = (f) => fs.readFileSync(path.join(DIST, f), 'utf8');
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const tiles = [...read('get-a-quote.html').matchAll(/name="services" value="([^"]*)"/g)].map((m) => unesc(m[1]));
const buttons = (html) => [...html.matchAll(/data-qk="([^"]*)"/g)].map((m) => JSON.parse(unesc(m[1])));
const content = (dir) => fs.readdirSync(path.resolve('content', dir)).map((f) => fs.readFileSync(path.resolve('content', dir, f), 'utf8'));
const field = (t, k) => JSON.parse((t.match(new RegExp(`^${k}: (.*)$`, 'm')) || [, 'null'])[1].trim());
const entries = new Map(content('pages').map((t) => [field(t, 'path'), { data: { items: field(t, 'items') || [] } }]));

test('every service tile has a drawn icon, and every icon a tile', () => {
  assert.equal(tiles.length, 14);
  assert.deepEqual([...SERVICE_ICONS].sort(), [...tiles].sort());
  assert.equal((read('get-a-quote.html').match(/<svg class="si"/g) || []).length, 14);
});
test('every product we offer belongs to a tile, or to Staging', () => {
  const groups = new Set([...tiles, 'Staging']);
  const bad = content('products').map((t) => field(t, 'path')).filter((p) => !NOT_OFFERED.has(p) && !groups.has(productService(p, entries)));
  assert.deepEqual(bad, []);
  for (const p of NOT_OFFERED) assert.equal(productService(p, entries), '');
});
test('every product page has its button, and the ones not offered have none', () => {
  for (const t of content('products')) {
    const p = field(t, 'path');
    const b = buttons(read(`${p.slice(1)}.html`));
    if (NOT_OFFERED.has(p)) { assert.equal(b.length, 0, p); continue; }
    assert.equal(b.length, 1, p);
    assert.equal(b[0].id, p);
    assert.ok(b[0].name, p);
  }
});
test('every add button in the build names a tile or a known group, and its picture is in the photo list', () => {
  const groups = new Set([...tiles, 'Staging', 'Package looks']);
  const media = new Set([...fs.readFileSync('content/photos.json', 'utf8').matchAll(/"([^"]+\.(?:webp|jpe?g|png|avif|gif|svg))"/g)].map((m) => m[1]));
  let n = 0;
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
    const p = path.join(d, e.name);
    if (e.isDirectory()) return walk(p);
    if (!p.endsWith('.html')) return undefined;
    for (const x of buttons(fs.readFileSync(p, 'utf8'))) {
      n += 1;
      assert.ok(groups.has(x.service), `${p}: ${x.service}`);
      if (x.img?.startsWith('/media/')) assert.ok(media.has(x.img.slice(7)), x.img);
      else if (x.img) assert.ok(fs.existsSync(path.join(DIST, x.img)), x.img);
    }
    return undefined;
  });
  walk(DIST);
  assert.ok(n > 250, `${n} buttons`);
});
test('the quote form has the item list and its hidden field; the stylesheet keeps the classes the script adds', () => {
  const html = read('get-a-quote.html');
  assert.match(html, /<section class="qk-box" id="my-items"[^>]* hidden>/);
  assert.match(html, /<input type="hidden" name="items">/);
  const dir = path.join(DIST, '_astro');
  const css = fs.readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('');
  for (const c of ['.qk-hot', '.qk-dim', '.qk-cart', '.qk-toast', '.qk-cur', '.qk-open .qk-tab', '.qk-js .qk-add', '@keyframes qk-glow']) assert.ok(css.includes(c), c);
});
test('every group in the item list has a catalog page, and the page is in the build', () => {
  assert.deepEqual(Object.keys(CATALOGS).sort(), [...tiles, 'Staging', 'Package looks'].sort());
  for (const p of [...Object.values(CATALOGS), catalogFor('constructor'), catalogFor('')]) assert.ok(fs.existsSync(path.join(DIST, `${p.slice(1)}.html`)), p);
});
test('names and sizes are escaped, and an item with no service gets no button', () => {
  assert.equal(addButton({ id: 'a', name: 'b', service: '' }), '');
  assert.doesNotMatch(addButton({ id: 'a', name: '"><img>', service: 'Decor' }), /<img>/);
  assert.equal(dimensions('x\r\n\r\n- Dimensions 32"W x 37"H Weight (lbs) 19.31 Bulbs 15 x E12\r\n'), '32"W x 37"H');
  assert.equal(dimensions('- Dimensions 3 ft'), '3 ft');
  assert.equal(dimensions('none'), '');
});
