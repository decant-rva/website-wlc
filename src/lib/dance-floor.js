// How big an LED dance floor a party needs, for /led-dance-floor.
//
// The rule of thumb, from the event rental guides that publish one (they agree on 40 to 50% of
// guests dancing at once and about 4.5 sq ft a dancer; The Knot's chart gives 15 x 15 ft for 100 guests):
//   dancers = 45% of the guests
//   area    = 4.5 sq ft for each dancer
// The floor is built from 2 ft square panels, as square as they allow, never smaller than 8 x 8 ft
// and never larger than 20 x 20 ft, which covers about 195 guests by this rule.
// It is a starting point for a quote, not a promise: the room decides.

/** The party sizes the page offers. The last one is open-ended; the slider stops at its max. */
export const BANDS = [
  { min: 20, max: 50, label: '20-50' },
  { min: 51, max: 100, label: '51-100' },
  { min: 101, max: 150, label: '101-150' },
  { min: 151, max: 250, label: '151-250' },
  { min: 251, max: 300, label: '251+' },
];

/** The index of the band a guest count falls in; below the first or above the last, that band. */
export function bandFor(guests) {
  const n = Number(guests);
  for (let i = 0; i < BANDS.length; i++) {
    if (n >= BANDS[i].min && n <= BANDS[i].max) return i;
  }
  return n < BANDS[0].min ? 0 : BANDS.length - 1;
}

/**
 * The smallest floor that holds the dancers. Sizes in feet, cols and rows in panels.
 * It refers to nothing outside itself, because the page inlines its source for the slider.
 * @returns {{guests:number,dancers:number,cols:number,rows:number,width:number,depth:number,area:number,capped:boolean}}
 */
export function floorFor(guests) {
  let g = Number(guests);
  if (!Number.isFinite(g) || g < 1) g = 1;
  g = Math.round(g);
  const dancers = Math.round((g * 45) / 100);
  // Panels are 2 ft x 2 ft, 4 sq ft each.
  const panels = Math.ceil((dancers * 4.5) / 4);
  // Step through 4x4, 5x4, 5x5, 6x5, 6x6 ... to the first floor with enough panels,
  // stopping at 10x10: 20 x 20 ft is the largest floor we build (owner, 30 November 2026).
  let cols = 4;
  let rows = 4;
  while (cols * rows < panels && rows < 10) {
    if (cols === rows) cols++; else rows++;
  }
  const width = cols * 2;
  const depth = rows * 2;
  // capped: the party wants more floor than the largest one.
  return { guests: g, dancers, cols, rows, width, depth, area: width * depth, capped: cols * rows < panels };
}
