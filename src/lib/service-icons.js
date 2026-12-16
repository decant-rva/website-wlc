// The 15 service icons on the home page, /services and the quote form (Stages: the form only), redrawn from the owner's artwork (3 December 2026) on one
// 64 unit box, so they all read as the same size. Drawn in the current text colour; .si-0 is a hole,
// filled with the background behind it (--tb).
const STAR = 'M0-6.5C.8-1.6 1.6-.8 6.5 0 1.6.8.8 1.6 0 6.5-.8 1.6-1.6.8-6.5 0-1.6-.8-.8-1.6 0-6.5z';
const both = (x) => `${x}<g transform="matrix(-1 0 0 1 64 0)">${x}</g>`;
const F = 'fill="currentColor" stroke="none"';
const H = 'class="si-0" stroke="none"';
const candle = (x, y) => `<path ${F} d="M${x} ${y - 13}c2.7 3 3.9 5 3.9 7.2a3.9 3.9 0 0 1-7.8 0c0-2.2 1.2-4.2 3.9-7.2z"/><path d="M${x - 4} ${y}h8M${x} ${y - 3}v4"/>`;
const head = (x, a) => `<path d="M${x} 18v5M${x - 6} 34v-5a6 6 0 0 1 12 0v5"/><g transform="translate(${x} 34) rotate(${a})"><rect ${F} x="-5.5" y="-6" width="11" height="13" rx="4"/><path d="M0 13v9" stroke-width="4"/></g>`;
const lamp = (x, shade) => `<path ${F} d="${shade}"/><path d="M${x} 40v15M${x - 4.5} 56.5h9" stroke-width="3.5"/>`;
const up = (x) => `<path ${F} opacity=".5" d="M${x - 12.5} 6h25l-8 33h-9z"/><rect ${F} x="${x - 8}" y="40" width="16" height="9" rx="3"/><rect ${F} x="${x - 6.5}" y="44" width="13" height="14" rx="2.5"/><rect ${H} x="${x - 4.5}" y="43" width="9" height="3.4" rx="1"/>`;
const bulb = (x, y) => `<g transform="translate(${x} ${y})"><rect ${F} x="-3.5" y="-1" width="7" height="10" rx="1.8"/><circle ${F} cy="16.5" r="8.5"/></g>`;

