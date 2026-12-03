// The lamp showroom on /catalog/table-lighting-decor-catalog: the lamps stand side by side on the lit shelves
// of one showroom cabinet, each with its name on a brass placard on the shelf edge (owner requests, 30 November 2026).

/** The catalog page that is drawn as a showroom. */
export const SHOWROOM_PATH = '/catalog/table-lighting-decor-catalog';

// The floor lamp and the four lamp posts from /catalog/standing-lighting-decor. They stand on the cabinet's floor level,
// under the shelves (owner, 30 November 2026: "add floor lamps"). The page's own content file still lists only its
// 15 table lamps, and the standing page still lists these five.
export const FLOOR_LAMPS = [
  '/product-page/grace-rustic-vintage-floor-lamp',
  '/product-page/suffolk-portable-lamp-post-1',
  '/product-page/cape-cod-portable-lamp-post',
  '/product-page/suffolk-portable-lamp-post',
  '/product-page/brimfield-portable-lamp-post',
];
/** The height in inches of a lamp that fills its level: a table lamp on a shelf, a lamp post on the floor. */
export const FULL_HEIGHT = { shelf: 24, floor: 89 };

/**
 * Splits a product name into the two lines of its placard.
 * '"Remy" Wireless Modern Lamp'        -> { name: 'Remy', kind: 'Wireless Modern Lamp' }
 * '"Executive" - Wireless Gold Light'  -> { name: 'Executive', kind: 'Wireless Gold Light' }
 * 'LED Globe Light'                    -> { name: 'LED Globe Light', kind: '' }
 */
