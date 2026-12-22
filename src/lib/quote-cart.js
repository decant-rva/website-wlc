// The visitor's quote cart: the list of items they picked around the site, kept in localStorage
// until they send the quote form. Pure functions, so the page script (src/scripts/quote-cart.js)
// and the tests share them. Every function returns a new list.
// Drafted by Glow (glow-autofix), reviewed and finished by hand.
// An item: { id, name, service, href, img, spec, one, qty, note }. `service` is the name of a tile
// on the quote form, or a group with no tile (Package looks). `one` marks things that have no quantity.
export const MAX_ITEMS = 40;
export const MAX_NOTE = 300;

const FIELDS = [
  'id',
  'name',
  'service',
  'href',
  'img',
  'spec',
  'one',
  'qty',
  'note',
];
const STR_FIELDS = ['id', 'name', 'service', 'href', 'img', 'spec'];
const MAX_LEN = { id: 200, name: 120, service: 80, href: 256, img: 256, spec: 300 };

function trimText(v) {
  return typeof v === 'string' ? v.trim() : '';
}

function clampQty(n) {
  if (!Number.isFinite(n)) return 1;
  if (n < 1) return 1;
  if (n > 999) return 999;
  return Math.floor(n);
}

// A path on this site. Tabs and line breaks are refused too: browsers drop them, so "/<tab>/x.com"
// would be read as another site's address.
function isSafeHref(h) {
  return h.length <= MAX_LEN.href && h.startsWith('/') && !h.includes('//') && !/[\s\\<>"'\u0000-\u001f\u007f]/.test(h);
}

// A note stays on one line. Spaces at the end are kept: the visitor may still be typing.
function cleanNote(v) {
  return (typeof v === 'string' ? v : '').replace(/\r\n|[\n\r\t\u0085\u2028\u2029]/g, ' ').replace(/[\u0000-\u001f\u007f]/g, '').slice(0, MAX_NOTE);
}

export function cleanItem(x) {
  if (!x || typeof x !== 'object') return null;
  if (typeof x.id !== 'string' || typeof x.name !== 'string') return null;
  if (trimText(x.id) === '' || trimText(x.name) === '') return null;

  const out = {};

  for (const k of FIELDS) {
    if (k === 'qty') {
      out.qty = clampQty(Number(x.qty));
    } else if (k === 'one') {
      out.one = !!x.one;
    } else if (k === 'note') {
      out.note = cleanNote(x.note);
    } else {
      out[k] = trimText(x[k] ?? '');
    }
  }

  // Lists saved before 3 December 2026 have stages under their old name.
  if (out.service === 'Staging') out.service = 'Stages';
  if (out.one) out.qty = 1;

  if (!isSafeHref(out.href)) out.href = '';
  if (!isSafeHref(out.img)) out.img = '';

  for (const k of STR_FIELDS) {
    if (out[k].length > MAX_LEN[k]) out[k] = out[k].slice(0, MAX_LEN[k]);
  }

  return out;
}

export function parseCart(raw) {
  if (raw == null || typeof raw !== 'string') return [];
  let list;
  try {
    list = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(list)) return [];
  const seen = new Map();
  const result = [];
  for (const item of list) {
    const clean = cleanItem(item);
    if (!clean) continue;
    if (seen.has(clean.id)) continue;
    seen.set(clean.id, true);
    result.push(clean);
    if (result.length >= MAX_ITEMS) break;
  }
  return result;
}

export function addItem(list, item) {
  const clean = cleanItem(item);
  if (!clean) return list;
  const idx = list.findIndex((x) => x.id === clean.id);
  if (idx !== -1) {
    const existing = list[idx];
    const updated = {
      ...existing,
      ...clean,
      qty: existing.qty,
      note: existing.note,
    };
    return [...list.slice(0, idx), updated, ...list.slice(idx + 1)];
  }
  if (list.length >= MAX_ITEMS) return list;
  return [...list, clean];
}

export function removeItem(list, id) {
  const idx = list.findIndex((x) => x.id === id);
  if (idx === -1) return list;
  return [...list.slice(0, idx), ...list.slice(idx + 1)];
}

export function setQty(list, id, qty) {
  const n = clampQty(Number(qty));
  const idx = list.findIndex((x) => x.id === id);
  if (idx === -1) return list;
  const existing = list[idx];
  const updated = { ...existing, qty: existing.one ? 1 : n };
  return [...list.slice(0, idx), updated, ...list.slice(idx + 1)];
}

export function setNote(list, id, note) {
  const idx = list.findIndex((x) => x.id === id);
  if (idx === -1) return list;
  const updated = { ...list[idx], note: cleanNote(note) };
  return [...list.slice(0, idx), updated, ...list.slice(idx + 1)];
}

export function hasItem(list, id) {
  return list.some((x) => x.id === id);
}

export function countByService(list) {
  const map = new Map();
  for (const item of list) {
    const s = item.service ?? '';
    map.set(s, (map.get(s) || 0) + 1);
  }
  return map;
}

export function groupItems(list, order) {
  const groups = new Map();
  for (const service of order) {
    groups.set(service, { service, items: [] });
  }
  for (const item of list) {
    const s = item.service ?? '';
    let g = groups.get(s);
    if (!g) {
      g = { service: s, items: [] };
      groups.set(s, g);
    }
    g.items.push(item);
  }
  const result = [];
  for (const service of order) {
    const g = groups.get(service);
    if (g && g.items.length) result.push(g);
  }
  for (const [service, g] of groups) {
    if (!order.includes(service) && g.items.length) result.push(g);
  }
  return result;
}

export function formValue(list) {
  if (!list || list.length === 0) return '';
  const items = list.map((item) => {
    const obj = {
      id: item.id,
      name: item.name,
      service: item.service,
      href: item.href,
      spec: item.spec,
      qty: item.qty,
      note: item.note.trim(),
    };
    for (const k of Object.keys(obj)) {
      if (obj[k] === '') delete obj[k];
    }
    return obj;
  });
  return JSON.stringify(items);
}
