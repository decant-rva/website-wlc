// The items a visitor picked, sent with the quote form as JSON (the hidden `items` field). Nothing in
// it is trusted: every field is cleaned here, and a list that cannot be read counts as empty, because
// a bad item list must never cost us the request. Drafted by Glow (glow-autofix), finished by hand.

const HREF_RE = /^\/[^\u0000-\u001f\u007f\u0085\u2028\u2029"'>\\\s]*$/;
const MAX_HREF_LEN = 256;

// Trim, collapse whitespace, strip control chars, and cut to maxLen.
function cleanStr(v, maxLen) {
  if (typeof v !== 'string') return '';
  let s = v;
  s = s.replace(/[\u0000-\u001f\u007f\u0085\u2028\u2029]/g, ' ');
  s = s.replace(/\s+/g, ' ');
  s = s.trim();
  if (s.length > maxLen) s = s.slice(0, maxLen);
  return s;
}

// Quantity must be an integer 1 to 999. Non‑numeric values default to 1.
function cleanQty(v) {
  if (v == null || typeof v === 'boolean') return 1;
  if (typeof v === 'number') {
    const n = Math.floor(v) || 1;
    if (n < 1) return 1;
    if (n > 999) return 999;
    return n;
  }
  if (typeof v === 'string') {
    const n = Number(v);
    if (!Number.isFinite(n)) return 1;
    const i = Math.floor(n);
    if (i < 1) return 1;
    if (i > 999) return 999;
    return i;
  }
  return 1;
}

// Only allow relative paths that look like a site address.
function cleanHref(v) {
  if (v == null || typeof v !== 'string') return '';
  if (v.length > MAX_HREF_LEN) return '';
  if (v.startsWith('//')) return '';
  if (!HREF_RE.test(v)) return '';
  return v;
}

// Parse a JSON string of items, sanitising each field.
export function parseItems(raw) {
  if (raw == null || typeof raw !== 'string') return [];
  let list;
  try {
    list = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(list)) return [];

  const result = [];
  const limit = Math.min(list.length, 40);
  for (let i = 0; i < limit; i++) {
    const item = list[i];
    if (item == null || typeof item !== 'object' || Array.isArray(item)) continue;

    const rawName = item.name;
    if (typeof rawName !== 'string') continue;
    const name = cleanStr(rawName, 120);
    if (name === '') continue;

    const service = cleanStr(item.service, 80);
    const spec = cleanStr(item.spec, 300);
    const note = cleanStr(item.note, 300);
    const href = cleanHref(item.href);
    const qty = cleanQty(item.qty);

    result.push({ name, service, href, spec, qty, note });
  }
  return result;
}

// The items in a saved request's `items` column. Rows from before the column existed have none.
export const storedItems = (raw) => parseItems(raw);

// Format a single item as a plain-text line.
export function itemLine(item) {
  if (item == null || typeof item !== 'object') return '';
  const qty = item.qty ?? 1;
  const name = item.name ?? '';
  const service = item.service ?? '';
  const spec = item.spec ?? '';
  const note = item.note ?? '';

  let line = `${qty} x ${name}`;
  if (service) line += ` (${service})`;
  if (spec) line += `, ${spec}`;
  if (note) line += `. Note: ${note}`;
  return line;
}

// Join multiple item lines with newlines.
export function itemsText(items) {
  if (!Array.isArray(items) || items.length === 0) return '';
  return items.map(itemLine).join('\n');
}
