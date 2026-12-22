import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_ITEMS, MAX_NOTE, cleanItem, parseCart, addItem, removeItem, setQty, setNote, hasItem, countByService, groupItems, formValue } from '../src/lib/quote-cart.js';

const lamp = { id: '/product-page/remy', name: 'Remy', service: 'Decor Lighting', href: '/product-page/remy', img: '/media/a.webp', spec: '12 in tall' };
const ball = { id: '/product-page/ball', name: 'Ball', service: 'Decor', href: '/product-page/ball' };
const full = (x) => ({ id: '', name: '', service: '', href: '', img: '', spec: '', one: false, qty: 1, note: '', ...x });

test('limits', () => { assert.equal(MAX_ITEMS, 40); assert.equal(MAX_NOTE, 300); });

test('cleanItem fills every field and drops unknown ones', () => {
  assert.deepEqual(cleanItem({ ...lamp, evil: 1 }), full(lamp));
  assert.deepEqual(cleanItem({ id: 'stage:1', name: 'Stage', one: true, qty: 7 }), full({ id: 'stage:1', name: 'Stage', one: true, qty: 1 }));
});
test('cleanItem refuses things that are not items', () => {
  for (const x of [null, undefined, 1, 'x', [], {}, { id: 'a' }, { name: 'a' }, { id: '  ', name: 'a' }, { id: 'a', name: ' ' }, { id: 3, name: 'a' }, { id: 'a', name: {} }]) assert.equal(cleanItem(x), null);
});
test('cleanItem only keeps addresses on this site', () => {
  for (const bad of ['javascript:alert(1)', 'https://x.com/a', '//x.com/a', '/\\x.com', 'a/b', '/a b', '/a"b', "/a'b", '/a<b', '/\t/x.com', '/a\nb', `/${'a'.repeat(300)}`, 5]) {
    const c = cleanItem({ ...lamp, href: bad, img: bad });
    assert.equal(c.href, '', String(bad)); assert.equal(c.img, '', String(bad));
  }
  assert.equal(cleanItem({ ...lamp, href: '/product-page/aimée-lamp' }).href, '/product-page/aimée-lamp');
});
test('cleanItem trims and cuts long text, and keeps quantity between 1 and 999', () => {
  const c = cleanItem({ id: 'x'.repeat(500), name: ` ${'n'.repeat(300)} `, service: 's'.repeat(300), spec: 'p'.repeat(900), note: 'q'.repeat(900) });
  assert.equal(c.id.length, 200); assert.equal(c.name.length, 120); assert.equal(c.service.length, 80); assert.equal(c.spec.length, 300); assert.equal(c.note.length, 300);
  const q = (v) => cleanItem({ ...lamp, qty: v }).qty;
  assert.deepEqual([0, -3, 1.6, '12', 5000, NaN, null, 'abc', Infinity, undefined].map(q), [1, 1, 1, 12, 999, 1, 1, 1, 1, 1]);
});
test('a note keeps the spaces a visitor is still typing after a word', () => {
  assert.equal(cleanItem({ ...lamp, note: 'over the ' }).note, 'over the ');
  assert.equal(cleanItem({ ...lamp, note: 'a\r\nb\u0007c' }).note, 'a bc');
  assert.equal(setNote(addItem([], lamp), lamp.id, 'a\nb\tc\u0000d\u2028e')[0].note, 'a b cd e');
  assert.equal(cleanItem({ ...lamp, note: {} }).note, '');
});
test('parseCart survives anything in storage', () => {
  for (const bad of [null, undefined, '', 'x', '{', '{}', '5', 'null', '"a"', '[[[']) assert.deepEqual(parseCart(bad), []);
  assert.deepEqual(parseCart(JSON.stringify([lamp, null, 4, ball, lamp])), [full(lamp), full(ball)]);
  assert.equal(parseCart(JSON.stringify(Array.from({ length: 60 }, (_, i) => ({ id: `i${i}`, name: 'n' })))).length, 40);
});
test('add, remove and has never change the list they are given', () => {
  const a = Object.freeze([]);
  const b = Object.freeze(addItem(a, lamp));
  assert.deepEqual(b, [full(lamp)]);
  const c = Object.freeze(addItem(b, ball));
  assert.deepEqual(c.map((x) => x.name), ['Remy', 'Ball']);
  assert.equal(hasItem(c, ball.id), true); assert.equal(hasItem(c, 'zzz'), false); assert.equal(hasItem(a, ball.id), false);
  assert.deepEqual(removeItem(c, lamp.id), [full(ball)]);
  assert.deepEqual(removeItem(c, 'zzz'), c);
});
test('adding an item that is already there keeps its quantity and note and its place, and refreshes the rest', () => {
  const list = addItem(setNote(setQty(addItem([], lamp), lamp.id, 4), lamp.id, 'bar'), ball);
  const again = addItem(list, { ...lamp, spec: 'new spec' });
  assert.deepEqual(again, [full({ ...lamp, spec: 'new spec', qty: 4, note: 'bar' }), full(ball)]);
});
test('a bad item or a full list adds nothing', () => {
  assert.deepEqual(addItem([full(lamp)], { id: '' }), [full(lamp)]);
  const many = Array.from({ length: 40 }, (_, i) => full({ id: `i${i}`, name: 'n' }));
  assert.equal(addItem(many, lamp).length, 40);
  assert.equal(hasItem(addItem(many, lamp), lamp.id), false);
  assert.equal(addItem(many, { id: 'i3', name: 'renamed' })[3].name, 'renamed');
});
test('setQty and setNote clean what they are given', () => {
  const l = addItem(addItem([], lamp), ball);
  assert.deepEqual(setQty(l, ball.id, 3).map((x) => x.qty), [1, 3]);
  assert.deepEqual(setQty(l, ball.id, -1).map((x) => x.qty), [1, 1]);
  assert.equal(setNote(l, lamp.id, 'z'.repeat(400))[0].note.length, 300);
  assert.deepEqual(setQty(l, 'zzz', 3), l);
  assert.equal(setQty(addItem([], { ...lamp, one: true }), lamp.id, 9)[0].qty, 1);
});
test('countByService counts items, not quantities, and is safe for odd names', () => {
  const l = setQty(addItem(addItem(addItem([], lamp), ball), { id: 'x', name: 'X', service: 'Decor' }), ball.id, 9);
  const c = countByService(l);
  assert.equal(c.get('Decor'), 2); assert.equal(c.get('Decor Lighting'), 1); assert.equal(c.get('Video'), undefined);
  assert.equal(countByService([full({ id: 'p', name: 'p', service: 'constructor' })]).get('constructor'), 1);
});
test('groupItems follows the order of the tiles, then anything else in the order it was added', () => {
  const l = [full({ id: 's', name: 'S', service: 'Stages' }), full({ id: 'b', name: 'B', service: 'Decor' }), full({ id: 'c', name: 'C', service: 'Chandeliers' }), full({ id: 'd', name: 'D', service: 'Decor' }), full({ id: 'n', name: 'N' })];
  assert.deepEqual(groupItems(l, ['Chandeliers', 'Decor', 'Video']).map((g) => [g.service, g.items.map((x) => x.id)]), [['Chandeliers', ['c']], ['Decor', ['b', 'd']], ['Stages', ['s']], ['', ['n']]]);
  assert.deepEqual(groupItems([], ['Decor']), []);
});
test('formValue is what the form sends: no picture, trimmed notes, empty string for an empty cart', () => {
  assert.equal(formValue([]), '');
  assert.deepEqual(JSON.parse(formValue(setNote(addItem([], lamp), lamp.id, ' by the bar '))), [{ id: lamp.id, name: 'Remy', service: 'Decor Lighting', href: lamp.href, spec: '12 in tall', qty: 1, note: 'by the bar' }]);
});

test('a stage saved under its old name moves to the Stages tile', () => {
  assert.equal(cleanItem({ id: 's', name: 'Stage', service: 'Staging' }).service, 'Stages');
});
