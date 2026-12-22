// The strands of lights on /catalog/string-lighting-catalog: one for every string light in the catalog, grouped
// by kind. Each is an SVG drawn for one width, hung from the left edge of the page to the right
// edge. The server draws them 720 wide and the browser scales that to fit, so they span the page
// without scripting; a small inline script then redraws them at the real width, which keeps the
// bulbs the same size and spacing on a phone as on a wide screen (more bulbs, not bigger ones).
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Like things together. A group's name is the only text shown, with each option under it in
// smaller type. Each item: [style, option label, product page]. Names follow the catalog.
export const GROUPS = [
  { name: 'Edison Bistro', items: [
    ['edison-white', 'White', '/product-page/drop-down-edison-bistro-white'],
    ['edison-black', 'Black', '/product-page/edison-bistro-lights'],
    ['edison-rgb', 'RGB', '/product-page/drop-down-edison-bistro-rgb'],
  ] },
  { name: 'Globe Bistro', items: [
    ['globe-white', 'White', '/product-page/globe-bistro-white'],
    ['globe-black', 'Black', '/product-page/globe-bistro-black'],
  ] },
  { name: 'Firecracker Bistro', items: [['firecracker', '', '/product-page/firecracker-bistro-lights']] },
  { name: 'RGB Festoons', items: [['festoon', '', '/product-page/rgb-festoons']] },
  { name: 'Twinkle Lights', items: [
    ['twinkle-white', 'White', '/product-page/twinkle-lights'],
    ['twinkle-black', 'Black', '/product-page/twinkle-lights-black'],
    ['icicle', 'Icicle', '/product-page/icicle-twinkle-lights'],
  ] },
  { name: 'Spanish Moss Lighting', items: [['moss', '', '/product-page/spanish-moss-lighting-twinkle-garland']] },
  { name: 'Meteor Shower Lights', items: [['meteor', '', '/product-page/meteor-shower-lights']] },
  // No drawing: the curtain is a sheet of lights, not a strand.
  { name: 'Fairy Light Curtain', items: [['', '', '/product-page/fairy-light-curtain']] },
];
export const STYLES = GROUPS.flatMap((g) => g.items.map((x) => x[0])).filter(Boolean);

/**
 * One strand, drawn for a page `width` px wide. Returns { w, h, html }: the viewBox size and
 * the SVG's contents. The wire hangs from (0, top) to (w, top) and sags in the middle.
 * Self-contained (no outside names) because its source is also placed in the page.
 */
