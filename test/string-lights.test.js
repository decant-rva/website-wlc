import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GROUPS, STYLES, strand, stringLights } from '../src/lib/string-lights.js';

const count = (html, re) => (html.match(re) || []).length;
// Lights on a strand: each one has a halo, except Spanish moss (a halo for every other light).
const lamps = (style, w) => count(strand(style, w).html.split('</defs>')[1], /<use /g);

test('every string light in the catalog has a strand, in a group', () => {
  assert.equal(STYLES.length, 12);
  assert.equal(new Set(STYLES).size, 12);
  assert.deepEqual(GROUPS[0].items.map((x) => x[1]), ['White', 'Black', 'RGB']);
  const catalog = fs.readFileSync(new URL('../content/pages/catalog__string-lighting-catalog.md', import.meta.url), 'utf8');
  const listed = [...catalog.matchAll(/\]\((\/product-page\/[^)]+)\)/g)].map((m) => m[1]);
  assert.deepEqual(GROUPS.flatMap((g) => g.items.map((x) => x[2])).sort(), listed.sort());
  for (const s of STYLES) {
    const r = strand(s, 1440);
    assert.equal(r.w, 1440);
    assert.ok(r.h > 40, `${s} has a height`);
    assert.ok(r.html.includes('<defs>'));
  }
});

test('the wire runs from the left edge to the right edge at every width', () => {
  for (const s of STYLES.filter((x) => x !== 'moss')) {
    for (const w of [320, 375, 768, 1440, 2560, 3840]) {
      const { html } = strand(s, w);
      const m = html.match(/<path d="M0 ([\d.]+)Q([\d.]+) ([\d.]+) (\d+) ([\d.]+)"/);
      assert.ok(m, `${s} at ${w} has a wire`);
      assert.equal(Number(m[4]), w, 'ends at the right edge');
      assert.equal(m[1], m[5], 'both ends at the same height');
      assert.ok(Number(m[3]) > Number(m[1]), 'sags in the middle');
    }
  }
  // The moss garland is a wavy line of short pieces: it starts at the left edge and ends at the right.
  for (const w of [320, 1440, 2560]) {
    const m = strand('moss', w).html.match(/<path d="M0 [\d.]+(?:L[\d.]+ [\d.]+)*L(\d+) [\d.]+" fill="none"/);
    assert.equal(Number(m?.[1]), w);
  }
});

test('a wider page gets more lights, not bigger ones', () => {
  for (const s of STYLES) {
    const a = lamps(s, 375);
    const b = lamps(s, 1440);
    const c = lamps(s, 2880);
    assert.ok(a >= 3 && a < b && b < c, `${s}: ${a} < ${b} < ${c}`);
    // Spacing stays within a fifth of the same figure.
    assert.ok(Math.abs(1440 / b - 2880 / c) < (1440 / b) * 0.2);
  }
});

test('every light is inside the drawing', () => {
  for (const s of STYLES) {
    for (const w of [320, 1440, 2560]) {
      const { html, h } = strand(s, w);
      const body = html.slice(html.indexOf('</defs>'));
      for (const m of body.matchAll(/<use [^>]*x="([\d.-]+)" y="([\d.-]+)"/g)) {
        assert.ok(Number(m[1]) >= 0 && Number(m[1]) <= w, `${s} x`);
        assert.ok(Number(m[2]) >= 0 && Number(m[2]) <= h, `${s} y`);
      }
    }
  }
});

test('colours: RGB and festoon strands mix colours, the rest are one colour', () => {
  const halos = (s) => new Set([...strand(s, 1440).html.split('</defs>')[1].matchAll(/fill="url\(#[\w-]+-h(\d)\)"/g)].map((m) => m[1])).size;
  assert.ok(halos('edison-rgb') >= 4);
  assert.ok(halos('festoon') >= 4);
  for (const s of STYLES.filter((x) => x !== 'edison-rgb' && x !== 'festoon')) assert.equal(halos(s), 1, s);
  // White and black versions differ only in the cord and sockets.
  assert.notEqual(strand('edison-white', 900).html, strand('edison-black', 900).html);
  assert.equal(lamps('edison-white', 900), lamps('edison-black', 900));
});

test('the same width draws the same strand, and odd input is safe', () => {
  assert.deepEqual(strand('twinkle-white', 900), strand('twinkle-white', 900));
  assert.equal(strand('globe-black', 0).w, 280);
  assert.equal(strand('globe-black', 'x').w, 280);
  assert.deepEqual(strand('nope', 500), { w: 500, h: 0, html: '' });
});

test('strand() runs on its own in the page', () => {
  const alone = new Function(`${strand.toString()};return strand`)();
  for (const s of STYLES) assert.deepEqual(alone(s, 700), strand(s, 700));
});

test('the section: a heading per group, small labels only where a group has options', () => {
  const pages = new Set(GROUPS.flatMap((g) => g.items.map((x) => x[2])));
  const html = stringLights(pages);
  assert.equal(count(html, /<svg class="sl-s"/g), 12);
  assert.equal(count(html, /<h2>/g), GROUPS.length);
  assert.equal(count(html, /<div class="sl-o">/g), 8);
  assert.ok(html.includes('<h2>Edison Bistro</h2><div class="sl-o"><span class="sl-n"><a href="/product-page/drop-down-edison-bistro-white">White</a></span></div>'));
  assert.ok(html.includes('<h2><a href="/product-page/rgb-festoons">RGB Festoons</a></h2><svg'));
  assert.equal(count(html, /role="img" aria-label="A strand of /g), 12);
  assert.ok(!/<\/script>[\s\S]*<\/script>/.test(html), 'one script, and nothing inside it closes the tag early');
  // A product page that is gone is named but not linked.
  assert.ok(stringLights(new Set()).includes('<h2>RGB Festoons</h2>'));
  assert.ok(!stringLights().includes('<a '));
});

test('the catalog page has every light with a + and real pictures; the service page has none of them', () => {
  const read = (f) => fs.readFileSync(new URL(`../dist/${f}.html`, import.meta.url), 'utf8');
  const html = read('catalog/string-lighting-catalog');
  assert.equal(count(html, /<svg class="sl-s"/g), 12);
  assert.equal(count(html, /class="qk-add qk-mini"/g), 13);
  assert.equal(count(html, /class="sl-see"/g), 13);
  for (const [, id] of html.matchAll(/aria-controls="(sl-p-[^"]+)"/g)) assert.match(html, new RegExp(`id="${id}"><div class="sl-clip"><div class="sl-strip"><figure><`));
  assert.ok(!read('string-lighting').includes('class="sl-s"'));
});
