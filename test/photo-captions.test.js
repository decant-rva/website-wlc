// The last test reads the built site: run after `npm run build`.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const figures = (html) => [...html.matchAll(/<figure class="fig">(.*?)<\/figure>/gs)].map((m) => m[1]);

test('every caption marker has text under it and a photo before it', () => {
  for (const dir of ['content/pages', 'content/posts']) {
    for (const f of fs.readdirSync(path.join(ROOT, dir))) {
      const bl = read(`${dir}/${f}`).replace(/\r/g, '').split('\n\n');
      bl.forEach((b, i) => {
        if (b !== '<!-- caption -->') return;
        assert.ok(/^[^#<!-]/.test(bl[i + 1] || ''), `${f}: ${bl[i + 1]}`);
        assert.ok(bl.slice(0, i).some((x) => /^\[?!\[/.test(x)), f);
      });
    }
  }
});

test('/drapery keeps the two credited captions with their photos and shows ten header photos in two strips', () => {
  const html = read('dist/drapery.html');
  const caps = figures(html);
  assert.equal(caps.length, 3);
  assert.match(caps[0], /a16fb7[-_]94cdc65d.*Linen &amp; Linens.*Photo: Darina K Photography/s);
  assert.match(caps[1], /a16fb7[-_]bece4150.*Mount Ida Event Barns.*Photo: Xiaoqi Li Photography/s);
  const strips = html.match(/<div class="ab-film.*?<\/div>/gs);
  assert.deepEqual(strips.map((s) => s.split('<picture>').length - 1), [5, 5]);
});

test('no photo credit is set as a heading, a paragraph or a button', () => {
  const bad = [];
  for (const f of ['drapery', 'string-lighting', ...fs.readdirSync(path.join(ROOT, 'dist/post')).filter((x) => x.endsWith('.html')).map((x) => `post/${x.slice(0, -5)}`)]) {
    const m = read(`dist/${f}.html`).match(/<(?:h3|p|a class="btn"[^>]*)>(?:<[^>]+>)*Photo(?: by)?:.{0,40}/gi);
    if (m) bad.push([f, m]);
  }
  assert.deepEqual(bad, []);
});
