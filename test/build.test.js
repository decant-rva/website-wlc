// Run after `npm run build`:  node --test
// Checks on the built pages themselves.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const DIST = path.resolve(import.meta.dirname, '..', 'dist');
const photos = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '..', 'content/photos.json'), 'utf8'));
const ours = new Set(Object.values(photos).map((p) => p.fallback));
const pages = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.html')) pages.push([path.relative(DIST, p), fs.readFileSync(p, 'utf8')]);
  }
})(DIST);

test('no built page refers to the previous host', () => {
  // The previous host's photos stop working when that account ends. Markdown names photos
  // as wix:<id>, an ID scheme only; it must never reach the HTML as a URL.
  const hits = pages.filter(([, html]) => /wixstatic\.com|wix\.com\/|wixsite\.com/i.test(html)).map(([f]) => f);
  assert.deepEqual(hits, []);
});

test('share and structured-data images are our own photo files', () => {
  let og = 0;
  for (const [f, html] of pages) {
    const m = html.match(/<meta property="og:image" content="([^"]+)">/);
    if (m) {
      og += 1;
      assert.match(m[1], /^https:\/\/www\.weddinglightingco\.com\/media\//, f);
      assert.ok(ours.has(m[1].split('/media/')[1]), `${f}: ${m[1]} is not a size we generate`);
      assert.match(html, /<meta property="og:image:width" content="\d+">/, f);
    }
    for (const s of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      const block = JSON.parse(s[1]);
      if (!block.image) continue;
      const url = String(block.image);
      // A generated photo size, or a file the build itself serves (the logo).
      const ok = url.startsWith('https://www.weddinglightingco.com/') && (ours.has(url.split('/media/')[1])
        || (url.includes('/img/') && fs.existsSync(path.join(DIST, url.replace('https://www.weddinglightingco.com/', '')))));
      assert.ok(ok, `${f}: ${url}`);
    }
  }
  assert.ok(og > 200, `only ${og} pages have a share image`);
});

test('the LED Lighting catalog hangs every light in its list on the truss', () => {
  const html = pages.find(([f]) => f === 'led-lighting-catalog.html')?.[1];
  assert.ok(html, 'led-lighting-catalog.html was not built');
  const list = fs.readFileSync(path.resolve(import.meta.dirname, '..', 'content/pages/led-lighting-catalog.md'), 'utf8').split(/\r?\n/).filter((l) => l.startsWith('- '));
  const linked = list.map((l) => l.match(/\]\((\/product-page\/[^)]+)\)$/)?.[1]).filter(Boolean);
  assert.ok(list.length >= 3 && linked.length >= 3);
  assert.equal((html.match(/class="ltr-lamp"/g) || []).length, list.length);
  // every light with a product page links to it, exactly once, and only those
  const hrefs = [...html.matchAll(/<div class="ltr-pg ltr-b">.*?<\/div>/g)].flatMap((m) => [...m[0].matchAll(/href="([^"]+)"/g)].map((x) => x[1]));
  assert.deepEqual(hrefs, linked);
  // every light has a photo, and each photo the page names in /img/led is in the build
  assert.equal((html.match(/<button class="ltr-lamp"[^>]*>(?:<span[^>]*><\/span>)+<(?:picture|img)/g) || []).length, list.length);
  for (const m of html.matchAll(/src="\/(img\/led\/[^"]+)"/g)) assert.ok(fs.existsSync(path.join(DIST, m[1])), m[1]);
  // each light is a button with a name, and starts unpressed
  assert.equal((html.match(/<button class="ltr-lamp" type="button" aria-pressed="false" aria-label="[^"]+"/g) || []).length, list.length);
});

test('the pruned stylesheet keeps the rules the LED catalog script switches on', () => {
  const dir = path.join(DIST, '_astro');
  const css = fs.readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  for (const needle of ['@property --ltr-lv', '.ltr-on', '.ltr-js .ltr-b']) assert.ok(css.includes(needle), needle);
});
