// The stage builder as the page gets it: the first state the server draws, the script that
// redraws it, and the script on the quote form that reads a stage sent from the builder.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import * as M from '../src/lib/stage-model.js';
import { stageInner } from '../src/lib/stage-view.js';
import { START, stageBuilder, stageQuotePrefill } from '../src/lib/stage-builder.js';

const scripts = (html) => [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);

test('the first state is the 12 x 16 stage at 8 inches with a black skirt', () => {
  const html = stageBuilder();
  assert.equal((html.match(/data-act="cell" data-v="\d+"/g) || []).length, 24);
  assert.equal((html.match(/class="stg-c"[^>]*aria-pressed="true"/g) || []).length, 12);
  assert.match(html, /<p class="stg-size">16 x 12 ft<\/p>/);
  assert.match(html, /192 sq ft, 8 in off the floor/);
  assert.match(html, /About right for a 3-4 piece band\./);
  assert.match(html, /href="\/get-a-quote\?stage=79e780-8-black"/);
  assert.match(html, /data-act="height" data-v="8" aria-pressed="true"/);
  assert.match(html, /data-act="skirt" data-v="black" aria-pressed="true"/);
});

test('every preset is in the drop-down and in the row of buttons', () => {
  const html = stageInner(M, START);
  for (const [id, name] of M.PRESETS) {
    assert.ok(html.includes(`<option value="${id}"${id === 'band34' ? ' selected' : ''}>${name}</option>`), id);
    assert.ok(html.includes(`data-act="preset" data-v="${id}">${name}</button>`), id);
  }
  assert.match(html, /<option value="">Pick a size\.\.\.<\/option>/);
});

test('every square is a button with a name that says what a tap does', () => {
  const html = stageInner(M, START);
  assert.match(html, /data-v="0" aria-pressed="false" aria-label="Add a deck at row 1, column 1"/);
  assert.match(html, /data-v="1" aria-pressed="true" aria-label="Remove the deck at row 1, column 2"/);
  assert.match(html, /data-v="23" aria-pressed="false" aria-label="Add a deck at row 4, column 6"/);
});

test('an empty floor has no quote link, and no preset is picked in the menu', () => {
  const html = stageInner(M, { cells: M.presetCells('clear'), height: 24, skirt: 'white', preset: '' });
  assert.doesNotMatch(html, /get-a-quote/);
  assert.match(html, /Empty floor/);
  assert.match(html, /Tap a square to drop in your first deck\./);
  assert.match(html, /<option value="" selected>/);
});

test('the front view carries the width, the height and the skirt', () => {
  const html = stageInner(M, { cells: M.presetCells('big'), height: 36, skirt: 'none', preset: 'big' });
  assert.match(html, /class="stg-fv" data-skirt="none" style="--w:24;--h:36"/);
  assert.match(html, /href="\/get-a-quote\?stage=ffffff-36-none"/);
});

// A stand-in for the page: enough of the DOM for the inline scripts to run.
function fakePage(search) {
  const listeners = {};
  const root = { innerHTML: '', addEventListener: (type, fn) => { listeners[type] = fn; }, contains: () => true, querySelector: () => null };
  const details = { value: '' };
  const document = {
    getElementById: (id) => (id === 'stg' ? root : null),
    querySelector: (sel) => (sel === 'textarea[name="details"]' ? details : null),
  };
  return { ctx: { document, location: { search }, URLSearchParams }, root, listeners, details };
}
const tap = (page, act, v) => page.listeners.click({ target: { closest: () => ({ dataset: { act, v: String(v) } }) } });

test('the page script parses, and a tap redraws the builder from the same model and view', () => {
  const [src] = scripts(stageBuilder());
  const page = fakePage('');
  vm.runInNewContext(src, page.ctx);
  assert.equal(typeof page.listeners.click, 'function');
  assert.equal(typeof page.listeners.change, 'function');
  tap(page, 'cell', 0);
  assert.match(page.root.innerHTML, /data-v="0" aria-pressed="true"/);
  assert.match(page.root.innerHTML, /208 sq ft/);
  assert.match(page.root.innerHTML, /<option value="" selected>/);
  tap(page, 'preset', 'big');
  assert.match(page.root.innerHTML, /<p class="stg-size">24 x 16 ft<\/p>/);
  tap(page, 'height', 36);
  tap(page, 'skirt', 'white');
  assert.match(page.root.innerHTML, /href="\/get-a-quote\?stage=ffffff-36-white"/);
  // The drop-down does the same as the buttons, and an unknown choice changes nothing.
  page.listeners.change({ target: { closest: () => ({ value: 'runway' }) } });
  assert.match(page.root.innerHTML, /<p class="stg-size">8 x 16 ft<\/p>/);
  const before = page.root.innerHTML;
  page.listeners.change({ target: { closest: () => ({ value: '' }) } });
  tap(page, 'preset', 'nope');
  assert.equal(page.root.innerHTML, before);
});

test('the quote form script turns ?stage= into a quote item and leaves the details box alone', () => {
  const [src] = scripts(stageQuotePrefill());
  const run = (query) => { const p = fakePage(query); p.ctx.window = p.ctx; vm.runInNewContext(src, p.ctx); return p; };
  const a = run('?stage=79e780-8-black');
  assert.equal(a.details.value, '');
  assert.equal(JSON.stringify(a.ctx.qkQueue), JSON.stringify([{ id: 'stage:79e780-8-black', name: 'Stage', service: 'Staging', href: '/stages', spec: '16 x 12 ft footprint, 192 sq ft (12 squares of 4 x 4 ft), 8 in high, black skirt. Plan, back wall at the top: .####. / .####. / .####. / ......', one: true }]));
  for (const bad of ['', '?stage=', '?stage=<script>alert(1)</script>', '?stage=000000-8-black', '?other=1']) {
    const c = run(bad);
    assert.equal(c.ctx.qkQueue, undefined, bad);
    assert.equal(c.details.value, '', bad);
  }
});

test('nothing in the inline scripts can close its script tag early', () => {
  for (const html of [stageBuilder(), stageQuotePrefill()]) {
    const open = (html.match(/<script>/g) || []).length;
    const close = (html.match(/<\/script/gi) || []).length;
    assert.equal(open, 1);
    assert.equal(close, 1);
  }
});