export function strand(style, width) {
  const W = Math.max(280, Math.round(Number(width) || 0));
  const r1 = (n) => Math.round(n * 10) / 10;
  // The same "random" value for the same bulb every time, so a redraw does not reshuffle the strand.
  const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  // style: [shape, cord colour (w white, k black, g green), light colours]
  const S = {
    'edison-white': ['edison', 'w', 'warm'], 'edison-black': ['edison', 'k', 'warm'], 'edison-rgb': ['edison', 'k', 'rgb'],
    'globe-white': ['globe', 'w', 'warm'], 'globe-black': ['globe', 'k', 'warm'],
    firecracker: ['fire', 'k', 'warm'], festoon: ['festoon', 'k', 'party'],
    'twinkle-white': ['twinkle', 'w', 'warm'], 'twinkle-black': ['twinkle', 'k', 'warm'],
    icicle: ['icicle', 'w', 'warm'], moss: ['moss', 'g', 'warm'], meteor: ['meteor', 'k', 'cool'],
  }[style];
  if (!S) return { w: W, h: 0, html: '' };
  const type = S[0];
  const P = {
    edison: { gap: 104, sag: 0.05, min: 20, max: 66, top: 16, drop: 124 },
    globe: { gap: 64, sag: 0.045, min: 18, max: 60, top: 18, drop: 72 },
    fire: { gap: 124, sag: 0.05, min: 20, max: 66, top: 16, drop: 132 },
    festoon: { gap: 70, sag: 0.045, min: 18, max: 60, top: 18, drop: 56 },
    twinkle: { gap: 27, sag: 0.04, min: 16, max: 52, top: 26, drop: 40 },
    icicle: { gap: 30, sag: 0.03, min: 12, max: 40, top: 22, drop: 100 },
    moss: { gap: 7, sag: 0.04, min: 16, max: 52, top: 30, drop: 40 },
    meteor: { gap: 46, sag: 0.03, min: 12, max: 40, top: 16, drop: 104 },
  }[type];
  const C = {
    w: { line: '#E4E1D8', hi: '#FFFFFF', twist: '#B4B2AA', sock: ['#A9A69D', '#FFFFFF', '#D8D5CC', '#9C9990'] },
    k: { line: '#040508', hi: '#8D9AC4', twist: '#1A2030', sock: ['#050609', '#3A3D48', '#14151B', '#030305'] },
    g: { line: '#0E2216', hi: '#5C8A6A', twist: '#1C3B27', sock: ['#0A1A10', '#2C4A36', '#12261A', '#07120B'] },
  }[S[1]];
  const cols = { warm: ['#FFBE5C'], cool: ['#CFE2FF'], rgb: ['#FF9A1F', '#35E04F', '#FF3030', '#3D7BFF'], party: ['#39D8FF', '#5BE86A', '#FF4FD8', '#FF7A5C', '#FFC53D'] }[S[2]];
  const sag = Math.min(P.max, Math.max(P.min, W * P.sag));
  const y = (x) => P.top + 4 * sag * (x / W) * (1 - x / W);
  const n = Math.max(3, Math.round(W / P.gap));
  const step = W / n;
  const H = Math.round(P.top + sag + P.drop);
  const wire = `M0 ${P.top}Q${r1(W / 2)} ${r1(P.top + 2 * sag)} ${W} ${P.top}`;
  const id = `sl-${style}`;
  const frosted = type === 'festoon';
  // Gradients: the socket's sheen, then a halo and a lit glass for each light colour.
  let defs = `<linearGradient id="${id}-s">${C.sock.map((c, k) => `<stop offset="${[0, 0.35, 0.6, 1][k]}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  cols.forEach((c, j) => {
    defs += `<radialGradient id="${id}-h${j}"><stop offset="0" stop-color="${c}" stop-opacity=".52"/><stop offset=".3" stop-color="${c}" stop-opacity=".2"/><stop offset=".65" stop-color="${c}" stop-opacity=".06"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`
      + `<radialGradient id="${id}-g${j}" cx=".5" cy=".6" r=".62"><stop offset="0" stop-color="#FFFFFF"/><stop offset="${frosted ? 0.2 : 0.14}" stop-color="#FFFFFF" stop-opacity=".9"/><stop offset="${frosted ? 0.6 : 0.5}" stop-color="${c}" stop-opacity="${frosted ? 1 : 0.9}"/><stop offset="1" stop-color="${c}" stop-opacity="${frosted ? 1 : 0.5}"/></radialGradient>`;
  });
  const sockFill = `fill="url(#${id}-s)"`;
  // A drop cord from the line down to a bell-shaped socket whose rim is at y = 43.
  const dropSocket = `<path d="M-4.5 -1.5h9l-2 5h-5z" fill="${C.line}"/><path d="M0 3v22" stroke="${C.line}" stroke-width="2.4"/><path d="M-4 24h8l3 6.5v10h-14v-10z" ${sockFill}/><rect x="-7.8" y="39.6" width="15.6" height="3.4" rx="1" ${sockFill}/>`;
  // A socket moulded onto the line, rim at y = 11.
  const lineSocket = `<rect x="-5" y="-2.5" width="10" height="11.5" rx="1.6" ${sockFill}/><rect x="-6" y="8" width="12" height="3" rx="1" ${sockFill}/>`;
  const shine = 'fill="none" stroke="#FFFFFF" stroke-opacity=".6" stroke-width="1.3" stroke-linecap="round"';
  let glow = '';
  let cord = '';
  let lamps = '';
  const halo = (x, yy, r, j, o) => { glow += `<circle cx="${r1(x)}" cy="${r1(yy)}" r="${r}" fill="url(#${id}-h${j})"${o < 1 ? ` opacity="${r1(o)}"` : ''}/>`; };
  const use = (ref, x, yy, a) => { lamps += `<use href="#${id}-${ref}" x="${x}" y="${yy}"${a ? ` transform="rotate(${a} ${x} ${yy})"` : ''}/>`; };
  const heavy = `<path d="${wire}" fill="none" stroke="${C.line}" stroke-width="3.4"/><path d="${wire}" fill="none" stroke="${C.hi}" stroke-opacity=".35" stroke-width="1" stroke-dasharray="5 4" transform="translate(0 -.9)"/>`;
  // Two thin wires twisted together: the second weaves a little above and below the first.
  const thin = () => {
    let twist = `M0 ${P.top}`;
    for (let x = 6; x <= W; x += 6) twist += `L${x} ${r1(y(x) + Math.sin(x / 7) * 1.7)}`;
    return `<path d="${wire}" fill="none" stroke="${C.line}" stroke-width="1.9"/><path d="${twist}" fill="none" stroke="${C.twist}" stroke-width="1.3"/><path d="${wire}" fill="none" stroke="${C.hi}" stroke-opacity=".22" stroke-width=".6" transform="translate(0 -.6)"/>`;
  };
  // A mini light: socket at the wire, pointed bulb beyond it.
  const mini = `<g id="${id}-m"><rect x="-2" y="-.5" width="4" height="5.5" rx=".8" fill="${C.sock[2]}"/><path d="M-1.7 5v4.2Q-1.7 13.4 0 14.6 1.7 13.4 1.7 9.2V5Z" fill="#FFF6DC"/></g>`;

  if (type === 'edison' || type === 'globe' || type === 'fire' || type === 'festoon') {
    // Where the lit glass is centred below the line, and how far its glow reaches.
    const [cy, reach] = { edison: [64, 74], globe: [24, 54], fire: [62, 72], festoon: [19, 42] }[type];
    cols.forEach((c, j) => {
      const glass = `fill="url(#${id}-g${j})" stroke="${c}" stroke-opacity=".55" stroke-width=".6"`;
      let b = '';
      if (type === 'edison') {
        b = `${dropSocket}<g transform="translate(0 27)"><path d="M-5 16.5C-5 25-13 28-13 38.5-13 46.5-7.2 52 0 52s13-5.5 13-13.5C13 28 5 25 5 16.5Z" ${glass}/>`
          + '<path d="M-2.2 17v9l-2.6 5M2.2 17v9l2.6 5" fill="none" stroke="#FFFFFF" stroke-opacity=".6" stroke-width=".5"/>'
          + '<path d="M-4.8 31l1.2 9 1.2-9 1.2 9 1.2-9 1.2 9 1.2-9 1.2 9 1.2-9" fill="none" stroke="#FFFFFF" stroke-width="1.1" stroke-linejoin="round"/>'
          + `<path d="M-8.6 31.5c-1.6 3-1.9 6.4-.7 9.6" ${shine}/></g>`;
      } else if (type === 'globe') {
        b = `${lineSocket}<circle cy="24" r="12.6" ${glass}/><path d="M-1.6 11.5v5M1.6 11.5v5" fill="none" stroke="#FFFFFF" stroke-opacity=".6" stroke-width=".5"/><path d="M0 16v13" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round"/><path d="M-8 19c-1.7 3-1.9 6.2-.6 9.3" ${shine}/>`;
      } else if (type === 'fire') {
        // A clear globe with a burst of tiny LEDs on fine wires inside, like a firework.
        let rays = '';
        let tips = '';
        for (let k = 0; k < 18; k++) {
          const a = (k / 18) * Math.PI * 2 + rnd(k) * 0.3;
          const len = 7 + rnd(k + 30) * 8;
          const tx = r1(Math.cos(a) * len);
          const ty = r1(62 + Math.sin(a) * len);
          rays += `M0 62L${tx} ${ty}`;
          tips += `<circle cx="${tx}" cy="${ty}" r="1" fill="#FFFFFF"/>`;
        }
        b = `${dropSocket}<circle cy="62" r="18.5" fill="url(#${id}-g${j})" fill-opacity=".38" stroke="#FFE9BD" stroke-opacity=".7" stroke-width=".7"/><path d="M0 43v19" stroke="#FFE2A6" stroke-opacity=".7" stroke-width=".8"/><path d="${rays}" fill="none" stroke="#FFD98A" stroke-opacity=".75" stroke-width=".45"/>${tips}<path d="M-12.5 54c-2.6 4.6-2.9 9.6-.9 14.4" ${shine}/>`;
      } else {
        b = `${lineSocket}<circle cy="19" r="8.6" ${glass}/><path d="M-5.2 15.5c-1 1.9-1.1 3.9-.3 5.9" fill="none" stroke="#FFFFFF" stroke-opacity=".5" stroke-width="1" stroke-linecap="round"/>`;
      }
      defs += `<g id="${id}-b${j}">${b}</g>`;
    });
    for (let i = 0; i < n; i++) {
      const x = r1((i + 0.5) * step);
      const yy = r1(y(x));
      const j = i % cols.length;
      halo(x, yy + cy, reach, j, 0.82 + rnd(i + 50) * 0.18);
      use(`b${j}`, x, yy, r1((rnd(i) - 0.5) * (type === 'fire' ? 9 : 7)));
    }
    cord = heavy;
  } else if (type === 'twinkle') {
    defs += mini;
    for (let i = 0; i < n; i++) {
      const x = r1((i + 0.5) * step + (rnd(i + 9) - 0.5) * 7);
      const yy = r1(y(x));
      // Mini lights point every which way, mostly down.
      const a = Math.round((rnd(i) - 0.5) * 250);
      const rad = (a * Math.PI) / 180;
      halo(x - Math.sin(rad) * 9.5, yy + Math.cos(rad) * 9.5, 17, 0, 0.75 + rnd(i + 70) * 0.25);
      use('m', x, yy, a);
    }
    cord = thin();
  } else if (type === 'icicle') {
    defs += mini;
    // Drops of different lengths hang from the line, a light every 11 px down each one.
    const LEN = [4, 6, 3, 5, 7, 3, 6, 4, 5, 2];
    let drops = '';
    for (let i = 0; i < n; i++) {
      const x = r1((i + 0.5) * step);
      const yy = y(x);
      const k = LEN[i % LEN.length];
      drops += `M${x} ${r1(yy)}v${k * 11 + 2}`;
      for (let q = 1; q <= k; q++) {
        const by = r1(yy + q * 11);
        const a = Math.round((q % 2 ? 1 : -1) * (65 + rnd(i * 13 + q) * 50));
        const rad = (a * Math.PI) / 180;
        halo(x - Math.sin(rad) * 8, by + Math.cos(rad) * 8, 12, 0, 0.7 + rnd(i * 7 + q) * 0.3);
        use('m', x, by, a);
      }
    }
    cord = `${thin()}<path d="${drops}" fill="none" stroke="${C.line}" stroke-width="1.3"/>`;
  } else if (type === 'moss') {
    defs += mini;
    // A thick garland of wire and sockets with mini lights packed tightly all around it.
    let vine = `M0 ${P.top}`;
    for (let x = 5; x < W; x += 5) vine += `L${x} ${r1(y(x) + Math.sin(x / 9) * 1.6 + (rnd(x) - 0.5) * 2.4)}`;
    vine += `L${W} ${P.top}`;
    for (let i = 0; i < n; i++) {
      const x = r1((i + 0.5) * step + (rnd(i + 9) - 0.5) * 5);
      const yy = r1(y(x) + (rnd(i + 5) - 0.5) * 4);
      const a = Math.round(rnd(i) * 360);
      const rad = (a * Math.PI) / 180;
      if (i % 2 === 0) halo(x - Math.sin(rad) * 9, yy + Math.cos(rad) * 9, 19, 0, 0.6 + rnd(i + 70) * 0.3);
      use('m', x, yy, a);
    }
    cord = `<path d="${vine}" fill="none" stroke="${C.line}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="${vine}" fill="none" stroke="${C.twist}" stroke-width="3" stroke-dasharray="3 6" transform="translate(0 -1.5)"/>`;
  } else {
    // Clear tubes hang from the line. In each, a bright point with a fading trail above it,
    // caught part-way down its fall.
    const L = 76;
    defs += `<g id="${id}-t"><path d="M0 0v7" stroke="${C.line}" stroke-width="1.2"/><rect x="-3" y="6" width="6" height="5" rx="1" ${sockFill}/><rect x="-2.7" y="11" width="5.4" height="${L}" rx="2.7" fill="#DCEBFF" fill-opacity=".07" stroke="#DCEBFF" stroke-opacity=".32" stroke-width=".6"/></g>`;
    for (let i = 0; i < n; i++) {
      const x = r1((i + 0.5) * step + (rnd(i + 9) - 0.5) * 8);
      const yy = r1(y(x));
      use('t', x, yy, 0);
      const head = 22 + rnd(i) * (L - 16);
      for (let q = 0; q < 8; q++) {
        const py = head - q * 5.2;
        if (py < 14) break;
        lamps += `<circle cx="${x}" cy="${r1(yy + py)}" r="${r1(1.9 - q * 0.13)}" fill="#F4F9FF" opacity="${r1(1 - q * 0.125)}"/>`;
      }
      halo(x, yy + head, 18, 0, 1);
      halo(x, yy + head - 12, 12, 0, 0.6);
    }
    cord = `<path d="${wire}" fill="none" stroke="${C.line}" stroke-width="2"/><path d="${wire}" fill="none" stroke="${C.hi}" stroke-opacity=".3" stroke-width=".6" transform="translate(0 -.6)"/>`;
  }
  return { w: W, h: H, html: `<defs>${defs}</defs><g style="mix-blend-mode:screen">${glow}</g>${cord}${lamps}` };
}

