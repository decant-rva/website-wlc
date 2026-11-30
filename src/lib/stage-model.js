// The stage builder's logic on /stages: a floor of 6 x 4 squares, each 4 x 4 ft, with the back
// wall along row 0. Pure functions with no imports, so the page template and the page script can
// both use it (the page inlines this file with its `export` keywords removed).
// First draft by Glow (glow-autofix), reviewed and finished by hand.

export const COLS = 6;
export const ROWS = 4;
export const CELL_FT = 4;

export const PRESETS = [
  ['band34', '3-4 piece band, 12 x 16'],
  ['band45', '4-5 piece band, 16 x 16'],
  ['big', 'Big stage, 24 x 16'],
  ['runway', '8 ft runway'],
  ['clear', 'Clear the floor'],
];

export const HEIGHTS = [8, 24, 36];
export const SKIRTS = ['black', 'white', 'none'];

function emptyFloor() {
  return new Array(24).fill(false);
}

export function box(colStart, colEnd, rowStart, rowEnd) {
  const cells = emptyFloor();
  // Anything outside the floor is ignored, so a wide range cannot write past the last square.
  for (let r = Math.max(0, rowStart); r <= Math.min(ROWS - 1, rowEnd); r++) {
    for (let c = Math.max(0, colStart); c <= Math.min(COLS - 1, colEnd); c++) {
      cells[r * COLS + c] = true;
    }
  }
  return cells;
}

export function presetCells(name) {
  if (typeof name !== 'string' || !name) return null;
  const found = PRESETS.find((p) => p[0] === name);
  if (!found) return null;
  if (name === 'clear') return emptyFloor();
  if (name === 'band34') return box(1, 4, 0, 2);
  if (name === 'band45') return box(1, 4, 0, 3);
  if (name === 'big') return box(0, 5, 0, 3);
  if (name === 'runway') return box(2, 3, 0, 3);
  return null;
}

export function toggle(cells, index) {
  const next = cells.slice();
  if (index >= 0 && index < 24) next[index] = !next[index];
  return next;
}

export function measure(cells) {
  let minCol = 6, maxCol = -1, minRow = 4, maxRow = -1;
  let count = 0;
  for (let i = 0; i < 24; i++) {
    if (cells[i]) {
      count++;
      const r = Math.floor(i / COLS);
      const c = i % COLS;
      if (c < minCol) minCol = c;
      if (c > maxCol) maxCol = c;
      if (r < minRow) minRow = r;
      if (r > maxRow) maxRow = r;
    }
  }
  if (count === 0) return { count: 0, width: 0, depth: 0, area: 0 };
  const width = (maxCol - minCol + 1) * CELL_FT;
  const depth = (maxRow - minRow + 1) * CELL_FT;
  return { count, width, depth, area: count * CELL_FT * CELL_FT };
}

export function fitLine(area) {
  // 192 sq ft is a 12 x 16 stage and 256 is a 16 x 16: the two band sizes the page names.
  if (!(area > 0)) return 'Tap a square to drop in your first deck.';
  if (area < 192) return 'Good for a DJ booth or a sweetheart table.';
  if (area < 256) return 'About right for a 3-4 piece band.';
  return 'Room for a 4-5 piece band.';
}

export function heightName(inches) {
  const feet = Math.floor(inches / 12);
  const rem = inches % 12;
  if (feet === 0) return `${inches} in`;
  if (rem === 0) return `${feet} ft`;
  return `${feet} ft ${rem} in`;
}

export function encodeStage({ cells, height, skirt }) {
  let val = 0;
  for (let i = 0; i < 24; i++) {
    if (cells[i]) val |= 1 << (23 - i);
  }
  const hex = val.toString(16).padStart(6, '0');
  return `${hex}-${height}-${skirt}`;
}

export function parseStage(str) {
  if (typeof str !== 'string') return null;
  const m = str.match(/^([0-9a-fA-F]{6})-(\d+)-([a-z]+)$/);
  if (!m) return null;
  const [, hex, hStr, skirt] = m;
  if (hStr.length > 1 && hStr.startsWith('0')) return null; // no leading zeros
  const height = Number(hStr);
  if (!Number.isFinite(height) || !HEIGHTS.includes(height)) return null;
  if (!SKIRTS.includes(skirt)) return null;
  const val = parseInt(hex, 16);
  if (isNaN(val)) return null;
  const cells = new Array(24).fill(false);
  for (let i = 0; i < 24; i++) {
    if (val & (1 << (23 - i))) cells[i] = true;
  }
  return { cells, height, skirt };
}

export function quoteText({ cells, height, skirt }) {
  const m = measure(cells);
  if (m.count === 0) return '';
  const sqWord = m.count === 1 ? 'square' : 'squares';
  const hStr = heightName(height);
  const sStr = skirt === 'none' ? 'no skirt' : `${skirt} skirt`;
  const line = `Stage from the stage builder: ${m.width} x ${m.depth} ft footprint, ${m.area} sq ft (${m.count} ${sqWord} of 4 x 4 ft), ${hStr} high, ${sStr}.`;
  const rows = [];
  for (let r = 0; r < ROWS; r++) {
    let rowStr = '';
    for (let c = 0; c < COLS; c++) {
      rowStr += cells[r * COLS + c] ? '#' : '.';
    }
    rows.push(rowStr);
  }
  const plan = `Plan, back wall at the top, each mark is 4 x 4 ft:\n${rows.join('\n')}`;
  return `${line}\n${plan}`;
}