const ICONS = {
  Chandeliers: `<path d="M32 7v44" stroke-width="4.5"/><circle ${F} cx="32" cy="5.5" r="3.5"/><circle ${F} cx="32" cy="55" r="4.5"/>${both(`<path d="M32 23c-3.500 0-3-8.500-8-8.500-3.500 0-4.500 3.500-3 5.500M32 51C18 56 7.500 50 7.500 38M32 48c-7 .500-11.500-3-11.500-11"/>${candle(7.5, 38)}${candle(20.5, 37)}`)}`,
  'Decor Lighting': `<circle ${F} cx="13" cy="6" r="2.800"/><path d="M5.500 15 13 9l7.500 6-2.800 12H8.300zM13 27v28M6.500 56.500h13" stroke-width="3.500"/>${lamp(29, 'M25.500 33h7l3 9h-13z')}${lamp(43, 'M36.500 40.500a6.500 7.500 0 0 1 13 0z')}${lamp(56, 'M52.500 26h7l3 10h-13z')}<path d="M56 34v8M43 38v4"/>`,
  Drapes: `<path d="M6 7h52M6 7v50M58 7v50"/>${both('<path d="M32 7c-1 16-8 27-18 31M24 7c0 14-5 24-12 30M15 7c0 12-1.500 21-5 29M14 43c5 3.500 7.500 9 8 13-5 1.500-11 1.500-16 1"/><rect x="5" y="37" width="11" height="6" rx="1.500"/>')}`,
  'Dance Floor Lighting': `<path d="M7 6h50v12H7zM7 18 15.500 6 23.500 18 32 6l8.500 12 8-12L57 18"/>${head(14, 28)}${head(32, 0)}${head(50, -28)}`,
  Gobos: `<g transform="translate(47 17) rotate(38)"><rect ${F} x="-5.500" y="-16" width="11" height="13" rx="3"/><path ${F} d="M-7-5H7l2.500 9c0 3-19 3-19 0z"/><ellipse ${H} cy="4" rx="6" ry="2.500"/></g><path d="M36 22 8 43M47 30l3 13"/><ellipse ${F} cx="29" cy="48" rx="24" ry="11"/><g ${H}>${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="11" rx="5.500" ry="2.800" transform="translate(29 48) scale(1 .52) rotate(${a}) "/>`).join('')}</g>`,
  'Silk Florals & Trees': `${[0, 72, 144, 216, 288].map((a) => `<circle ${F} cx="32" cy="9.500" r="8.500" transform="rotate(${a} 32 20.500)"/>`).join('')}<circle ${H} cx="32" cy="20.500" r="5.500"/><path d="M32 37v22" stroke-width="3.500"/>${both(`<path ${F} d="M32 59C21 59 11 53 7 41c12-.500 22 6 25 18z"/>`)}`,
  Uplighting: `${up(18)}${up(46)}`,
  'LED Dance Floor': '<path d="M16 25h32l13 31H3zM26.500 25 22 56M37.500 25 42 56M12 35h40M7.600 45.500h48.800"/><path d="M32 6v11M17.500 9l5 9M46.500 9l-5 9" stroke-width="4"/>',
  Decor: `<path d="M32 4v8" stroke-width="4"/><circle cx="32" cy="35" r="23"/><ellipse cx="32" cy="35" rx="10" ry="23"/><path d="M11 26.500h42M11 43.500h42"/><path ${F} transform="translate(8 10)" d="${STAR}"/><path ${F} transform="translate(56.500 56)" d="${STAR}"/>`,
  'String Lighting': `<path d="M3 13Q32 35 61 11" stroke-width="3.500"/>${bulb(13, 21)}${bulb(32, 24.500)}${bulb(51, 19)}`,
  'Pin Spots': both(`<path d="M10.500 29V8h14v18"/><g transform="translate(17 38) rotate(-35)"><rect ${F} x="-12" y="-9.500" width="26" height="19" rx="7"/><ellipse class="si-0" cx="-9" rx="5.500" ry="9"/></g>`),
  'Special Effects': `<g transform="translate(20 43) rotate(-40)"><path d="M15-9H-13c-4 4-4 14 0 18h28"/><ellipse cx="15" rx="4.500" ry="9"/></g><path class="si-0" d="M6 60h16l-5-8h-6z"/><g ${F}><rect x="-3.200" y="-4.200" width="6.400" height="8.400" transform="translate(25 14) rotate(-25)"/><rect x="36.500" y="3" width="6.400" height="8.400"/><rect x="-3.200" y="-4.200" width="6.400" height="8.400" transform="translate(56 10) rotate(50)"/><rect x="-3.200" y="-4.200" width="6.400" height="8.400" transform="translate(48 41) rotate(102)"/></g><path d="M38 29c4-8 9-9 13-5 4 3.500 8 2 9.500-5"/>`,
  Video: `<rect x="4" y="8" width="56" height="37" rx="3"/><path ${F} d="M26 17.500v18L41 26.500z"/><path d="M32 45v13M28 47 17 58M36 47l11 11"/>`,
  Stages: `<rect ${F} x="28" y="4" width="8" height="13" rx="4"/><path d="M24 13a8 8 0 0 0 16 0M32 21v13"/><path d="M13 33h38l9 9H4z"/><path ${F} d="M3 42h58v16H3z"/><path ${H} d="M23 42h18v5.300h4v5.400h4V60H15v-7.300h4v-5.400h4z"/><path d="M23 47.300h18M19 52.700h26M15 58.500h34" stroke-width="2.500"/>`,
  'Live Audio': `<rect ${F} x="14" y="4" width="36" height="56" rx="5"/><circle ${H} cx="32" cy="17" r="7"/><circle ${F} cx="32" cy="17" r="3.800"/><circle ${H} cx="32" cy="40" r="13.500"/><circle ${F} cx="32" cy="40" r="10.500"/><circle ${H} cx="32" cy="40" r="5.500"/><circle ${F} cx="32" cy="40" r="2.500"/>`,
};

/** The icon for a service tile, or '' for a service with no drawing (the tile then keeps its picture). */
export const serviceIcon = (name) => (ICONS[name] ? `<svg class="si" viewBox="0 0 64 64" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>` : '');
export const SERVICE_ICONS = Object.keys(ICONS);