// Redraws each strand at the section's real width, now and whenever the width changes.
const REDRAW = `const el=document.querySelector('.sl');if(el){const S=[...el.querySelectorAll('.sl-s')];let w=0;const d=()=>{const W=el.clientWidth;if(!W||W===w)return;w=W;S.forEach(s=>{const r=strand(s.dataset.k,W);s.setAttribute('viewBox','0 0 '+r.w+' '+r.h);s.innerHTML=r.html})};d();if('ResizeObserver' in window)new ResizeObserver(d).observe(el);else addEventListener('resize',d)}`;

// "See Them" opens the real pictures of a light, which slide in from the left edge of the page.
const SEE = `const L=document.querySelector('.sl');if(L){L.classList.add('sl-js');L.addEventListener('click',e=>{const b=e.target.closest('.sl-see');if(!b)return;L.classList.add('sl-go');const o=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',o);b.firstElementChild.textContent=o?'Hide Them':'See Them';document.getElementById(b.getAttribute('aria-controls')).classList.toggle('sl-open',o)})}`;

/**
 * The String Lighting catalog: every light as a drawn strand, with its + button and its real pictures.
 * `pages` is the set (or map) of paths that exist; a name links to its product page only if it is there.
 * button(href): the add button. pictures(href, group): the markup of its real photos.
 */
