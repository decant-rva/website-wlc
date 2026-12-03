// Run after `npm run build`.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const credits = JSON.parse(read('content/photo-credits.json'));
const photos = JSON.parse(read('content/photos.json'));

test('every credited photo is on file and listed once', () => {
  const ids = credits.flatMap((c) => c.photos.map((p) => p.id));
  assert.deepEqual(ids.filter((id) => !photos[id]), []);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(credits.every((c) => c.name.trim()));
});

test('/photo-credit shows every photo with its photographer', () => {
  const html = read('dist/photo-credit.html');
  const figs = [...html.matchAll(/<figure>(.*?)<\/figure>/gs)].map((m) => m[1]);
  const want = credits.flatMap((c) => c.photos.map((p) => [c.name, photos[p.id]]));
  assert.equal(figs.length, want.length);
  want.forEach(([name, photo], i) => {
    assert.ok(figs[i].includes(photo.fallback || photo.file), name);
    assert.ok(figs[i].includes(name.replace('&', '&amp;')), name);
  });
});