export function placard(productName) {
  const text = String(productName || '').replace(/​/g, '').trim();
  const m = text.match(/^["“”]([^"“”]+)["“”]\s*[-–—]?\s*(.*)$/);
  if (!m || !m[1].trim()) return { name: text, kind: '' };
  return { name: m[1].trim(), kind: m[2].trim() };
}

// Where each lamp is inside its product photo, as fractions of the photo: [left, top, right, bottom]. The photos are
// on white with different margins, so the page cuts each one to its lamp and the lamp stands on the shelf.
// Measured from the originals on 30 November 2026 (the tightest box around every pixel darker than 244 in any
// channel), then checked by drawing each box over its photo; the rattan lamp's cast shadow and the crystal lamp's
// stray pixels on the right were trimmed by eye. A product not listed is shown as its whole photo.
export const LAMP_BOX = {
  '/product-page/remy-wireless-modern-lamp': [0.388, 0.178, 0.664, 0.804],
  '/product-page/nordic-wood-table-lamp': [0.3, 0.256, 0.688, 0.804],
  '/product-page/avery-shaded-lamp': [0.266, 0.184, 0.734, 0.782],
  '/product-page/shia-rattan-table-lamp': [0.325, 0.139, 0.673, 0.862],
  '/product-page/led-globe-light': [0.111, 0.088, 0.895, 0.956],
  '/product-page/mia-slim-traditional-table-lamp': [0.414, 0.102, 0.582, 0.874],
  '/product-page/elodie-traditional-table-lamp': [0.338, 0.135, 0.663, 0.874],
  '/product-page/aimée-adjustable-gold-table-lamb': [0.182, 0.153, 0.794, 0.84],
  '/product-page/beau-industrial-table-lamp': [0.32, 0.11, 0.771, 0.889],
  '/product-page/andre-shaded-lamp': [0.309, 0.097, 0.68, 0.887],
  '/product-page/executive': [0.354, 0.129, 0.646, 0.871],
  '/product-page/summit': [0.4, 0.141, 0.6, 0.859],
  '/product-page/catalina': [0.393, 0.175, 0.607, 0.875],
  '/product-page/inky': [0.333, 0.205, 0.636, 0.837],
  '/product-page/maeve-wireless-crystal-gold-lamp': [0.36, 0.152, 0.665, 0.82],
  // the floor lamps. The Grace photo is the whole lamp on the left and a close-up on the right: only the left is used.
  '/product-page/grace-rustic-vintage-floor-lamp': [0, 0, 0.25, 1],
  '/product-page/suffolk-portable-lamp-post-1': [0.372, 0.04, 0.624, 0.933],
  '/product-page/cape-cod-portable-lamp-post': [0.376, 0.053, 0.618, 0.947],
  '/product-page/suffolk-portable-lamp-post': [0.361, 0.06, 0.608, 0.951],
  '/product-page/brimfield-portable-lamp-post': [0.355, 0.057, 0.61, 0.944],
};

// Photos whose background is a pale grey, not white: they are brightened so the grey does not show as a box on the wall.
export const LAMP_LIFT = new Set(['/product-page/shia-rattan-table-lamp']);

/**
 * The lamp's height in inches from its product page's "Dimensions" line, or null when the page gives none.
 * 'Dimensions 6"W x 12"H ...' -> 12;  'Dimensions 22"-30"H, 6" Base' -> 30;  'Dimensions 16" Tall / 4" Wide' -> 16
 */
export function heightInches(productBody) {
  const line = String(productBody || '').match(/Dimensions[^\n]*/)?.[0];
  if (!line) return null;
  const m = line.match(/(\d+(?:\.\d+)?)"\s*(?:H\b|Tall\b)/i);
  return m ? Number(m[1]) : null;
}

/**
 * How much of the space above its shelf or floor a lamp fills, in percent. A lamp as tall as `full` inches fills it and
 * one half as tall fills three quarters: on a shelf (full 24) a 12" lamp stands at 75%.
 */
export function standHeight(inches, full = 24) {
  if (!Number.isFinite(inches) || inches <= 0) return 90;
  return Math.round(50 + (50 * Math.min(inches, full)) / full);
}

/**
 * The CSS custom properties that cut a photo down to its lamp: --a is the lamp's width over its height, --iw the
 * photo's width, --x and --y where the photo's corner goes, all relative to the lamp's box. Null when there is no box.
 */
export function lampCut(box, photoWidth, photoHeight) {
  if (!Array.isArray(box) || box.length !== 4 || !(photoWidth > 0) || !(photoHeight > 0)) return null;
  const [x0, y0, x1, y1] = box;
  const bw = x1 - x0;
  const bh = y1 - y0;
  if (!(bw > 0) || !(bh > 0)) return null;
  const r = (n) => Math.round(n * 100) / 100;
  return `--a:${Math.round(((bw * photoWidth) / (bh * photoHeight)) * 1000) / 1000};--iw:${r(100 / bw)}%;--x:${r((-x0 / bw) * 100)}%;--y:${r((-y0 / bh) * 100)}%`;
}

// The lights. Every lamp's stretch of shelf starts dark and they all come up together when the cabinet scrolls into
// view, each at its own speed (--ramp). After that a click, tap, Enter or Space on a lamp turns its light off or on.
// Without scripting every shelf is lit and the lamps are not buttons; with reduced motion nothing fades.
export const SHOWROOM_JS = `<script>(()=>{const s=document.querySelector('.sr');if(!s)return;const L=[...s.querySelectorAll('.sr-l>li')];L.forEach(li=>{const b=li.querySelector('.sr-bay');b.setAttribute('role','button');b.tabIndex=0;b.setAttribute('aria-pressed','true');b.setAttribute('aria-label',b.dataset.light);const t=()=>b.setAttribute('aria-pressed',String(!li.classList.toggle('off')));b.addEventListener('click',t);b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();t()}})});s.classList.add('sr-js');if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion:reduce)').matches)return;L.forEach((li,i)=>{li.classList.add('off');li.style.setProperty('--ramp',900+i*7%5*380+i%3*150+'ms')});const o=new IntersectionObserver(es=>{if(!es.some(e=>e.isIntersecting))return;o.disconnect();L.forEach(li=>li.classList.remove('off'));setTimeout(()=>L.forEach(li=>li.style.removeProperty('--ramp')),3200)},{threshold:.05});o.observe(s.querySelector('.sr-cab'))})()</script>`;