export function stringLights(pages, button = () => '', pictures = () => '') {
  const link = (text, href) => (pages?.has(href) ? `<a href="${href}">${esc(text)}</a>` : esc(text));
  const groups = GROUPS.map((g) => {
    const solo = g.items.length === 1 && !g.items[0][1];
    const rows = g.items.map(([style, label, href]) => {
      const r = style ? strand(style, 720) : null;
      const name = label ? `${g.name}, ${label}` : g.name;
      const id = `sl-p-${href.split('/').pop()}`;
      const shots = pictures(href, g.name);
      const see = shots ? `<button type="button" class="sl-see" aria-expanded="false" aria-controls="${id}"><span>See Them</span><span class="sr-only"> (${esc(name)})</span></button>` : '';
      const tools = button(href) || see ? `<span class="sl-b">${button(href)}${see}</span>` : '';
      const head = label || tools ? `<div class="sl-o">${label ? `<span class="sl-n">${link(label, href)}</span>` : ''}${tools}</div>` : '';
      return `${head}${r ? `<svg class="sl-s" data-k="${style}" viewBox="0 0 ${r.w} ${r.h}" role="img" aria-label="${esc(`A strand of ${name}`)}">${r.html}</svg>` : ''}${shots ? `<div class="sl-pop" id="${id}"><div class="sl-clip"><div class="sl-strip">${shots}</div></div></div>` : ''}`;
    }).join('');
    return `<li><h2>${solo ? link(g.name, g.items[0][2]) : esc(g.name)}</h2>${rows}</li>`;
  }).join('');
  return `<section class="sl" aria-label="String lighting styles"><ul>${groups}</ul></section><script>(()=>{${strand.toString()};${REDRAW};${SEE}})()</script>`;
}
