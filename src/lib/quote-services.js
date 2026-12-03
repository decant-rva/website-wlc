// Which service tile on the quote form each catalog product belongs to, and the "Add to my quote"
// buttons (src/scripts/quote-cart.js makes them work; without scripting they are not shown).
// Product groups: 3 December 2026, from the store categories and product copy, not yet confirmed by the owner.
import fs from 'node:fs';
import path from 'node:path';
import { photos } from './photos.js';

// The same as esc in html.js, which the tests cannot load outside the build.
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const BY_CATEGORY = [
  ['chandeliers', 'Chandeliers'], ['string-lighting', 'String Lighting'], ['silk-florals', 'Silk Florals & Trees'],
  ['drape-walls', 'Drapes'], ['drape-canopies', 'Drapes'], ['special-effects', 'Special Effects'], ['video', 'Video'],
  ['staging', 'Staging'], ['table-decor', 'Decor Lighting'], ['hanging-decor', 'Decor'], ['standing-decor', 'Decor Lighting'],
];
// LED lights split over several services, and the few products whose category does not say it.
const BY_PRODUCT = {
  'customizable-arch-structure': 'Decor', 'led-dance-floor': 'LED Dance Floor',
  'katherine-black': 'Chandeliers', 'katherine-gold': 'Chandeliers', 'townsend-black': 'Chandeliers', 'townsend-gold': 'Chandeliers',
  'astera-ax3': 'Uplighting', 'astera-ax5': 'Uplighting', 'hex-cruz-wireless-uplight-bar': 'Uplighting', 'chauvet-colorband-rgb-led-batton': 'Uplighting', 'chauvet-colordash-12-ip': 'Uplighting',
  'ezpin-zoom': 'Pin Spots', 'flex-wireless-pin-wash': 'Pin Spots', 'flex-fuel-wireless-pin-spot': 'Pin Spots', 'led-spotlight': 'Pin Spots',
  'led-leko': 'Gobos',
  'chauvet-rogue-r2x': 'Dance Floor Lighting', 'chauvet-intimidator-375z': 'Dance Floor Lighting', 'intimidator-375z-spot': 'Dance Floor Lighting', 'adj-jolt': 'Dance Floor Lighting', 'kinetic-light': 'Dance Floor Lighting',
  'astera-titan-tube': 'Decor Lighting', 'rgb-wireless-led-lighting-pucks': 'Decor Lighting', 'rgb-led-flowers': 'Decor Lighting', 'led-globe-light': 'Decor Lighting', 'retro-cob-light': 'Decor Lighting', 'black-neon-flex-lights': 'Decor Lighting',
  'fairy-light-curtain': 'String Lighting',
};
// Still on the old store pages, but not offered (owner, 30 November 2026: no centerpieces, no arrangements).
export const NOT_OFFERED = new Set(['/product-page/floral-centerpiece', '/product-page/silk-floral-displays']);

/** entries: the map from allEntries(), or any map of path -> { data: { items } }. '' when nothing fits. */
export function productService(p, entries) {
  if (NOT_OFFERED.has(p)) return '';
  const key = p.split('/').pop();
  if (Object.hasOwn(BY_PRODUCT, key)) return BY_PRODUCT[key];
  if (CHANDELIERS.has(p)) return 'Chandeliers';
  return BY_CATEGORY.find(([c]) => entries.get(`/category/${c}`)?.data.items?.includes(p))?.[1] || '';
}
const CHANDELIERS = new Set(JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'content/chandeliers.json'), 'utf8')).tiers.flat().map((x) => x.path));

/** A small picture of a photo, for the item list: the smallest file at least 200 px wide. */
export function thumb(id) {
  const p = photos[id];
  if (!p) return '';
  const w = (p.webp || []).slice().sort((a, b) => a[0] - b[0]);
  const f = (w.find((x) => x[0] >= 200) || w[w.length - 1])?.[1] || p.file || p.fallback;
  return f ? `/media/${f}` : '';
}

/** The "Dimensions" line of a product's spec list. */
export const dimensions = (body) => (String(body || '').match(/^- Dimensions\s+(.+?)(?=\s+(?:Weight \(lbs\)|Color|Bulbs|Power|Wattage)\s|\s*$)/m)?.[1] || '').replace(/\\/g, '').slice(0, 120);

/**
 * item: { id, name, service, href, img, spec, one }. mini: the round + that sits on a card.
 * from: the script fills in the item's details from the page when it is pressed ('floor').
 */
export function addButton(item, { mini = false, from = '' } = {}) {
  if (!item?.service) return '';
  const data = esc(JSON.stringify(Object.fromEntries(Object.entries(item).filter(([, v]) => v))));
  const extra = `data-qk="${data}"${from ? ` data-qk-from="${from}"` : ''} aria-pressed="false"`;
  return mini
    ? `<button type="button" class="qk-add qk-mini" ${extra} aria-label="Add ${esc(item.name)} to my quote"></button>`
    : `<button type="button" class="btn qk-add" ${extra}><span class="qk-off">Add to my quote</span><span class="qk-in">In my quote</span></button>`;
}

/** The button for a catalog product. '' for one that is not offered. */
export function productButton(entry, entries, opts) {
  const d = entry.data;
  const m = (entry.body || '').match(/\(wix:([^)\s]+)\)/);
  const name = String(d.h1?.[0] || d.title.split(' | ')[0]).replace(/\\/g, '');
  return addButton({ id: d.path, name, service: productService(d.path, entries), href: d.path, img: m ? thumb(decodeURIComponent(m[1])) : '', spec: dimensions(entry.body) }, opts);
}
