import test from 'node:test';
import assert from 'node:assert/strict';
import { parseItems, storedItems, itemLine, itemsText } from '../server/lib/quote-items.js';

const raw = (x) => JSON.stringify(x);
const lamp = { name: 'Remy', service: 'Decor Lighting', href: '/product-page/remy', spec: '12 in tall', qty: 2, note: 'by the bar' };

test('parseItems keeps exactly these six fields', () => {
  assert.deepEqual(parseItems(raw([{ ...lamp, id: 'x', img: 'y', evil: 1 }])), [lamp]);
  assert.deepEqual(parseItems(raw([{ name: 'A' }])), [{ name: 'A', service: '', href: '', spec: '', qty: 1, note: '' }]);
});
test('parseItems never throws, whatever is sent', () => {
  for (const bad of [null, undefined, '', 'x', '{', '{}', '5', 'null', '[[[', 7, {}, [], ['[]'], true, '[null,1,"a",[],{},{"name":5},{"name":"  "}]']) assert.deepEqual(parseItems(bad), [], String(bad));
});
test('every field is one line, without control characters, and cut to length', () => {
  const [x] = parseItems(raw([{ name: `  A\r\nEmail: evil@example.com\u2028x\u0007  b ${'n'.repeat(300)}`, service: 's\n'.repeat(200), spec: 'p'.repeat(900), note: `line\nName: me\u0085${'q'.repeat(900)}` }]));
  for (const k of ['name', 'service', 'spec', 'note']) assert.doesNotMatch(x[k], /[\u0000-\u001f\u007f\u0085\u2028\u2029]/, k);
  assert.ok(x.name.startsWith('A Email: evil@example.com x b n'));
  assert.deepEqual([x.name.length, x.spec.length, x.note.length], [120, 300, 300]);
  assert.ok(x.service.length <= 80);
});
test('quantity is a whole number from 1 to 999', () => {
  const q = (v) => parseItems(raw([{ name: 'A', qty: v }]))[0].qty;
  assert.deepEqual([0, -2, 2.9, '12', 5000, 'abc', null, true, [4], {}].map(q), [1, 1, 2, 12, 999, 1, 1, 1, 1, 1]);
});
test('only an address on this site is kept as a link', () => {
  const h = (v) => parseItems(raw([{ name: 'A', href: v }]))[0].href;
  for (const bad of ['javascript:alert(1)', 'https://x.com', '//x.com', '/\t/x.com', '/\\x.com', '/a b', '/a"b', "/a'", '/a<b>', 'a', 4, `/${'a'.repeat(400)}`]) assert.equal(h(bad), '', String(bad));
  assert.equal(h('/product-page/aimée-lamp'), '/product-page/aimée-lamp');
  assert.equal(h('/stages'), '/stages');
});
test('at most 40 items', () => {
  assert.equal(parseItems(raw(Array.from({ length: 90 }, () => ({ name: 'A' })))).length, 40);
});
test('storedItems reads the database column back, and an old row has none', () => {
  assert.deepEqual(storedItems(raw([lamp])), [lamp]);
  assert.deepEqual(storedItems('[null,3,{"name":"A","spec":{},"qty":1e999}]'), [{ name: 'A', service: '', href: '', spec: '', qty: 999, note: '' }]);
  for (const v of ['', undefined, null, 'nope']) assert.deepEqual(storedItems(v), []);
});
test('itemLine and itemsText', () => {
  assert.equal(itemLine(lamp), '2 x Remy (Decor Lighting), 12 in tall. Note: by the bar');
  assert.equal(itemLine({ name: 'Ball', service: 'Decor', href: '', spec: '', qty: 1, note: '' }), '1 x Ball (Decor)');
  assert.equal(itemLine({ name: 'Ball', service: '', href: '', spec: '', qty: 1, note: 'x' }), '1 x Ball. Note: x');
  assert.equal(itemsText([]), '');
  assert.equal(itemsText([lamp, { name: 'Ball', service: 'Decor', href: '', spec: '', qty: 1, note: '' }]), '2 x Remy (Decor Lighting), 12 in tall. Note: by the bar\n1 x Ball (Decor)');
});
