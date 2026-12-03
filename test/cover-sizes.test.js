import test from 'node:test';
import assert from 'node:assert/strict';
import { coverVw, photos } from '../src/lib/photos.js';

test('a landscape photo cropped into a tall box asks for more than the box width', () => {
  photos.wide = { width: 2000, height: 1000 };
  photos.tall = { width: 600, height: 1200 };
  assert.equal(coverVw('wide', 25, 3 / 4), '67vw');
  assert.equal(coverVw('wide', 50, 2 / 3), '150vw');
  assert.equal(coverVw('tall', 25, 3 / 4), '25vw', 'a photo narrower than the box is only as wide as the box');
  assert.equal(coverVw('missing', 25, 3 / 4), '25vw');
  delete photos.wide;
  delete photos.tall;
});
