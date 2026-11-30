// The "Which screen?" chooser on /catalog/event-wedding-band-video.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SCREENS, QUESTIONS, START, pickScreen } from '../src/lib/which-screen.js';

const values = (field) => QUESTIONS.find((q) => q[0] === field)[2].map((a) => a[0]);

test('every set of answers lands on a screen the page knows, with a reason and an aside', () => {
  let n = 0;
  for (const place of values('place')) {
    for (const light of values('light')) {
      for (const crowd of values('crowd')) {
        const r = pickScreen(place, light, crowd);
        assert.ok(SCREENS[r.pick], `${place}/${light}/${crowd} gave ${r.pick}`);
        assert.ok(r.why.length > 20);
        assert.ok(r.also.length > 5);
        n++;
      }
    }
  }
  assert.equal(n, 12);
});

test('outside is always the video wall, whatever the light or the crowd', () => {
  for (const light of values('light')) {
    for (const crowd of values('crowd')) assert.equal(pickScreen('out', light, crowd).pick, 'wall');
  }
  assert.match(pickScreen('out', 'day', 'full').why, /direct sunlight/);
});

test('inside: a few tables get a TV, a full room a projector', () => {
  assert.equal(pickScreen('in', 'day', 'few').pick, 'tv');
  assert.equal(pickScreen('in', 'dark', 'few').pick, 'tv');
  assert.equal(pickScreen('in', 'day', 'full').pick, 'proj');
  assert.equal(pickScreen('in', 'dark', 'full').pick, 'proj');
});

test('inside with a big crowd: the wall in daylight, a projector after dark', () => {
  assert.equal(pickScreen('in', 'day', 'big').pick, 'wall');
  assert.equal(pickScreen('in', 'dark', 'big').pick, 'proj');
});

test('the projector aside changes with the light', () => {
  assert.notEqual(pickScreen('in', 'day', 'full').also, pickScreen('in', 'dark', 'full').also);
});

test('an answer it does not know counts as the starting one', () => {
  assert.deepEqual(pickScreen(undefined, undefined, undefined), pickScreen(START.place, START.light, START.crowd));
  assert.deepEqual(pickScreen('in', 'day', 'nonsense'), pickScreen('in', 'day', 'full'));
});

test('the starting answers are ones the questions offer', () => {
  for (const [field] of QUESTIONS) assert.ok(values(field).includes(START[field]), field);
});

test('pickScreen works from its source alone, as the page inlines it', () => {
  const copy = new Function(`return (${pickScreen.toString()})`)();
  assert.deepEqual(copy('in', 'dark', 'big'), pickScreen('in', 'dark', 'big'));
  assert.deepEqual(copy('out', 'day', 'few'), pickScreen('out', 'day', 'few'));
});

test('no copy uses an em-dash', () => {
  for (const place of values('place')) {
    for (const light of values('light')) {
      for (const crowd of values('crowd')) {
        const r = pickScreen(place, light, crowd);
        assert.doesNotMatch(r.why + r.also, /—/);
      }
    }
  }
});
