// Page templates. Each takes a content entry and returns
//   { html, bodyClass, closing, quoteBar }
// html is the markup that goes inside <main>. Returning null means the page
// uses the default layout: navy header, then the Markdown as prose.
import fs from 'node:fs';
import path from 'node:path';
import site from '../data/site.json';
import { allEntries, firstPhoto, latestPosts, trail as trailFor } from './entries.js';
import { photos, capDensity, coverVw } from './photos.js';
import { blocks, caption, cleanAlt, crumbs, cta, esc, fmtDate, friends, inline, pageHead, pic, prose } from './html.js';
import { BANDS, bandFor, floorFor } from './dance-floor.js';
import { BOOKING_SCALE, SUBSCRIBE_FORM, serviceGroup } from '../../server/lib/quote-form-data.js';
import { stringLights } from './string-lights.js';
import { stageBuilder, stageQuotePrefill } from './stage-builder.js';
import { silkFlorals } from './silk-florals.js';
import { drapeSwatchbook, quotePrefill } from './drape-swatchbook.js';
import { QUESTIONS, SCREENS, START, pickScreen } from './which-screen.js';
import { ledTruss, slug } from './led-truss.js';
import { addButton, productButton, productService, thumb } from './quote-services.js';
import { serviceIcon } from './service-icons.js';
import { FLOOR_LAMPS, FULL_HEIGHT, LAMP_BOX, LAMP_LIFT, SHOWROOM_JS, SHOWROOM_PATH, heightInches, lampCut, placard, standHeight } from './lamp-showroom.js';

const sentences = (s) => s.split(/(?<=[.?!])\s+/);

/** The photo a card shows for a page: its share image if we hold it, else the first photo in its body. */
function cardPhoto(entry) {
  const m = String(entry.data.og?.['og:image'] || '').match(/media\/([^/]+)/);
  const og = m ? decodeURIComponent(m[1]) : null;
  return og && photos[og] ? og : firstPhoto(entry);
}

function postCard(entry) {
  const d = entry.data;
  const id = cardPhoto(entry);
  const date = d.schema?.datePublished ? fmtDate(d.schema.datePublished) : '';
  return `<li><a href="${d.path}">${id ? pic(id, { alt: '', sizes: '(min-width: 62rem) 24rem, 100vw' }) : ''}<span class="ct"><span class="cd">${date}</span><span class="cn">${esc(d.h1[0] || d.title)}</span><span class="cs">${esc(d.description)}</span></span></a></li>`;
}

function productCard(entry, entries) {
  const d = entry.data;
  const id = cardPhoto(entry);
  const name = d.h1[0] || d.title.split(' | ')[0];
  return `<li><a href="${d.path}">${id ? pic(id, { alt: '', sizes: '(min-width: 62rem) 18rem, 50vw' }) : '<span class="noimg"></span>'}<span class="cn">${esc(name)}</span></a>${productButton(entry, entries, { mini: true })}</li>`;
}

// ---- product: fixture in a pool of light, name and buttons beside it, description and specs below
const SPEC = /\s*(Dimensions|Weight \(lbs\)|Color|Bulbs|Power|Wattage)\s+/;
async function product(entry, trail, h) {
  const add = productButton(entry, await allEntries());
  const bl = blocks(entry.body);
  const img = bl.find((b) => b[0] === 'img');
  let specs = '';
  const keep = [];
  for (const b of bl) {
    if (b[0] === 'img' || (b[0] === 'h' && b[1] === 1)) continue;
    if (b[0] === 'ul' && b[1].length === 1 && b[1][0].startsWith('Dimensions')) {
      const parts = b[1][0].split(SPEC);
      let rows = '';
      for (let i = 1; i + 1 < parts.length; i += 2) rows += `<div><dt>${esc(parts[i])}</dt><dd>${esc(parts[i + 1])}</dd></div>`;
      specs = `<div class="k-spec pd-spec"><h2>Specs</h2><dl>${rows}</dl></div>`;
    } else keep.push(b);
  }
  const h1 = `<${h.tag}${h.tag === 'h1' ? '' : ' class="h1"'}>${inline(h.text)}</${h.tag}>`;
  const actions = '<div class="actions"><a class="btn solid" href="/get-a-quote">Get A Quote</a>' + add + '<a class="btn" href="/catalog">Browse Catalog</a></div>';
  const photo = img ? `<figure class="px-pool">${pic(img[1], { alt: img[2], sizes: '(min-width: 62rem) 30rem, 22rem', eager: true })}</figure>` : '';
  const html = `<div class="px px1"><section class="px-stage"><div class="px-in">${crumbs(trail)}<div class="px-sg">${photo}<div class="px-t">${h1}${actions}</div></div></div></section><div class="px-in px-two"><div class="px-copy">${prose(keep)}</div>${specs}</div></div>`;
  return { html, bodyClass: 'prod pxo', quoteBar: false };
}

// ---- blog post: navy "lights down", numbered chapters, taped prints
function leadLi(h) {
  return h.replace(/<li>([\s\S]*?)<\/li>/g, (_, x) => {
    const a = x.split(/(?<=[.!?])\s+/);
    return `<li><b>${a[0]}</b>${a.length > 1 ? ' ' + a.slice(1).join(' ') : ''}</li>`;
  });
}
function post(entry, trail, h) {
  const d = entry.data;
  let rest = blocks(entry.body);
  const k = rest.findIndex((b) => b[0] === 'h' && b[1] === 1);
  if (k >= 0) rest = rest.slice(k + 1);
  let lede = '';
  if (rest[0]?.[0] === 'p') { lede = rest[0][1]; rest = rest.slice(1); }
  const date = d.schema?.datePublished ? `<p class="meta"><time datetime="${esc(d.schema.datePublished)}">${fmtDate(d.schema.datePublished)}</time></p>` : '';
  // The main photo moves up into the header as a taped print.
  const first = rest.find((b) => b[0] === 'img');
  if (first) rest = rest.filter((b) => b !== first);
  let head = pageHead(h.text, trail, { lede, extra: date, tag: h.tag });
  if (first) head = head.replace('<header class="ph">', '<header class="ph bq-hd"><div>').replace('</header>', `</div><div class="bq-ph">${prose([first])}</div></header>`);
  // One chapter per heading. Anything before the first heading joins the first chapter.
  let segs = [[]];
  for (const b of rest) { if (b[0] === 'h') segs.push([]); segs[segs.length - 1].push(b); }
  const pre = segs[0];
  segs = segs.slice(1);
  if (!segs.length) segs = [pre];
  else if (pre.length) segs[0] = [segs[0][0], ...pre, ...segs[0].slice(1)];
  let out = '';
  for (const sg of segs) {
    const imgs = sg.filter((b) => b[0] === 'img');
    const txt = sg.filter((b) => b[0] !== 'img');
    const body = `<div class="prose post bp">${leadLi(prose(txt))}</div>`;
    out += imgs.length
      ? `<section class="bq-ch has${imgs.length > 1 ? ' two' : ''}"><div class="bq-in">${body}<div class="bq-ph">${imgs.map((b) => prose([b])).join('')}</div></div></section>`
      : `<section class="bq-ch"><div class="bq-in">${body}</div></section>`;
  }
  return { html: `${head}<div class="bq-chs">${out}</div>${friends()}`, bodyClass: 'bpp bq bq11', closing: false };
}

// ---- blog index, category and tag listings
async function postListing(entry, trail, h) {
  const d = entry.data;
  let list = await latestPosts(Infinity);
  if (d.template === 'blog-category') list = list.filter((e) => (e.data.categories || []).includes(d.path));
  if (d.template === 'blog-tag') list = list.filter((e) => (e.data.tags || []).includes(d.path));
  // Line under the heading on the blog home page, supplied by the owner.
  const lede = d.template === 'blog-index' ? 'We design events. We set them up. We take them down. Then we come back here to talk about how much fun we had.' : '';
  return { html: `${pageHead(h.text, trail, { lede, tag: h.tag })}<ul class="posts big">${list.map(postCard).join('')}</ul>`, bodyClass: 'bgx' };
}

// ---- store category: product grid
async function storeCategory(entry, trail, h) {
  const entries = await allEntries();
  const cards = (entry.data.items || []).map((p) => entries.get(p)).filter(Boolean).map((e) => productCard(e, entries)).join('');
  return { html: `${pageHead(h.text, trail, { tag: h.tag })}<ul class="prods">${cards}</ul>` };
}

// ---- FAQ: first heading is the lede, each following heading opens its answer
function faq(entry, trail, h) {
  const bl = blocks(entry.body);
  const hs = bl.map((b, i) => (b[0] === 'h' ? i : -1)).filter((i) => i >= 0);
  if (hs.length < 2) return null;
  const outro = bl[bl.length - 1][0] === 'p' && hs[hs.length - 1] < bl.length - 2 ? bl[bl.length - 1] : null;
  const end = outro ? bl.length - 1 : bl.length;
  let o = '';
  hs.slice(1).forEach((n, a) => {
    const next = hs[a + 2] ?? end;
    o += `<details${a === 0 ? ' open' : ''}><summary><h2>${inline(bl[n][2])}</h2></summary>${prose(bl.slice(n + 1, next))}</details>`;
  });
  return { html: `${pageHead(h.text, trail, { lede: bl[hs[0]][2], tag: h.tag })}<div class="faq">${o}${outro ? `<p class="out">${inline(outro[1])}</p>` : ''}</div>` };
}

// ---- package pricing: every look with its price on a strip of tape, lowest first
function packages(entry, trail, h) {
  const bl = blocks(entry.body);
  const firstImg = bl.findIndex((b) => b[0] === 'img');
  const intro = bl.slice(0, firstImg).filter((b) => b[0] === 'p');
  const looks = [];
  for (let i = firstImg; i < bl.length; i++) {
    if (bl[i][0] === 'img' && bl[i + 1]?.[0] === 'p' && /^\$[\d,]+$/.test(bl[i + 1][1])) looks.push([Number(bl[i + 1][1].replace(/\D/g, '')), bl[i], bl[i + 1][1]]);
  }
  looks.sort((a, b) => a[0] - b[0]);
  const cards = looks.map(([, img, price], k) => `<li><figure>${pic(img[1], { alt: img[2], sizes: '(min-width: 62rem) 24rem, 50vw', eager: k < 3 })}<figcaption>${esc(price)}</figcaption></figure>${addButton({ id: `look:${img[1]}`, name: `Package look, ${price}`, service: 'Package looks', href: entry.data.path, img: thumb(img[1]), spec: cleanAlt(img[2]), one: true }, { mini: true })}</li>`).join('');
  const html = `${pageHead(h.text, trail, { lede: intro[0]?.[1], tag: h.tag })}${intro[1] ? `<p class="pk-cat">${inline(intro[1][1])}</p>` : ''}<ul class="pk-grid">${cards}</ul>`;
  return { html, bodyClass: 'pkp' };
}

// ---- contact: the back of a postcard
const CONTACT_PHOTO = 'a16fb7_0ac2079ce2cb4034bb0b3e43ce048cb0~mv2.jpg';
function contact(entry, trail, h) {
  const intro = blocks(entry.body).find((b) => b[0] === 'p')?.[1] || '';
  const s = sentences(intro);
  const rows = [
    ['Phone:', site.phone, `tel:${site.phone}`],
    ['Instagram:', '@weddinglightingco', site.social[0].href],
    ['Email:', 'Info@weddinglightingco.com', 'mailto:Info@weddinglightingco.com'],
  ].map(([a, v, u]) => `<div><dt>${a}</dt><dd><a href="${u}">${esc(v)}</a></dd></div>`).join('')
    + '<div><dt>Admin Office (No Appointments):</dt><dd>1535 West Ave Richmond VA Suite 13</dd></div>';
  const html = `${pageHead('CONTACT US', trail, { lede: s.slice(0, 2).join(' '), tag: h.tag })}<section class="cn-pc"><div class="cn-post"><figure>${pic(CONTACT_PHOTO, { alt: '', sizes: '(min-width: 62rem) 30rem, 100vw', eager: true })}</figure><div class="cn-back"><span class="cn-stamp" aria-hidden="true"></span><p class="cn-mark">${site.areasLine}</p><dl>${rows}</dl></div></div><p class="cn-after">${esc(s.slice(2).join(' '))}</p></section>`;
  return { html, bodyClass: 'ctp ctp5', closing: false };
}


// ---- shared pieces for the home, services and catalog pages
const STARS = '<span class="stars" role="img" aria-label="5 Star Google reviews">★★★★★</span>';
const photoUrl = (id) => (photos[id] ? `/media/${photos[id].fallback || photos[id].file}` : '');
// The first slide of a slideshow that opens the page is its largest paint, so it gets a srcset of
// WebP sizes (every current browser reads WebP) instead of the single 1200 px JPEG. The slideshow
// script drops the srcset before it shows the next slide, which comes from the plain src.
const heroSrcset = (id, sizes) => {
  const p = photos[id];
  if (!p?.webp?.length) return '';
  return ` srcset="${p.webp.map(([w, f]) => `/media/${f} ${w}w`).join(', ')}" sizes="${capDensity(sizes)}"`;
};
const stem = (id) => id.replace(/~mv2/, '').replace(/\.[a-z0-9]+$/i, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase();

const FEATURED = [['Brides', 263, 64], ['Virginia Weddings', 263, 102], ['Carats & Cake', 230, 86], ['MunaLuchi Bride', 253, 88],
  ['Style Me Pretty', 285, 84], ['WedVibes', 244, 23], ['Maharani Weddings', 284, 87], ['Richmond Weddings', 273, 76]];
const featured = () => `<section class="featured"><h2>FEATURED</h2><ul class="logos">${FEATURED.map(([a, w, h], n) => `<li><img src="/img/featured/f${n + 1}.webp" alt="${esc(a)}" width="${w}" height="${h}" loading="lazy"></li>`).join('')}</ul></section>`;

/** The service cards on /services: photo, name, description, link. */
function serviceCards(bl) {
  const out = [];
  for (let i = 0; i + 3 < bl.length; i++) {
    if (bl[i][0] === 'img' && bl[i + 1][0] === 'h' && bl[i + 3][0] === 'link') {
      out.push({ img: bl[i], name: bl[i + 1][2], text: bl[i + 2][1], label: bl[i + 3][1], href: bl[i + 3][2] });
      i += 3;
    }
  }
  return out;
}
/** A service card's drawing, the same on the home page, /services and the quote form; its picture if it has none. */
const cardIcon = (c) => serviceIcon(c.name) || pic(c.img[1], { alt: '', sizes: '8rem' });
// Discipline colour for each service (lights blue, decor green, AV red, drapes magenta): serviceGroup()
// in server/lib/quote-form-data.js, shared with the notification email.

// ---- home
const HERO = [
  ['a16fb7_eb019a8fec284cbfb21d0b8c6fa4f89a~mv2.jpg', 'twinkle light canopy in a clear top tent for a wedding at virginia house in richmond', ''],
  ['wlc_bistro-dinner-maddie-joey.jpg', 'Bistro lights on poles over long dinner tables at dusk with mountains behind', 'hx h2'],
  ['a16fb7_e29af5fcee384f189a44367bafad7f74~mv2.jpg', 'Mirrored disco balls and green garlands under a white tent ceiling with string lights', 'hx h3'],
  ['wlc_dover-hall-chandeliers.jpg', 'Three crystal chandeliers over a reception table with flowers at Dover Hall', 'hx h4'],
  ['wlc_draped-ceremony-strassers.jpg', 'Wedding ceremony under a hydrangea arch in front of swagged champagne drapes', 'hx h5'],
  ['a16fb7_36c036f4c13848dbadff5b21896dc4a2~mv2.jpg', 'rattan chandeliers pendants and lanterns for garden wedding maymont virginia', 'hx h6'],
];
const INTRO = [
  ['lighting, drapes, decor & more', "Find expert advice, exquisite designs, high quality rentals, and experienced industry insight for your event. Our lighting, decor & AV pros will bring your event vision to life with a turn-key solutions that meet and exceed your expectations. We can't wait to talk about your ideas, here's how we can help.", 'Services', '/services'],
  ['find something you love', "Our team has helped design and implement thousands of thoughtful & creative lighting designs, decor treatments, & turn-key AV solutions that perfectly fit out clients' needs. Customers praise our creative event designers, flexible, experienced techs, and responsive sales staff.", 'Reviews', '/reviews'],
  ['special events, weddings, & parties', 'Our team of skilled designers and technicians have experience with weddings, meetings, proms, mitzvahs, galas, & fundraising events. Bring us your event of any size and we will help you curate a distinctive ambience for you and your guests to enjoy.', 'Gallery', '/portfolio'],
];
const BANNERS = [
  ['EXPERT', 'production to magnify your brand', '/services', 'a16fb7_e7ec7767c1fc41dca5bb2dd0cad26c91~mv2.jpg'],
  ['RENTALS', 'lighting & decor that perfectly fits your vibe', '/catalog', 'a16fb7_a8fbfed6a6e04faf9118be08eaa48303~mv2.jpg'],
  ['DESIGNS', 'that excede all expectation', '/venue', 'a16fb7_fe3609d0bd0b4792b65d8141d5ebcbb5~mv2.jpg'],
  ['SUPPORT', 'for the designs of your dreams', null, 'a16fb7_31dd89c22bfa4dc4b465d985b258e73d~mv2.jpg'],
];
async function home(entry, trail, h) {
  const entries = await allEntries();
  const bl = blocks(entry.body);
  const h1 = `<h1>${inline(h.text)}</h1>`;
  const txt = `<p class="sub">lighting·decor·drapes·av</p>${h1}<p class="rating">${STARS}Based on 87+ <a href="/reviews">Reviews on Google</a></p><div class="actions"><a class="btn solid" href="/get-a-quote">Get A Quote</a><a class="btn" href="/catalog">Browse Catalog</a><a class="btn" href="/services">Explore Services</a></div>`;
  const slides = HERO.map(([id, alt, cls], n) => pic(id, { alt, cls, eager: n === 0, sizes: '(min-width: 62rem) 60vw, 100vw' })).join('');
  const hero = `<section class="hero"><img class="badge" src="/img/badge.webp" alt="" width="480" height="480"><div class="txt">${txt}</div><div class="pic"><p class="locs">${site.areasLine}</p>${slides}<input class="hp" type="checkbox" aria-label="Pause photo changes"></div></section>`;
  const intro = `<section class="intro"><h2>The Wedding Lighting Company</h2><div class="cols">${INTRO.map(([h, p, label, href]) => `<div><h3>${esc(h)}</h3><p>${esc(p)}</p><a class="lnk" href="${href}">${label}</a></div>`).join('')}</div></section>`;
  const bans = `<section class="banners">${BANNERS.map(([a, b, href, id]) => `${href ? `<a class="ban" href="${href}">` : '<div class="ban">'}${pic(id, { alt: '', sizes: `(min-width: 62rem) ${coverVw(id, 25, 3 / 4)}, ${coverVw(id, 50, 2 / 3)}` })}<span class="bt"><b>${a}</b><span>${esc(b)}</span></span>${href ? '</a>' : '</div>'}`).join('')}</section>`;
  const k = bl.findIndex((b) => b[0] === 'raw' && b[1].includes('about'));
  const ab = k >= 0 ? bl.slice(k + 1) : [];
  const aimg = ab.find((b) => b[0] === 'img');
  const about = aimg ? `<section class="about"><figure>${pic(aimg[1], { alt: 'wedding decorators' })}</figure><div>${prose(ab.filter((b) => b[0] !== 'img' && b[0] !== 'raw'))}</div></section>` : '';
  const cards = serviceCards(blocks(entries.get('/services').body));
  const tiles = `<section class="svct"><h2>Services</h2><ul>${cards.map((c) => `<li><a class="${serviceGroup(c.name)} qk-${serviceGroup(c.name)}" href="${c.href}">${cardIcon(c)}<span>${inline(c.name)}</span></a></li>`).join('')}</ul></section>`;
  return { html: `${hero}${intro}<div class="fband">${featured()}</div>${bans}${cta()}${about}${tiles}`, bodyClass: 'home', closing: false };
}

// ---- services
const SERVICE_BAND = {
  Chandeliers: ['a16fb7_36c036f4c13848dbadff5b21896dc4a2~mv2.jpg', 'rattan chandeliers pendants and lanterns for garden wedding maymont virginia'],
  'Decor Lighting': ['a16fb7_b75aac01b2954f8480184c0079bff80c~mv2.jpg', 'Wireless lamps illuminate a silent auction at ACCA shriners Center'],
  Drapes: ['a16fb7_71c012443fef449299dc3ae33686b904~mv2.jpg', 'drape door archways bolling haxall house'],
  'Dance Floor Lighting': ['a16fb7_bb9ac2c3f9ca41f0adef2b2cba412822~mv2.jpg', 'disco mirror ball decor rental for wedding'],
  Gobos: ['a16fb7_2a99912274c243c39a3703f316747b19~mv2.jpg', 'HD starry night projections science museum of virginia'],
  'Silk Florals & Trees': ['a16fb7_6588838e1b074ab3b534b50f117427c7~mv2.jpg', 'rattan and silk florals maymont nature center'],
  Uplighting: ['a16fb7_fda6905df6b544d383ecb12b1761fc95~mv2.jpg', 'cool and warm wedding uplighting at science museum of virginia'],
  'LED Dance Floor': ['a16fb7_843bce82816247059b42973b21935ca7~mv2.jpg', 'RED LED Dance Floor for a concert event'],
  Decor: ['a16fb7_eb914fbb130040de88b4a978d2da77b9~mv2.jpg', 'greenery and lighting centerpiece hung over the entire dance floor'],
  'String Lighting': ['a16fb7_8c8fa4a1d16f4414b4ad9ca16d77ec11~mv2.jpg', 'Bistro Lighting over the wedding reception area at Wintergreen; Nellysford, Virginia'],
  'Pin Spots': ['a16fb7_b89c9d7696cd49e4ab98e5007298b28e~mv2.jpg', 'pin spots lights john marshall ballroom'],
  'Special Effects': ['a16fb7_71aafeb5650c4f48b1afe45f3fa14ecf~mv2.jpg', 'Wedding special effects confetti blast wedding decor trends 2024'],
  Video: ['a16fb7_11544e25cf0f404abb99e3d7420ba2e5~mv2.jpg', 'custom branding texture projections for corporate event'],
};
// Changes the photo and the service name every three seconds. Stops for reduced motion or when paused.
const BAND_JS = `<script>(()=>{if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const s=document.querySelector('.svb'),D=JSON.parse(s.dataset.s),[a,b]=s.querySelectorAll('img'),l=s.querySelector('.svn a'),p=s.querySelector('.hp');let i=0,t=0;let seen=0;new IntersectionObserver(e=>{seen=e[0].isIntersecting}).observe(s);setInterval(()=>{if(p.checked||!seen||document.hidden)return;const d=D[i=(i+1)%D.length],n=new Image;n.onload=()=>{const f=t?a:b;f.src=d[0];f.alt=d[1];b.style.opacity=t?0:1;t=!t;l.textContent=d[2];l.href=d[3]};n.src=d[0]},3000)})()</script>`;
function serviceBand(cards) {
  const D = cards.filter((c) => SERVICE_BAND[c.name] && photoUrl(SERVICE_BAND[c.name][0])).map((c) => [photoUrl(SERVICE_BAND[c.name][0]), SERVICE_BAND[c.name][1], c.name, c.href]);
  if (!D.length) return '';
  const f = D[0];
  return `<section class="svb" data-s="${esc(JSON.stringify(D))}"><div class="svt"><h2>Services</h2><p class="svn"><a href="${f[3]}">${esc(f[2])}</a></p><input class="hp" type="checkbox" aria-label="Pause photo changes"></div><div class="svp"><img src="${f[0]}" alt="${esc(f[1])}" loading="lazy" decoding="async"><img alt="" decoding="async"></div></section>${BAND_JS}`;
}
// Four things to know, each linking to the post or page it comes from. Wording agreed with the owner.
const FACTS = [
  ['Since most high-end professional wireless uplights will last as long as 8 hours, wireless lighting has become standard for weddings.', '/post/here-are-things-you-need-to-know-about-wedding-lighting'],
  ['Warm, dim light relaxes a room and gets people talking. Shift to deeper color once the music starts and the same room feels like a party.', '/post/complete-guide-to-wedding-lighting-cost'],
  ['Key light puts the focus where you want it, like a pin spot on the cake. Fill light softens everything around it so the room glows. You want both.', '/pin-spots', 'Pin Spots'],
  ['Renting decor for a simple venue usually costs less than booking one that’s already decorated.', '/post/using-decor-rentals-for-weddings'],
];
async function facts() {
  const entries = await allEntries();
  const items = FACTS.map(([text, href, label], n) => {
    const e = entries.get(href);
    return `<li><b>${n + 1}</b><p>${esc(text)}</p><a href="${href}">${esc(label || e?.data.h1[0] || '')}</a></li>`;
  }).join('');
  return `<section class="fx"><h2>What do I need to know about event lighting?</h2><ol>${items}</ol></section>`;
}
// On the Catalog page instead. The entry stays in services.md: the quote form's tiles are read from it.
const IN_CATALOG = new Set(['/led-dance-floor']);
async function services(entry, trail, h) {
  const bl = blocks(entry.body);
  const lede = bl.find((b) => b[0] === 'p')?.[1];
  const cards = serviceCards(bl).filter((c) => !IN_CATALOG.has(c.href));
  const list = cards.map((c) => `<li><a class="ico qk-${serviceGroup(c.name)}" href="${c.img[3] || c.href}" aria-label="${esc(String(c.name).replace(/[*_`\\]/g, ''))}">${cardIcon(c)}</a><h2>${inline(c.name)}</h2><p>${inline(c.text)}</p><a class="lnk" href="${c.href}">${esc(c.label)}</a></li>`).join('');
  return { html: `${pageHead(h.text, trail, { lede, tag: h.tag })}<ul class="svcs">${list}</ul>${await facts()}${serviceBand(cards)}`, closing: false };
}

// ---- catalog home
// Share of crew hours by job. Placeholder figures until the owner supplies real ones.
const TIME = [['Uplighting', 'li', 14], ['Bistro Lights', 'li', 12], ['Drape Canopy', 'dr', 9], ['Chandeliers & Pendants', 'li', 8], ['Drape Backdrop', 'dr', 7], ['Video Wall', 'av', 6], ['Pin Spotting', 'li', 5], ['Line Array', 'av', 5], ['Hanging Florals & Vines', 'de', 4], ['Drape Wall', 'dr', 4], ['Gobos', 'li', 3], ['LED Dance Floor', 'de', 3], ['Ground PA', 'av', 3], ['Staging & Risers', 'av', 2.5], ['Projectors', 'av', 2], ['Table & Floor Lamps', 'li', 2], ['Greenery & Garland', 'de', 2], ['Drape Arches', 'dr', 1.5], ['Microphones & Wireless', 'av', 1.5], ['Atmospherics & FX', 'li', 1.5], ['Silk Trees & Topiary', 'de', 1], ['Projection Screens', 'av', 1], ['TVs & Monitors', 'av', 0.8], ['DJ Equipment', 'av', 0.7], ['Dance Floor', 'de', 0.5]];
// Figures from the owner, 22 November 2026.
const TIME_STATS = [['360,000', 'feet of string lights run'], ['5,432', 'uplights placed'], ['1,643', 'chandeliers flown'], ['1,453', 'events set up by our staff'], ['603,998', 'square feet of drapes hung']];
export function timeChart({ heading = 'What we spend our time doing', stats = true } = {}) {
  const max = Math.max(...TIME.map((x) => x[2]));
  const row = ([n, c, v]) => `<li class="${c}" title="${esc(n)}: ${v}%"><span class="tn">${esc(n)}</span><span class="tb"><i style="width:${(v / max * 100).toFixed(1)}%"></i></span><span class="tv">${v}%</span></li>`;
  const panels = [['li', 'Lights'], ['dr', 'Drapes'], ['av', 'AV'], ['de', 'Decor']].map(([c, name]) => {
    const rows = TIME.filter((x) => x[1] === c);
    const total = Math.round(rows.reduce((a, x) => a + x[2], 0) * 10) / 10;
    return `<section class="${c}"><h3><i></i>${name}<b>${total}%</b></h3><ol class="tmc1">${rows.map(row).join('')}</ol></section>`;
  }).join('');
  const st = stats ? `<ul class="tms">${TIME_STATS.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}</ul>` : '';
  return `<section class="tm tq tq2"><h2>${esc(heading)}</h2>${st}<div class="tq-pan">${panels}</div></section>`;
}
// Email sign-up, shared with src/components/SubscribeForm.astro (server/lib/quote-form-data.js).
const SUBSCRIBE = SUBSCRIBE_FORM;
// Discipline of each of the eight newest products, in page order.
const NEWEST = ['de', 'li', 'li', 'li', 'de', 'de', 'de', 'li'];
// Card photos for pages whose share photo is the company's general one.
const CATALOG_PHOTO = { '/uplighting': 'a16fb7_fda6905df6b544d383ecb12b1761fc95~mv2.jpg', '/pin-spots': 'a16fb7_b89c9d7696cd49e4ab98e5007298b28e~mv2.jpg', '/live-audio': 'a16fb7_f43aa8e2176a420fab49ad42f58ae326~mv2.jpg' };
async function catalog(entry, trail, h) {
  const entries = await allEntries();
  const bl = blocks(entry.body);
  const lede = bl.find((b) => b[0] === 'p')?.[1];
  const cards = bl.filter((b) => b[0] === 'link').map(([, label, href]) => {
    // These pages have no card photo of their own that shows the product, so the card keeps the one from the page it used to link to.
    const e = entries.get({ '/stages': '/product-page/bil-jax-staging-system', '/silk-florals': '/catalog/silk-florals-catalog' }[href] || href);
    const id = CATALOG_PHOTO[href] || (e && cardPhoto(e));
    return `<li><a href="${href}">${id ? pic(id, { alt: '', sizes: '(min-width: 62rem) 24rem, 50vw' }) : '<span class="noimg"></span>'}<span class="cn">${esc(label)}</span></a></li>`;
  }).join('');
  // Cut-out product photos live in public/img/newest, named after the photo ID.
  const newest = bl.filter((b) => b[0] === 'img').slice(0, 8).map((b, n) => `<span class="d-${NEWEST[n]}"><img src="/img/newest/${stem(b[1])}.webp" alt="${esc(b[2].startsWith('for a picture') ? '' : cleanAlt(b[2]))}" loading="lazy" decoding="async"></span>`).join('');
  const html = `${pageHead(h.text, trail, { lede, tag: h.tag })}<ul class="cats">${cards}</ul><section class="rel nw2"><h2>Newest Products</h2><div class="nwg">${newest}</div></section>${SUBSCRIBE}${cta()}${timeChart()}`;
  return { html, bodyClass: 'cx cx4 cxw', closing: false };
}

// ---- reviews
function reviews(entry, trail, h) {
  const bl = blocks(entry.body);
  let o = '';
  for (let i = 0; i + 2 < bl.length; i++) {
    if (bl[i][0] === 'img' && bl[i + 1][0] === 'h' && bl[i + 2][0] === 'p') {
      const name = esc(bl[i + 1][2]).replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" rel="noopener">$1</a>');
      o += `<li>${pic(bl[i][1], { alt: bl[i][2], sizes: '(min-width: 62rem) 20rem, 100vw' })}<blockquote><p>${inline(bl[i + 2][1])}</p></blockquote><p class="who">${STARS}${name}</p></li>`;
      i += 2;
    }
  }
  return { html: `${pageHead(h.text, trail, { tag: h.tag, extra: `<p class="rating">${STARS}Based on 87+ Reviews on Google</p>` })}<ul class="revs">${o}</ul>` };
}

// ---- service page: photo band, optional fact tiles, the copy as large panels with a photo each
// A photograph we hold files for. Drawn icons (PNG, SVG) and photos missing from the manifest are left out.
const isPhoto = (b) => b[0] === 'img' && !/\.(png|svg|gif)$/i.test(b[1]) && Boolean(photos[b[1]]);
// Services you can ask for that have no catalog items of their own: the page itself goes in the quote.
const SERVICE_ONLY = { '/uplighting': 'Uplighting', '/pin-spots': 'Pin Spots', '/gobos': 'Gobos', '/dance-floor-lighting': 'Dance Floor Lighting', '/live-audio': 'Live Audio' };
const splitFirst = (x) => { const a = x.split(/(?<=[.!?])\s+/); return [a[0], a.slice(1).join(' ')]; };
// Pages laid out by their captioned photos: each one closes a panel, and every other photo goes in two strips.
const BY_PHOTO = new Set(['/drapery']);
// below: markup placed under the copy panels, above the buttons (the strands of lights on /string-lighting).
// lead: picks the panels that stay above that markup; the others follow it. Without it, every panel stays above.
async function service(entry, trail, h, { below = '', lead = () => true } = {}) {
  const entries = await allEntries();
  const d = entry.data;
  const bl = blocks(entry.body).filter((b) => !(b[0] === 'h' && b[1] === 1));
  const imgs = bl.filter(isPhoto);
  const paras = bl.filter((b) => b[0] === 'p');
  if (!paras.length) return null;
  // The first sentence is the lede; the rest of that paragraph opens the copy.
  const [lede, restOfFirst] = splitFirst(paras[0][1]);
  // Photo band: six photos spread through the set. The others go beside the panels.
  const pickFilm = imgs.length >= 10 ? [1, 5, 9, 0, 2, 7] : [0, 1, 2, 3, 4, 5];
  const byPhoto = BY_PHOTO.has(d.path);
  // Some of these photos are PNG files; only the drawn icon is left out.
  const plainImgs = bl.filter((x) => x[0] === 'img' && !x[4] && photos[x[1]] && !/ icon$/i.test(x[2]));
  const half = Math.ceil(plainImgs.length / 2);
  const film = byPhoto ? plainImgs.slice(0, half) : pickFilm.map((k) => imgs[k]).filter((x) => x && !x[4]);
  const film2 = byPhoto ? plainImgs.slice(half) : [];
  let side = byPhoto ? [] : imgs.filter((x) => !film.includes(x) && !x[4]);
  if (!byPhoto && imgs.length >= 11 && side.includes(imgs[10])) side = [imgs[10], ...side.filter((x) => x !== imgs[10])];
  // Panels: a heading starts one; a paragraph without a heading becomes one, titled by its first sentence.
  const panels = [];
  let moreHeading = '';
  let open = null;
  const links = [];
  for (const b of bl) {
    if (b[0] === 'img' && b[4] && panels.length) { panels[panels.length - 1].photo = b; if (byPhoto) open = null; continue; }
    if (b[0] === 'img' || b[0] === 'raw') continue;
    if (b[0] === 'link') { links.push(b); continue; }
    if (b[0] === 'h') {
      if (/^MORE\b/i.test(b[2])) { moreHeading = b[2]; open = null; continue; }
      open = { title: b[2], body: [] };
      panels.push(open);
      continue;
    }
    if (b[0] === 'p') {
      const text = b === paras[0] ? restOfFirst : b[1];
      if (!text) continue;
      if (open) { open.body.push(['p', text]); continue; }
      const [t, r] = splitFirst(text);
      panels.push({ title: t, body: r ? [['p', r]] : [] });
      if (byPhoto) open = panels[panels.length - 1];
      continue;
    }
    if (open) open.body.push(b); else if (panels.length) panels[panels.length - 1].body.push(b); else panels.push({ title: '', body: [b] });
  }
  const fig = (x) => `<figure class="fig"><span class="bq-im">${pic(x[1], { alt: x[2], sizes: '(min-width: 62rem) 34rem, 100vw' })}</span>${caption(x[4])}</figure>`;
  const chapter = (p, k) => {
    const photo = p.photo || side[k];
    const body = `<div class="prose post bp">${p.title ? `<h3>${inline(p.title)}</h3>` : ''}${prose(p.body)}</div>`;
    return photo
      ? `<section class="bq-ch has"><div class="bq-in">${body}<div class="bq-ph">${fig(photo)}</div></div></section>`
      : `<section class="bq-ch"><div class="bq-in">${body}</div></section>`;
  };
  // Each panel keeps the photo it had before any were moved under the markup.
  const group = (keep) => { const o = panels.map((p, k) => (keep(p) ? chapter(p, k) : '')).join(''); return o ? `<div class="bq-chs">${o}</div>` : ''; };
  const strip = (set, first) => (set.length >= 3 ? `<div class="ab-film sv-film${byPhoto ? ' sv-five' : ''}${first ? '' : ' sv-mid'}">${set.map((x, k) => pic(x[1], { alt: x[2], sizes: '(min-width: 62rem) 20vw, 50vw', eager: first && k === 0 })).join('')}</div>` : '');
  const filmHtml = strip(film, true);
  // The second strip follows the first panel; the panels after it carry on the numbering.
  const copy = film2.length >= 3
    ? `<div class="bq-chs">${chapter(panels[0], 0)}</div>${strip(film2, false)}<div class="bq-chs bq-on">${panels.slice(1).map((p, k) => chapter(p, k + 1)).join('')}</div>`
    : group(lead);
  const tiles = d.facts?.length ? `<ol class="sv-tiles">${d.facts.map((x, k) => `<li><b>${k + 1}</b><p>${esc(x)}</p></li>`).join('')}</ol>` : '';
  const btns = `<div class="actions sv-act"><a class="btn solid" href="/get-a-quote">Get A Quote</a>${SERVICE_ONLY[d.path] ? addButton({ id: `service:${d.path}`, name: SERVICE_ONLY[d.path], service: SERVICE_ONLY[d.path], href: d.path, one: true }) : ''}${links.map((x) => `<a class="btn" href="${x[2]}">${esc(x[1])}</a>`).join('')}</div>`;
  const related = (d.related || []).map((p) => entries.get(p)).filter(Boolean);
  const rel = related.length ? `<section class="rel">${moreHeading ? `<h2>${inline(moreHeading)}</h2>` : ''}<ul class="posts">${related.map(postCard).join('')}</ul></section>` : '';
  const html = `${pageHead(h.text, trail, { lede, tag: h.tag })}${filmHtml}${tiles}${copy}${below}${group((p) => !lead(p))}${btns}${rel}`;
  return { html, bodyClass: 'sv sv9 sv11 bpp bq bq8', closing: false };
}
// ---- LED dance floor: the four floors as drawn panels, then a slider that sizes the floor to the party.
// The floors are drawn here (SVG patterns, one panel each), not photographed: we hold no cut-out photo of each.
// Key, name, and the line under it (stand-in copy until the owner approves it).
const DF_KINDS = [
  ['infinity', 'Infinity', 'Mirrored panels. The lights look like they run down forever.'],
  ['glow', 'Glow', 'Frosted panels, lit edge to edge.'],
  ['video', 'Video', 'A screen you dance on.'],
  ['sparkle', 'Sparkle', 'Warm white twinkle under your feet.'],
];
// The largest floor the slider reaches; the drawing is laid out against it.
const DF_MAX = floorFor(BANDS[BANDS.length - 1].max);
const dfBox = (inset) => `x="${inset}" y="${inset}" width="${100 - 2 * inset}" height="${100 - 2 * inset}" fill="none"`;
// A square of round dots: a dashed outline whose dashes have no length and round ends. Nine dots a side.
const dfRing = (inset, w, op) => `<rect ${dfBox(inset)} stroke="#8fb6ff" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="0 ${((100 - 2 * inset) / 9).toFixed(3)}" opacity="${op}"/>`;
// The sparkle panel: warm white points scattered over a mirror, each with a short reflection trailing below it.
// The scatter is the same on every build (a fixed seed). The points are in two groups that twinkle in turn.
const dfSparkle = () => {
  let s = 20261130;
  const rnd = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const groups = ['', ''];
  for (let n = 0; n < 54; n++) {
    const x = (6 + rnd() * 88).toFixed(1);
    const y = 5 + rnd() * 80;
    const r = 0.8 + rnd() * 1.5;
    const tail = 3 + rnd() * 9;
    const col = rnd() < 0.35 ? '#fff6dc' : '#ffd27a';
    groups[n % 2] += `<path d="M${x} ${y.toFixed(1)}v${tail.toFixed(1)}" stroke="${col}" stroke-width="${(r * 0.9).toFixed(2)}" stroke-linecap="round" opacity=".3"/><circle cx="${x}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="${col}"/>`;
  }
  return groups.map((g, k) => `<g class="df-tw${k + 1}">${g}</g>`).join('');
};
const dfPattern = (k, inner) => `<pattern id="df-p-${k}" width="1" height="1" patternUnits="userSpaceOnUse" viewBox="0 0 100 100">${inner}</pattern>`;
const DF_RINGS = [[8, 5.6, 1], [18, 4.5, 0.92], [26, 3.6, 0.78], [32.5, 2.8, 0.62], [37.5, 2.1, 0.45], [41, 1.5, 0.3]];
const DF_DEFS = `<svg class="df-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs><radialGradient id="df-g-glow"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#eef3ff"/><stop offset="1" stop-color="#c9d8fb"/></radialGradient><radialGradient id="df-g-sparkle"><stop offset="0" stop-color="#4a3410"/><stop offset="1" stop-color="#1c1305"/></radialGradient>${[
  dfPattern('infinity', `<rect width="100" height="100" fill="#04050c"/>${DF_RINGS.map((r) => dfRing(...r)).join('')}<rect ${dfBox(1)} stroke="#000" stroke-width="2.5"/>`),
  dfPattern('glow', `<rect width="100" height="100" fill="url(#df-g-glow)"/><rect ${dfBox(0.6)} stroke="#8d9bc4" stroke-width="1.2"/>`),
  dfPattern('video', `<rect ${dfBox(0.4)} stroke="#000" stroke-opacity=".4" stroke-width=".8"/>`),
  dfPattern('sparkle', `<rect width="100" height="100" fill="url(#df-g-sparkle)"/>${dfSparkle()}<rect ${dfBox(1.2)} stroke="#0d0903" stroke-width="2.4"/>`),
].join('')}</defs></svg>`;
// Sizes the floor from the slider. F is floorFor, the same function the build uses, inlined. Without
// scripting the slider is hidden and the five party sizes are listed with their floors.
const DF_JS = `<script>(()=>{const s=document.querySelector('.df-sz');if(!s)return;const F=${floorFor.toString()},B=${JSON.stringify(BANDS.map((b) => [b.min, b.max]))},L=B.length-1;const g=s.querySelector('#df-g'),st=s.querySelector('.df-stage'),q=c=>s.querySelector(c),bs=[...s.querySelectorAll('.df-bands button')];const up=()=>{const v=+g.value,f=F(v);st.style.setProperty('--c',f.cols);st.style.setProperty('--r',f.rows);q('.df-gn').textContent=v>=B[L][1]?v+'+':v;q('.df-w').textContent=f.width+' ft';q('.df-d').textContent=f.depth+' ft';q('.df-o-size').textContent=f.width+' \\u00d7 '+f.depth+' ft';q('.df-o-pan').textContent=f.cols*f.rows;q('.df-o-dan').textContent=f.dancers;q('.df-cap').hidden=!f.capped;bs.forEach((b,i)=>b.setAttribute('aria-pressed',v>=B[i][0]&&(v<=B[i][1]||i==L)))};g.addEventListener('input',up);bs.forEach((b,i)=>b.addEventListener('click',()=>{g.value=Math.round((B[i][0]+B[i][1])/2);up()}));s.classList.add('df-js');up()})()</script>`;
async function danceFloor(entry, trail, h) {
  const out = await service(entry, trail, h);
  if (!out) return null;
  const start = 100;
  const f = floorFor(start);
  const tile = (k) => `<span class="df-tile df-k-${k}"><svg viewBox="0 0 1 1" aria-hidden="true" focusable="false"><rect width="1" height="1" fill="url(#df-p-${k})"/></svg></span>`;
  const opts = `<section class="df-opts" aria-labelledby="df-oh"><h2 id="df-oh">Pick your floor</h2><div class="df-ol" role="radiogroup" aria-labelledby="df-oh">${DF_KINDS.map(([k, name, line], n) => `<label class="df-o"><input type="radio" name="df-kind" id="df-s-${k}" value="${k}"${n === 0 ? ' checked' : ''}>${tile(k)}<span class="df-n">${name}</span><span class="df-s">${esc(line)}</span></label>`).join('')}</div></section>`;
  const floorSvg = `<svg class="df-sv" viewBox="0 0 ${DF_MAX.cols} ${DF_MAX.rows}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${DF_KINDS.map(([k]) => `<rect class="df-r-${k}" width="${DF_MAX.cols}" height="${DF_MAX.rows}" fill="url(#df-p-${k})"/>`).join('')}</svg>`;
  const size = (x) => `${x.width} × ${x.depth} ft`;
  const bands = BANDS.map((b, i) => `<li><button type="button" aria-pressed="${bandFor(start) === i}">${b.label}</button><span class="df-bs">${size(floorFor(b.max))}</span></li>`).join('');
  const sizer = `<section class="df-sz" aria-labelledby="df-sh"><h2 id="df-sh">How big is the party?</h2><p class="df-gc"><span class="df-gn">${start}</span> guests</p><div class="df-ctl"><label class="df-lb" for="df-g">Drag to your guest count</label><input type="range" id="df-g" min="${BANDS[0].min}" max="${BANDS[BANDS.length - 1].max}" step="1" value="${start}"><ul class="df-bands">${bands}</ul></div>`
    + `<div class="df-stage" style="--c:${f.cols};--r:${f.rows};--mc:${DF_MAX.cols};--mr:${DF_MAX.rows}" aria-hidden="true"><div class="df-plane"><div class="df-zoom"><div class="df-fw"><div class="df-fl"><span class="df-vid"></span>${floorSvg}</div><span class="df-w">${f.width} ft</span><span class="df-d">${f.depth} ft</span></div></div></div></div>`
    + `<dl class="df-out"><div><dt>Floor size</dt><dd class="df-o-size">${size(f)}</dd></div><div><dt>2 ft panels</dt><dd class="df-o-pan">${f.cols * f.rows}</dd></div><div><dt>Dancing at once</dt><dd class="df-o-dan">${f.dancers}</dd></div></dl><p class="df-cap"${f.capped ? '' : ' hidden'}>20 × 20 ft is the biggest floor we build.</p>`
    + `<p class="df-how">Our rule of thumb: a little under half your guests are on the floor at once, and each dancer wants about 4.5 square feet. It's a starting point. We'll check it against your room.</p><div class="actions df-act"><a class="btn solid" href="/get-a-quote">Get A Quote</a>${addButton({ id: 'led-dance-floor', name: 'LED dance floor', service: 'LED Dance Floor', href: entry.data.path, one: true }, { from: 'floor' })}</div></section>`;
  const html = out.html.replace('</header>', `</header><div class="df">${DF_DEFS}${opts}${sizer}</div>${DF_JS}`);
  return { ...out, html, bodyClass: `${out.bodyClass} dfp` };
}
const SERVICE_PATHS = new Set(site.nav.find((n) => n.label === 'Services').children.map((c) => c.href));

// ---- about
// Swaps the photo every three seconds. Stops for reduced motion or when paused.
const SLIDES_JS = `<script>(()=>{if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const s=document.querySelector('.ab-wf'),D=JSON.parse(s.dataset.s),[a,b]=s.querySelectorAll('img'),p=s.querySelector('.hp');let i=0,t=0;let seen=0;new IntersectionObserver(e=>{seen=e[0].isIntersecting}).observe(s);setInterval(()=>{if(p.checked||!seen||document.hidden)return;const d=D[i=(i+1)%D.length],n=new Image;n.onload=()=>{const f=t?a:b;f.src=d;b.style.opacity=t?0:1;t=!t};n.src=d},3000)})()</script>`;
function about(entry, trail, h) {
  const bl = blocks(entry.body);
  const h2 = bl.find((b) => b[0] === 'h' && b[1] === 2)?.[2] || '';
  const story = bl.filter((b) => b[0] === 'p' && b[1].length >= 160).map((b) => inline(b[1]));
  // Short facts: a heading followed by a one-line answer.
  const facts = {};
  for (let i = 0; i + 1 < bl.length; i++) {
    if (bl[i][0] === 'h' && bl[i][1] === 1 && bl[i][2] !== 'About' && bl[i + 1][0] === 'p' && bl[i + 1][1].length < 160) facts[bl[i][2]] = bl[i + 1][1].replace('$1200', '$1500');
  }
  const imgs = bl.filter((b) => b[0] === 'img').map((b) => b[1]);
  const num = (v) => { const [a, ...b] = String(v || '').split(' '); return `<b>${esc(a)}</b><span>${esc(b.join(' '))}</span>`; };
  // Two more figures from the owner, 22 November 2026.
  const extra = [['events', '1,453', 'events set up by our staff'], ['string lights', '360,000', 'feet of string lights run']];
  const stats = `<dl class="ab-stats ab-stats5">${['experience', 'team', 'price'].filter((k) => facts[k]).map((k) => `<div><dt>${k}</dt><dd>${num(facts[k])}</dd></div>`).join('')}${extra.map(([k, a, b]) => `<div><dt>${k}</dt><dd><b>${a}</b><span>${b}</span></dd></div>`).join('')}</dl>`;
  // Five words, longest first. "thoughtful" stands in for "helpful" and "inspired" was added, both at the owner's request.
  const vibe = String(facts.vibe || '').split(',').map((x) => x.trim()).concat('inspired');
  const order = ['professional', 'helpful', 'organized', 'friendly', 'inspired'].filter((w) => vibe.includes(w));
  const words = `<ul class="ab-words">${order.map((w) => `<li class="w${vibe.indexOf(w) + 1}">${w === 'helpful' ? 'thoughtful' : esc(w)}</li>`).join('')}</ul>`;
  const slides = [0, 1, 3, 4].map((k) => photoUrl(imgs[k])).filter(Boolean);
  const head = pageHead(h.text, trail, { tag: h.tag, cls: 'ab-ph', extra: '<p class="ab-tag">We like lights. Like, a lot.</p>' });
  const top = `<section class="ab-wd"><div class="ab-wd1">${words}<figure class="ab-wf" data-s="${esc(JSON.stringify(slides))}"><img src="${slides[0] || ''}" alt="" decoding="async"><img alt="" decoding="async"><input class="hp" type="checkbox" aria-label="Pause photo changes"></figure></div></section>`;
  const film = `<div class="ab-film">${imgs.slice(0, 10).map((id) => pic(id, { alt: '', sizes: '(min-width: 62rem) 20vw, 50vw' })).join('')}</div>`;
  const mark = `<div class="ab-tm"><img class="ab-tml" src="/img/wordmark.webp" alt="Wedding Lighting Co" width="356" height="360" loading="lazy"><div class="ab-tmm"><img src="/img/beautifuler.webp" alt="BEAUTIFULer" width="1400" height="339" loading="lazy"><p>A Translucent Design Company</p></div></div>`;
  // "Read more" opens the full story. The owner is writing it; until then the control is left out.
  const lead = `<div class="ab-w ab-lead">${h2 ? `<h2>${inline(h2)}</h2>` : ''}${story.slice(0, 2).map((x) => `<p>${x}</p>`).join('')}${mark}</div>`;
  const lists = `<dl class="ab-lists">${['services', 'events', 'cities', 'rentals'].filter((k) => facts[k]).map((k) => `<div><dt>${k}</dt><dd>${esc(facts[k])}</dd></div>`).join('')}</dl>`;
  const html = `${head}${top}${film}<section class="ab-band ab-band2">${stats}</section>${lead}${timeChart({ heading: 'This is what we do.', stats: false })}${lists}${friends("Now it's your turn")}${SLIDES_JS}`;
  return { html, bodyClass: 'ab ab9', closing: false };
}

// ---- chandeliers & pendants catalog: slideshow header, style row, copy, the sorted catalog with a style filter
const CH = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'content/chandeliers.json'), 'utf8'));
const STYLE_SLUG = { Crystal: 'crystal', Modern: 'modern', 'Farmhouse & Iron': 'farmhouse', 'Rattan & Wicker': 'rattan', Linen: 'linen' };
// Hand-drawn glyph for each style, on a 24 unit box.
const GLYPH = {
  crystal: '<path d="M12 2.2v3.1M5.2 9.6c1.9-3.2 4.3-4.4 6.9-4.3 2.7.1 4.9 1.5 6.6 4.5"/><path d="M5.3 9.7c-.9 1.6-1.2 2.9-.1 3.9 1 .8 1.6-.9.1-3.9zM12 9.9c-1.1 2.1-1.5 3.9-.1 5.2 1.5 1.1 2-1.6.1-5.2zM18.7 9.8c-.9 1.7-1.1 3-.1 3.9 1.1.8 1.6-1 .1-3.9z"/><path d="M8.6 16.3c-.5 1-.6 1.8 0 2.4.7.4.8-.8 0-2.4zM15.5 16.2c-.5 1.1-.5 1.9.1 2.4.6.4.8-.9-.1-2.4zM12 18.6c-.6 1.2-.7 2.2.1 2.9.8.5.9-1.1-.1-2.9z"/>',
  modern: '<path d="M12 2.1v2.6"/><path d="M12.1 4.8 5 11.9l7 7.3 7.1-7.2z"/><path d="M12 8.3l-3.6 3.6 3.7 3.7 3.5-3.6z"/><path d="M12 19.3v2.4"/>',
  farmhouse: '<path d="M12 2.2v4.2M6.3 3.4 12 6.5l5.8-3"/><path d="M3 13.6c.4-2.3 4.1-3.9 9-3.9s8.7 1.5 9 3.8c.2 2.2-3.9 4-9 4-5 .1-9.3-1.7-9-3.9z"/><path d="M12 9.8v7.6M3.4 13l17.3 1.2M6 10.9l12 5.4M17.9 10.8 6.1 16.4"/>',
  rattan: '<path d="M12 2.2v2.9"/><path d="M4 16.9C4.2 9.8 7.5 5.2 12 5.1c4.6.1 7.7 4.6 8 11.7z"/><path d="M4.1 16.9c2.5 1 13.4 1 15.9-.1"/><path d="M8.1 6.9c-.6 3.4-.8 6.9-.4 10.6M12 5.2v12.5M15.8 6.8c.7 3.5.9 7 .5 10.7M5.4 10.3c4.3.9 8.8.9 13.1-.1M4.4 13.6c5 .9 10.2.9 15.2 0"/>',
  linen: '<path d="M12 2.2v4"/><path d="M7.6 6.3h8.9l3.1 11.2c-4.9 1.2-10.3 1.2-15.2.1z"/><path d="M9.3 6.5 7.8 18M12 6.4v11.9M14.7 6.5 16.3 18"/><path d="M10.6 20.8c.9.5 1.9.5 2.8 0"/>',
};
const glyph = (slug) => (GLYPH[slug] ? `<svg class="gl" aria-hidden="true" viewBox="0 0 24 24"><use href="#g-${slug}"/></svg>` : '');
// Clicking a style tile ticks the matching filter. The slideshow stops for reduced motion or when paused.
const CHAND_JS = `<script>(()=>{document.querySelectorAll('.chs a').forEach(a=>a.addEventListener('click',()=>{const r=document.getElementById('st-'+a.dataset.s);if(r)r.checked=true}));if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const s=document.querySelector('.svb'),D=JSON.parse(s.dataset.s),[a,b]=s.querySelectorAll('img'),l=s.querySelector('.kcat-cap'),p=s.querySelector('.hp');let i=0,t=0;let seen=0;new IntersectionObserver(e=>{seen=e[0].isIntersecting}).observe(s);setInterval(()=>{if(p.checked||!seen||document.hidden)return;const d=D[i=(i+1)%D.length],n=new Image;n.onload=()=>{const f=t?a:b;f.removeAttribute('srcset');f.src=d[0];f.alt=d[1];b.style.opacity=t?0:1;t=!t;l.textContent=d[2]};n.src=d[0]},3000)})()</script>`;
async function chandeliers(entry, trail, h) {
  const entries = await allEntries();
  const sb = blocks(entries.get('/chandeliers-pendants').body);
  const P = sb.filter((b) => b[0] === 'p').map((b) => b[1]);
  const SN = P.map(sentences);
  const T = (a, b) => inline(SN[a]?.[b] || '');
  const ph = sb.filter((b) => isPhoto(b) && !b[2].includes('icon'));
  const slug = (s) => STYLE_SLUG[s] || s.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
  const all = CH.tiers.flatMap((t, ti) => t.map((x) => ({ ...x, tier: ti, entry: entries.get(x.path) }))).filter((x) => x.entry);
  const count = Object.fromEntries(CH.styles.map((s) => [s, all.filter((x) => x.style === s).length]));
  const styles = CH.styles.filter((s) => count[s]);
  // 1 slideshow header
  const show = [0, 1, 6, 9].map((k) => ph[k]).filter(Boolean);
  const D = show.map((x) => [photoUrl(x[1]), cleanAlt(x[2]), cleanAlt(x[2])]);
  const head = `<${h.tag}${h.tag === 'h1' ? '' : ' class="h1"'}>${inline(h.text)}</${h.tag}>`;
  const sl = D.length ? `<section class="svb kcat-sl" data-s="${esc(JSON.stringify(D))}"><div class="svt">${crumbs(trail)}${head}<p class="kcat-cap">${esc(D[0][2])}</p><input class="hp" type="checkbox" aria-label="Pause photo changes"></div><div class="svp"><img src="${D[0][0]}"${heroSrcset(show[0][1], '(min-width: 62rem) 61vw, 100vw')} alt="${esc(D[0][1])}" fetchpriority="high"><img alt="" decoding="async"></div></section>` : pageHead(h.text, trail, { tag: h.tag });
  // 2 style row
  const row = styles.map((s) => `<li><a href="#items" data-s="${slug(s)}"><span class="chs-i"><img src="/img/styles/${slug(s)}.jpg" alt="" loading="lazy" decoding="async"></span><span class="chs-n">${glyph(slug(s))}${esc(s)}</span><span class="chs-c">${count[s]}</span></a></li>`).join('');
  const srow = `<section class="chs" aria-label="Chandelier styles"><ul>${row}</ul></section>`;
  // 3 copy
  const more = `<details class="kc-more"><summary>I want to learn more about Chandeliers &amp; pendants.</summary><p class="chm-hi">Enough to read a whole blurb about it? Fantastic!</p>${P.map((x) => `<p>${inline(x)}</p>`).join('')}</details>`;
  const copy = `<div class="chw kc4"><div class="kc-quote"><figure>${ph[5] ? pic(ph[5][1], { alt: ph[5][2] }) : ''}</figure><div><p class="kc-hook">${T(0, 1)}</p><p>${T(2, 1)}</p><a class="btn solid" href="/get-a-quote">Get A Quote</a></div></div><div class="kc-two"><div><h3>Customization options</h3><ul class="kc-check"><li>Bulb color can be customized throughout the night</li><li>Chain cover color</li><li>Candle color</li><li>Bulbs can be dimmed</li></ul></div><div><p>Chandeliers paired with some of our other services, such as uplighting, silk florals, and drape backdrops and canopy designs, can create amazing looks that will be remembered by all of your guests.</p><p class="chl"><a class="btn" href="/uplighting">Uplighting</a><a class="btn" href="/silk-florals">Silk Florals</a><a class="btn" href="/drape-walls-backdrops-canopies">Drapery Walls, Backdrops &amp; Canopies</a></p></div></div>${more}</div>`;
  // 4 catalog with a style filter (radio buttons and :has, no script needed)
  const chips = `<label><input type="radio" name="st" id="st-all" checked><span>All <b>${all.length}</b></span></label>${styles.map((s) => `<label><input type="radio" name="st" id="st-${slug(s)}"><span>${glyph(slug(s))}${esc(s)} <b>${count[s]}</b></span></label>`).join('')}`;
  const cards = all.map((x) => {
    const id = cardPhoto(x.entry);
    const name = x.entry.data.h1[0] || x.entry.data.title.split(' | ')[0];
    return `<li data-s="${slug(x.style)}"><a href="${x.path}"><span class="st st${x.tier + 1}">${CH.tierNames[x.tier]}</span>${id ? pic(id, { alt: '', sizes: '(min-width: 62rem) 16rem, 50vw' }) : ''}<span class="cn">${esc(name)}</span><span class="tg tg-${slug(x.style)}">${glyph(slug(x.style))}${esc(x.style)}</span></a>${productButton(x.entry, entries, { mini: true })}</li>`;
  }).join('');
  const hide = `${styles.map((s) => `.chc:has(#st-${slug(s)}:checked) .chp li:not([data-s="${slug(s)}"])`).join(',')}{display:none}`;
  const cat = `<section class="chc" id="items"><style>${hide}</style><h2 class="kcat-h">Chandeliers &amp; Pendants Catalog</h2><fieldset class="chf"><legend class="vh">Style</legend>${chips}</fieldset><ul class="chp">${cards}</ul></section>`;
  // 5 four reasons
  const reasons = [['Safely transported', T(0, 3)], ['Affordable and high quality', T(0, 4)], ['Customization options', `${T(1, 0)} ${T(1, 1)}`], ['Professionally installed', T(2, 4)]];
  const why = `<div class="kc-navy chn"><ol>${reasons.map(([a, b], n) => `<li><b>${n + 1}</b><h3>${a}</h3><p>${b}</p></li>`).join('')}</ol></div>`;
  // 6 the rest of the photos
  const rest = ph.filter((x, k) => ![0, 1, 6, 9, 5].includes(k)).slice(0, 6);
  const gal = `<div class="gal kcat-g chg">${rest.map((x) => pic(x[1], { alt: x[2], sizes: '(min-width: 62rem) 33vw, 50vw' })).join('')}</div>`;
  const sym = `<svg class="chsym" aria-hidden="true" width="0" height="0">${Object.entries(GLYPH).map(([k, v]) => `<symbol id="g-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${v}</symbol>`).join('')}</svg>`;
  const html = `${sym}${sl}${srow}${copy}${cat}${why}${gal}<p class="kcat-b"><a class="btn" href="/services">Return to Services Overview</a></p>${friends()}${CHAND_JS}`;
  return { html, bodyClass: 'kcat kcat3 chx', closing: false };
}

// ---- hanging decor: every product hangs on a cord from a slack steel cable and is lowered in as its row scrolls into view
// How each product's photo is cut to its shape (the rules are .hg-<shape> in site.css). A product
// that is not listed here hangs as a plain framed photo, so adding one to the page needs no code.
const HANG_SHAPE = {
  '/product-page/big-shiney-ball': 'ball',
  '/product-page/star-lantern': 'star',
  '/product-page/globe-paper-lantern': 'globe',
  '/product-page/melon-paper-lantern': 'barrel',
  '/product-page/mirror-disco-ball': 'disco',
};
// Works out which items share a row, so each row gets one cable from its first item to its last (again on resize).
// Then lowers each item when it comes into view, one after another across a row. Without scripting the cable is
// straight and everything hangs in place; with reduced motion nothing is lowered.
const HANG_JS = `<script>(()=>{const s=document.querySelector('.hg');if(!s)return;const L=[...s.querySelectorAll('.hg-l>li')];const rows=()=>{let r=[],t=null;const done=()=>{r.forEach((li,i)=>{li.style.setProperty('--rn',r.length);li.style.setProperty('--rc',i);li.classList.toggle('hg-f',i==0);li.classList.toggle('hg-e',i==r.length-1)});r=[]};L.forEach(li=>{if(t!==null&&Math.abs(li.offsetTop-t)>4)done();t=li.offsetTop;r.push(li)});done();s.classList.add('hg-rows')};rows();addEventListener('resize',rows);if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion:reduce)').matches)return;s.classList.add('hg-js');const o=new IntersectionObserver(es=>{let n=0;es.forEach(e=>{if(!e.isIntersecting)return;e.target.style.setProperty('--dl',n++*140+'ms');e.target.classList.add('in');o.unobserve(e.target)})},{threshold:.2});L.forEach(li=>o.observe(li))})()</script>`;
async function hanging(entry, trail, h) {
  const entries = await allEntries();
  const items = blocks(entry.body).filter((b) => b[0] === 'ul').flatMap((b) => b[1]).map((x) => x.trim().match(/^\[(.+)\]\(([^)]+)\)$/)).filter(Boolean)
    .map((m) => entries.get(decodeURI(m[2])) || entries.get(m[2])).filter(Boolean);
  if (!items.length) return null;
  const lis = items.map((e, k) => {
    const d = e.data;
    const id = firstPhoto(e) || cardPhoto(e);
    const name = d.h1[0] || d.title.split(' | ')[0];
    const shape = HANG_SHAPE[d.path] || 'card';
    const blurb = sentences(d.description || '')[0] || '';
    return `<li class="hg-${shape}"><span class="hg-cab"></span><a class="hg-a" href="${d.path}"><span class="hg-sw"><span class="hg-cord"></span><span class="hg-gl"><span class="hg-ph">${id ? pic(id, { alt: '', sizes: '(min-width: 64rem) 14rem, (min-width: 40rem) 30vw, 45vw', eager: k < 2 }) : ''}</span></span><span class="hg-tag">${esc(name)}</span></span></a>${blurb ? `<p class="hg-s">${esc(blurb)}</p>` : ''}${productButton(e, entries)}</li>`;
  }).join('');
  const head = pageHead(h.text, trail, { tag: h.tag, lede: entry.data.description, cls: 'hg-head' });
  const html = `${head}<section class="hg" aria-label="${esc(h.text)}"><ul class="hg-l">${lis}</ul><div class="actions hg-act"><a class="btn solid" href="/get-a-quote">Get A Quote</a><a class="btn" href="/catalog">Browse Catalog</a></div></section>${HANG_JS}`;
  return { html, bodyClass: 'hgp', closing: false, quoteBar: false };
}

// ---- stages: the stage builder under the page header, then the page's own words (vault decision D-029).
// The drawn staging icon that opened the page is left out: the builder takes its place.
function stages(entry, trail, h) {
  const bl = blocks(entry.body).filter((x) => !(x[0] === 'h' && x[1] === 1) && (x[0] !== 'img' || isPhoto(x)));
  const html = `${pageHead(h.text, trail, { tag: h.tag, cls: 'stg-head' })}${stageBuilder()}<article class="prose">${prose(bl)}</article>`;
  return { html, bodyClass: 'stgp' };
}
// The quote form, plus the script that reads a stage sent from the builder.
const quoteWithStage = async (entry, trail, h) => { const out = await quote(entry, trail, h); return { ...out, html: out.html + stageQuotePrefill() }; };

// ---- lamp showroom: the lamps on the page stand side by side on the lit shelves of one cabinet, each cut out of its
// photo so it sits on the shelf. The brass placard on the shelf edge links to the product page. The lights all come up
// together when the cabinet scrolls into view, and a click on a lamp turns its light off or on (see lamp-showroom.js).
// Under the shelves is a taller floor level for the floor lamp and the lamp posts (FLOOR_LAMPS).
async function lampShowroom(entry, trail, h) {
  const entries = await allEntries();
  const find = (paths) => paths.map((p) => entries.get(decodeURI(p)) || entries.get(p)).filter(Boolean);
  const shelf = find(entry.data.items || []);
  const floor = find(FLOOR_LAMPS);
  if (!shelf.length) return null;
  const lis = (items, full, eager) => items.map((e, k) => {
    const d = e.data;
    const id = firstPhoto(e) || cardPhoto(e);
    const { name, kind } = placard(d.h1[0] || d.title.split(' | ')[0]);
    const cut = id && photos[id] ? lampCut(LAMP_BOX[d.path], photos[id].width, photos[id].height) : null;
    const photo = id ? pic(id, { alt: '', sizes: '(min-width: 40rem) 28rem, 80vw', eager: eager && k < 2 }) : '';
    const lamp = cut ? `<span class="sr-lamp${LAMP_LIFT.has(d.path) ? ' sr-lift' : ''}" style="--h:${standHeight(heightInches(e.body), full)}%;${cut}">${photo}</span>` : `<span class="sr-lamp sr-whole">${photo}</span>`;
    return `<li><span class="sr-bay" data-light="${esc(name)} light">${lamp}</span><a class="sr-edge" href="${d.path}"><span class="sr-pl">${esc(name)}</span>${kind ? `<span class="sr-k">${esc(kind)}</span>` : ''}</a>${productButton(e, entries, { mini: true })}</li>`;
  }).join('');
  const floorLevel = floor.length ? `<ul class="sr-l sr-fl">${lis(floor, FULL_HEIGHT.floor, false)}</ul>` : '';
  const head = pageHead(h.text, trail, { tag: h.tag, cls: 'sr-head' });
  const html = `${head}<section class="sr" aria-label="${esc(h.text)}"><div class="sr-cab"><ul class="sr-l">${lis(shelf, FULL_HEIGHT.shelf, true)}</ul>${floorLevel}</div><div class="actions sr-act"><a class="btn solid" href="/get-a-quote">Get A Quote</a><a class="btn" href="/catalog">Browse Catalog</a></div></section>${SHOWROOM_JS}`;
  return { html, bodyClass: 'srp', closing: false, quoteBar: false };
}

// ---- catalog sub-pages: a Markdown list of product links becomes a product grid
async function productList(entry, trail, h) {
  const entries = await allEntries();
  const bl = blocks(entry.body);
  const items = bl.filter((b) => b[0] === 'ul').flatMap((b) => b[1]).map((x) => x.trim().match(/^\[(.+)\]\(([^)]+)\)$/)).filter(Boolean);
  const cards = items.map((m) => entries.get(decodeURI(m[2])) || entries.get(m[2])).filter(Boolean);
  if (cards.length < 3 || cards.length < items.length / 2) return null;
  const lede = bl.find((b) => b[0] === 'p')?.[1];
  return { html: `${pageHead(h.text, trail, { lede, tag: h.tag })}<ul class="prods">${cards.map((e) => productCard(e, entries)).join('')}</ul>` };
}

// ---- video catalog: "Which screen do you need?" above the product grid.
// Three questions pick a video wall, a projector or a TV (src/lib/which-screen.js), and a drawn scene
// follows the answers. The copy is a stand-in until the owner approves it. Without scripting the
// chooser stays hidden and the page is the product grid, as before.
// P is pickScreen, the same function the build uses, inlined.
const WS_JS = `<script>(()=>{const s=document.querySelector('.ws');if(!s)return;const P=${pickScreen.toString()},S=${JSON.stringify(SCREENS)};const f=s.querySelector('form'),q=c=>s.querySelector(c);const up=()=>{const d=new FormData(f),a=d.get('ws-place'),b=d.get('ws-light'),c=d.get('ws-crowd'),r=P(a,b,c),k=S[r.pick];s.dataset.place=a;s.dataset.light=b;s.dataset.crowd=c;s.dataset.pick=r.pick;q('.ws-rn').textContent=k.name;q('.ws-rw').textContent=r.why;q('.ws-ra').textContent=r.also;const l=q('.ws-rl');l.href=k.href;l.textContent=k.cta};f.addEventListener('change',up);s.classList.add('ws-js');up()})()</script>`;
async function videoCatalog(entry, trail, h) {
  const out = await productList(entry, trail, h);
  if (!out) return null;
  const r = pickScreen(START.place, START.light, START.crowd);
  const k = SCREENS[r.pick];
  const qs = QUESTIONS.map(([field, legend, answers], n) => `<fieldset><legend><span class="ws-qn">${n + 1}.</span> ${esc(legend)}</legend><div class="ws-os">${answers.map(([v, label]) => `<label class="ws-o"><input type="radio" name="ws-${field}" value="${v}"${START[field] === v ? ' checked' : ''}><span>${esc(label)}</span></label>`).join('')}</div></fieldset>`).join('');
  const rep = (n, x) => Array.from({ length: n }, () => x).join('');
  // The scene: sky or room, then the three screens (one shows), then the crowd.
  const scene = '<div class="ws-sc" aria-hidden="true"><span class="ws-sun"></span><span class="ws-moon"></span><span class="ws-stars"></span><span class="ws-win ws-w1"></span><span class="ws-win ws-w2"></span><span class="ws-gr"></span>'
    + `<span class="ws-k ws-k-wall" data-k="wall">${rep(18, '<i></i>')}</span>`
    + '<span class="ws-k ws-k-proj" data-k="proj"><i class="ws-beam"></i><i class="ws-pj"></i><i class="ws-pjl"></i><i class="ws-scr">AWARDS NIGHT</i><i class="ws-leg ws-l1"></i><i class="ws-leg ws-l2"></i></span>'
    + '<span class="ws-k ws-k-tv" data-k="tv"><i class="ws-tvs">Welcome!</i><i class="ws-tvp"></i><i class="ws-tvb"></i></span>'
    + `<span class="ws-pp">${rep(15, '<i></i>')}</span></div>`;
  const result = `<div class="ws-r" aria-live="polite"><p class="ws-rk">Your best bet</p><p class="ws-rn">${esc(k.name)}</p><p class="ws-rw">${esc(r.why)}</p><p class="ws-ra">${esc(r.also)}</p><div class="actions"><a class="btn solid ws-rl" href="${k.href}">${esc(k.cta)}</a><a class="btn" href="/get-a-quote">Get A Quote</a></div></div>`;
  const chooser = `<section class="ws" data-place="${START.place}" data-light="${START.light}" data-crowd="${START.crowd}" data-pick="${r.pick}" aria-labelledby="ws-h"><div class="ws-in"><h3 id="ws-h">Which screen do you need?</h3><p class="ws-l">Answer three quick questions and we'll point you to the right one.</p><div class="ws-g"><form class="ws-q">${qs}<p class="ws-ds">Just need a welcome sign, a seating chart or a schedule on a screen? That's <a href="/product-page/digital-signage">Digital Signage</a>, and it can change on its own through the night.</p></form><div class="ws-v">${scene}${result}</div></div></div></section>${WS_JS}`;
  const html = out.html.replace('<ul class="prods">', `${chooser}<h3 class="ws-all">Or go straight to</h3><ul class="prods">`);
  return { ...out, html, bodyClass: `${out.bodyClass || ''} wsp`.trim() };
}

// ---- LED Lighting catalog: the page's Markdown list, as lights on a truss (src/lib/led-truss.js).
// A list item that links to a product page is that product. A plain item is a light with no product page yet:
// it gets a tile with no link, and its photo is public/img/led/<name as a slug>.webp if that file is there.
async function ledCatalog(entry, trail, h) {
  const entries = await allEntries();
  const rows = blocks(entry.body).filter((b) => b[0] === 'ul').flatMap((b) => b[1]).map((x) => x.trim()).filter(Boolean);
  const sizes = '(min-width: 62rem) 10rem, (min-width: 40rem) 22vw, 33vw';
  const lights = rows.map((x, k) => {
    const m = x.match(/^\[(.+)\]\(([^)]+)\)$/);
    if (!m) {
      const key = slug(x);
      const file = `img/led/${key}.webp`;
      const has = fs.existsSync(path.resolve(process.cwd(), 'public', file));
      return { name: x, key, add: addButton({ id: `led:${key}`, name: x, service: productService(`/product-page/${key}`, entries), href: entry.data.path, img: has ? `/${file}` : '' }), photo: has ? `<img src="/${file}" alt="" width="520" height="520" loading="lazy" decoding="async">` : '' };
    }
    const e = entries.get(decodeURI(m[2])) || entries.get(m[2]);
    if (!e) return null;
    const id = firstPhoto(e) || cardPhoto(e);
    return { name: e.data.h1[0] || m[1], key: e.data.path.split('/').pop(), add: productButton(e, entries), href: e.data.path, photo: id ? pic(id, { alt: '', sizes, eager: k < 2 }) : '' };
  }).filter(Boolean);
  if (lights.length < 3) return null;
  return { html: `${pageHead(h.text, trail, { tag: h.tag, lede: entry.data.description })}${ledTruss(lights)}`, bodyClass: 'ltrp' };
}

// ---- get a quote: what to know on the left, the form on the right, then reviews, services, featured and FAQ
// One line from each review on /reviews.
const QUOTE_REVIEWS = [
  ["Elaine Kwak", "Everyone was WOWed by the lights, including us, and let me tell you - if you're on the fence about lighting - it makes SUCH a difference in terms of ambience and in the photos."],
  ["Katie Kitchen", "Dylan and his team did a wonderful job bringing my vision to life. They took a simple, basic building and made it look magical."],
  ["Graham Copeland", "The first time I called to discuss my wedding, Dylan was ready with options for every version of my budget and an answer to every one of my questions."],
  ["Carbone Photo Co LLC", "Their attention to detail is unmatched and the space was completely transformed thanks to them!"],
  ["Karla Crisp", "They are extremely professional, quick to respond, give great ideas and listen to the vision. They excel at bringing that vision to life."],
  ["Casey Watson Armstrong", "The lighting definitely changed the vibe of our event in the best possible way."],
  ["Emma Martinez", "They were very quick and responsive to our emails, and made sure we understood every part of the process."],
  ["Rainey Niklawski", "The string lights were magical, and Dylan and his team were very meticulous in the set-up and take-down."],
  ["Rebecca Arrington", "They were so easy to work with and made our wedding look magical."],
  ["Kristin Booth", "My students wanted the prom to look exactly like the end of the movie Tangled with all of the lanterns above them, and it looked exactly like that."],
  ["Cameron Marshall", "Their team was professional, efficient, and delivered exactly what was promised."],
  ["Alison Singer", "With their lighting, TWLC transformed my venue from an academic atrium to an elegant Fall Ball."],
];
// Photo shown for each service in the quote page slideshow. null alt = use the alt stored with the photo.
const QUOTE_SERVICE_PHOTOS = {
  "Chandeliers": ["a16fb7_f5720f59bdcb45868255dc0cb6facbd1~mv2.jpg", "pendant and rattan chandeliers Linden Row Inn tent"],
  "Decor Lighting": ["a16fb7_d490453d98aa46218131390c7239bf2d~mv2.jpg", "A lamp post illuminates a bar for a wedding in Richmond virginia"],
  "Drapes": ["a16fb7_69cad28947b6435c8d0de5e1fee5fb4c~mv2.jpg", "drape canopy overhead barns at mataponi springs"],
  "Dance Floor Lighting": ["a16fb7_0b76397e4bd640b3a48cfc3b7d77e943~mv2.jpeg", "Disco ball and greenery for wedding"],
  "Gobos": ["a16fb7_9b63d58ea4ee489cb2a599316d347c8a~mv2.jpg", "custom name monogram gobo john marshall ballrooms"],
  "Silk Florals & Trees": ["a16fb7_39f6788216f541f190cc706c4a94b236~mv2.jpg", "Wisteria and Ivy silk florals combined with rattan wicker lighting for a beautiful garden"],
  "Uplighting": ["a16fb7_97fb74ec43184eb4944d3e1fae6e2c70~mv2.jpg", "Cool blue uplighting around the dominion club ballroom"],
  "LED Dance Floor": ["a16fb7_a1ca0c0c7df8454d878f4cbf85c943ea~mv2.jpeg", "LED Dance floor Neon event"],
  "Decor": ["a16fb7_8771320b90fa4c3aad2ae4069d01454b~mv2.jpg", "hanging floral and lighting centerpiece over dance floor"],
  "String Lighting": ["337130_0a2bdcd8f5c54caebe9f2a15d412e86d~mv2.jpg", null],
  "Pin Spots": ["a16fb7_fbc7e4457f0f4e7dafefbeca1436f06f~mv2.jpg", "warm pin spots on tables john marshall balroom"],
  "Special Effects": ["a16fb7_ccfdf0365a6c4c2aa959b6a0045734b1~mv2.jpg", "Epic Bridal photo with cold sparks Maymont Richmond Virginia wedding lighting decor trends"],
  "Video": ["a16fb7_3a492250d9864a5bbe6d6d3e968e092f~mv2.jpg", "video projections for academy awards show"],
};
// "When to book": label, outlook, bars lit out of six. One scale with the email: server/lib/quote-form-data.js.
const BOOKING = BOOKING_SCALE.map((r) => [r.label, r.outlook, r.bars]);
// Service slideshow and review rotation. Both stop for reduced motion; reviews stop once the visitor touches them.
// Slideshows only advance while they are on screen and the tab is visible: each step downloads a 1200 px photo.
const QUOTE_JS = `<script>(()=>{if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const s=document.querySelector('.svs'),D=JSON.parse(s.dataset.s),[a,b]=s.querySelectorAll('img'),l=s.querySelector('.svn a'),p=s.querySelector('.hp');let i=0,t=0;let seen=0;new IntersectionObserver(e=>{seen=e[0].isIntersecting}).observe(s);setInterval(()=>{if(p.checked||!seen||document.hidden)return;const d=D[i=(i+1)%D.length],n=new Image;n.onload=()=>{const f=t?a:b;f.src=d[0];f.alt=d[1];b.style.opacity=t?0:1;t=!t;l.textContent=d[2];l.href=d[3]};n.src=d[0]},3000);const v=document.querySelector('.rvs'),r=[...v.querySelectorAll('input')];let on=1;v.onpointerdown=v.onkeydown=()=>on=0;setInterval(()=>{if(on&&!v.matches(':hover,:focus-within'))r[(r.findIndex(x=>x.checked)+1)%r.length].checked=true},6000)})()</script>`;
// Quote form helpers, independent of the slideshow script above (which stops for reduced motion).
// Checks the chosen photos before anything is sent, so a visitor fixes the selection instead of
// losing it to a refused request, and sends the form once however often Submit is pressed.
// Without JavaScript the form still posts and the server checks the same limits.
const FORM_JS = `<script>(()=>{const f=document.querySelector('form.quote');if(!f)return;const i=f.querySelector('#q-files'),m=document.getElementById('q-files-msg'),b=f.querySelector('button[type=submit]'),t=b.textContent;const chk=()=>{const x=[...i.files],big=x.filter(y=>y.size>8388608).map(y=>y.name),e=x.length>5?'Choose up to 5 photos. You chose '+x.length+'.':big.length?'Each photo must be 8 MB or less. Too large: '+big.join(', ')+'.':'';m.textContent=e;i.setCustomValidity(e);return!e};i.addEventListener('change',chk);f.addEventListener('submit',e=>{if(!chk()||f.dataset.sent){e.preventDefault();return}f.dataset.sent='1';b.disabled=true;b.textContent='Sending…'});addEventListener('pageshow',()=>{delete f.dataset.sent;b.disabled=false;b.textContent=t})})()</script>`;
async function quote(entry, trail, h) {
  const entries = await allEntries();
  const cards = serviceCards(blocks(entries.get('/services').body));
  const info = `<dl class="qif"><div><dt>Order minimum</dt><dd>$1,500</dd></div><div><dt>Locations</dt><dd>${site.areasLine}</dd></div><div><dt>Deposit</dt><dd>Due at signing</dd></div></dl><h2>When to book</h2><p class="qis">Availability, by how long before your event you book</p><ol class="qib">${BOOKING.map(([t, a, n]) => `<li><span class="qt">${esc(t)}</span><span class="qm" aria-hidden="true">${[0, 1, 2, 3, 4, 5].map((k) => `<i${k < n ? ' class="on"' : ''}></i>`).join('')}</span><span class="qa">${esc(a)}</span></li>`).join('')}</ol>`;
  const rate = `<p class="rating">${STARS}Based on 87+ <a href="/reviews">Reviews on Google</a></p>`;
  const cont = `<p class="qc"><a href="tel:${site.phone}">${site.phone}</a><a href="mailto:${site.email}">${site.email}</a></p>`;
  // Stages is in the catalog, not on /services, so its tile is added here (owner, 3 December 2026).
  const tiles = [...cards, { name: 'Stages' }].map((c) => `<label class="q5t qk-${serviceGroup(c.name)}"><input type="checkbox" name="services" value="${esc(c.name)}"><span class="q5b">${cardIcon(c)}<span>${inline(c.name)}</span><b class="qk-n" hidden><span></span><span class="vh"></span></b></span></label>`).join('');
  const F = [
    ['q-name', 'Full Name', '<input name="name" autocomplete="name" required>', true],
    ['q-email', 'Email', '<input name="email" type="email" autocomplete="email" required>', true],
    ['q-date', 'Event Date', '<input name="eventDate" type="date">', false],
    ['q-venue', 'What is your venue?', '<input name="venue">', false],
    ['q-vision', 'Tell us about yourself, your vision, and where you are in your event planning process.', '<textarea name="details" rows="5"></textarea>', false, 'w'],
    ['q-ref', 'How did you find us?', '<input name="howDidYouFindUs">', false],
    ['q-files', 'Photos or inspiration (optional)', '<input name="files" type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" aria-describedby="q-files-msg"><span class="qfw" id="q-files-msg" aria-live="polite"></span>', false, 'w'],
  ];
  const fields = F.map(([id, label, input, req, cls = '']) => `<p class="${cls}"><label for="${id}">${label}${req ? ' <span aria-hidden="true">*</span>' : ''}</label>${input.replace(/^<(input|textarea)/, `<$1 id="${id}"`)}</p>`).join('');
  // Hidden from people; a filled value marks the submission as spam.
  const trap = '<p class="trap" aria-hidden="true"><label for="q-extra">Leave this empty</label><input id="q-extra" name="qz_extra" tabindex="-1" autocomplete="off"></p>';
  // Cloudflare Turnstile, only when the build is given a site key (PUBLIC_TURNSTILE_SITEKEY).
  // Without one the page is exactly as before. See server/quote.js for how the answer is checked.
  const siteKey = String(process.env.PUBLIC_TURNSTILE_SITEKEY || '').trim();
  const turnstile = siteKey ? `<div class="cf-turnstile" data-sitekey="${esc(siteKey)}" data-theme="light"></div>` : '';
  const turnstileJs = siteKey ? '<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>' : '';
  // The items picked around the site (src/scripts/quote-cart.js). Hidden until there is one.
  const items = '<section class="qk-box" id="my-items" aria-labelledby="my-items-h" hidden><h2 id="my-items-h" tabindex="-1">My items <b class="qk-tot"></b></h2><p class="qk-say" role="status"></p><ul class="qk-list"></ul></section><input type="hidden" name="items">';
  const form = `<form class="quote" action="/api/quote" method="post" enctype="multipart/form-data"><div class="q3h"><img src="/img/badge.webp" alt="" width="480" height="480"><span>RICHMOND | CHARLOTTESVILLE | DC | BOSTON</span></div><fieldset class="q6s"><legend>Services <span>Select all that apply, or <a href="/catalog">add items from the catalog</a></span></legend><div class="q5g">${tiles}</div></fieldset>${items}<div class="q3g">${fields}${trap}</div><div class="q3f">${turnstile}<p><button class="btn solid" type="submit">Submit</button></p></div></form>`;
  const rvs = `<section class="rvs"><h2>GLOWING REVIEWS</h2><div class="rsl">${QUOTE_REVIEWS.map(([n, q], i) => `<figure class="rs rs${i + 1}"><blockquote><p>${esc(q)}</p></blockquote><figcaption>${STARS}<span>${esc(n)}</span></figcaption></figure>`).join('')}</div><div class="rvd">${QUOTE_REVIEWS.map((_, i) => `<input type="radio" name="rvs" id="rv${i + 1}" aria-label="Review ${i + 1} of ${QUOTE_REVIEWS.length}"${i === 0 ? ' checked' : ''}>`).join('')}<a href="/reviews">Reviews on Google</a></div></section>`;
  const D = cards.filter((c) => QUOTE_SERVICE_PHOTOS[c.name] && photoUrl(QUOTE_SERVICE_PHOTOS[c.name][0])).map((c) => { const [id, alt] = QUOTE_SERVICE_PHOTOS[c.name]; return [photoUrl(id), alt ?? photos[id].alt ?? '', c.name, c.href]; });
  const svs = D.length ? `<section class="svs" data-s="${esc(JSON.stringify(D))}"><h2>Services</h2><div class="svw"><div class="svp"><img src="${D[0][0]}" alt="${esc(D[0][1])}" loading="lazy" decoding="async"><img alt="" decoding="async"><input class="hp" type="checkbox" aria-label="Pause photo changes"></div><p class="svn"><a href="${D[0][3]}">${esc(D[0][2])}</a></p></div></section>` : '';
  // First eight questions from /faq, in two columns.
  const fe = entries.get('/faq');
  const fb = blocks(fe.body);
  const hs = fb.map((b, i) => (b[0] === 'h' ? i : -1)).filter((i) => i >= 0);
  const fq = hs.slice(1, 9).map((n, a) => `<details><summary><h3>${inline(fb[n][2])}</h3></summary>${prose(fb.slice(n + 1, hs[a + 2] ?? fb.length - 1))}</details>`);
  const half = Math.ceil(fq.length / 2);
  const faqBand = `<div class="faq bfq"><h2>FAQ</h2><div class="fqc"><div>${fq.slice(0, half).join('')}</div><div>${fq.slice(half).join('')}</div></div><p><a class="btn" href="/faq">FAQ</a></p></div>`;
  const head = `<${h.tag}${h.tag === 'h1' ? '' : ' class="h1"'}>${inline(h.text)}</${h.tag}>`;
  const html = `<div class="q1 q6"><div class="q1a">${crumbs(trail)}${head}<div class="q1d qi">${info}</div>${rate}${cont}</div><div class="q6f">${form}${rvs}<div class="q6d qi">${info}</div></div>${svs}<i class="svcut" aria-hidden="true"></i></div><div class="qbands"><div class="fband">${featured()}</div>${faqBand}</div>${D.length ? QUOTE_JS : ''}${FORM_JS}${turnstileJs}`;
  return { html: html + quotePrefill(), bodyClass: 'qf qf6', closing: false, quoteBar: false };
}

// ---- pictures by venue: every venue by area on the left, a wall of the venues we have photos of
const VENUES = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'content/venues.json'), 'utf8'));
const venuePhotos = (v) => v.photos.filter((x) => photos[x.id]);
/** Venues that have at least one photo we hold, most photos first. Each gets its own page at /venue/<slug>. */
export const venuesWithPhotos = () => VENUES.venues.filter((v) => venuePhotos(v).length).sort((a, b) => venuePhotos(b).length - venuePhotos(a).length);
const byName = (a, b) => a.name.toLowerCase().replace('the ', '').localeCompare(b.name.toLowerCase().replace('the ', ''));
function venues(entry, trail, h) {
  let side = '';
  let label = null;
  for (const { region, district } of VENUES.order) {
    const vs = VENUES.venues.filter((v) => v.region === region && v.district === district).sort(byName);
    if (!vs.length) continue;
    const group = district ? region : 'Further afield';
    if (group !== label) { side += `<p class="vg-lab">${esc(group)}</p>`; label = group; }
    const items = vs.map((v) => {
      const n = venuePhotos(v).length;
      return n ? `<li><a href="/venue/${v.slug}">${esc(v.name)}<span>${n}</span></a></li>` : `<li class="np">${esc(v.name)}</li>`;
    }).join('');
    side += `<details><summary><h2>${esc(district || region)}</h2><span>${vs.length}</span></summary><ul>${items}</ul></details>`;
  }
  const wall = venuesWithPhotos().map((v, k) => {
    const ph = venuePhotos(v);
    return `<li class="vg-t"><a href="/venue/${v.slug}">${pic(ph[0].id, { alt: ph[0].alt, sizes: '(min-width: 62rem) 24rem, 50vw', eager: k < 2 })}<span class="vg-n">${esc(v.name)}</span><span class="vg-c">${ph.length}</span></a></li>`;
  }).join('');
  // /portfolio ("Venue Gallery") is the same gallery under its own heading and intro.
  const lede = entry.data.path === '/portfolio' ? blocks(entry.body).find((b) => b[0] === 'p')?.[1] : '';
  const html = `${pageHead(h.text, trail, { tag: h.tag, lede })}<div class="vg-split"><nav class="vg-side" aria-label="Venues by area">${side}</nav><ul class="vg-grid vg-big">${wall}</ul></div>`;
  return { html, bodyClass: 'vgp vg9' };
}
/** Markup for one venue's page. */
export function venuePage(v) {
  const trail = [{ name: 'Home', path: '/' }, { name: 'Pictures', path: '/venue' }, { name: v.name, path: `/venue/${v.slug}` }];
  const figs = venuePhotos(v).map((x, k) => `<figure>${pic(x.id, { alt: x.alt, sizes: '(min-width: 62rem) 28rem, 100vw', eager: k === 0 })}${x.alt ? `<figcaption>${esc(x.alt)}</figcaption>` : ''}</figure>`).join('');
  return `${pageHead(v.name, trail)}<div class="vg-ven">${figs}</div><p class="kcat-b"><a class="btn" href="/venue">Pictures by Venue</a></p>`;
}

// ---- String Lighting catalog: drawn strands (src/lib/string-lights.js) with the product photo and, for the kinds
// named in a photo's own description, photos from events. Those show the kind; the cord colour in them is not known.
const STRING_EVENTS = {
  'Edison Bistro': ['337130_0a2bdcd8f5c54caebe9f2a15d412e86d~mv2.jpg', 'a16fb7_b448073eb3e14bfba9dee0caff8bfa06~mv2.jpg', 'a16fb7_bcc4f3ce861c4657abd08d01a89db936~mv2.jpg'],
  'Globe Bistro': ['a16fb7_0fcb0009bd5441bda4474bcec95e9bd8~mv2.jpg', '337130_7dc34e5d19b2419392266e8c69b8bec0~mv2.jpg', '337130_bcab982e28404d058dfb876710ce419b~mv2.jpg'],
  'Twinkle Lights': ['337130_fde8d225526d4d359de8ee4c84d318de~mv2.webp', 'a16fb7_75f863ba13194ea79b71c93bb4feefc7~mv2.jpg', 'a16fb7_6150ffea79124935ae9e4716ce539d1f~mv2.jpg'],
  'Spanish Moss Lighting': ['a16fb7_287fc827f63e4b2ba1617a83371b8211~mv2.jpg'],
  '/product-page/icicle-twinkle-lights': ['a16fb7_2c75eaa20e434bd5b7d02e63817496cd~mv2.jpg'],
  '/product-page/drop-down-edison-bistro-rgb': [],
};
async function stringCatalog(entry, trail, h) {
  const entries = await allEntries();
  const button = (href) => (entries.has(href) ? productButton(entries.get(href), entries, { mini: true }) : '');
  const pictures = (href, group) => {
    const own = blocks(entries.get(href)?.body || '').filter((b) => b[0] === 'img').map((b) => [b[1], b[2]]);
    const events = (STRING_EVENTS[href] || STRING_EVENTS[group] || []).map((id) => [id, photos[id]?.alt || '']);
    return [...own, ...events].filter(([id]) => photos[id]).map(([id, alt]) => `<figure>${pic(id, { alt: cleanAlt(alt), sizes: '20rem' })}</figure>`).join('');
  };
  return { html: `${pageHead(h.text, trail, { tag: h.tag, lede: entry.data.description })}${stringLights(entries, button, pictures)}`, bodyClass: 'slc' };
}

// ---- photo credit: the photographers' list, then every credited feature photo on one slanted film strip.
// content/photo-credits.json holds each photographer, their site when we have it, and the photos used on feature pages.
const CREDITS = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'content/photo-credits.json'), 'utf8'));
function photoCredit(entry, trail, h) {
  const intro = blocks(entry.body).find((b) => b[0] === 'p' && b[1].length >= 100);
  if (!intro) return null;
  const who = (c) => (c.url ? `<a href="${esc(c.url)}">${esc(c.name)}</a>` : esc(c.name));
  const names = `<ul class="pc-names">${CREDITS.map((c) => `<li>${who(c)}</li>`).join('')}</ul>`;
  const frames = CREDITS.flatMap((c) => c.photos.map((p) => `<figure>${pic(p.id, { alt: photos[p.id]?.alt || `Photo by ${c.name}`, sizes: '(min-width: 62rem) 22vw, 50vw' })}<figcaption>${who(c)}</figcaption></figure>`)).join('');
  return { html: `${pageHead(h.text, trail, { lede: intro[1], tag: h.tag })}${names}<div class="pc-clip"><div class="pc-film">${frames}</div></div>`, bodyClass: 'pcr' };
}

const BY_PATH = {
  '/': home,
  '/services': services,
  '/catalog/string-lighting-catalog': stringCatalog,
  '/reviews': reviews,
  '/venue': venues,
  // The old page listed 36 venues by a cover photo each; the previous host no longer serves 31 of those.
  '/portfolio': venues,
  '/get-a-quote': quoteWithStage,
  '/catalog': catalog,
  '/chandelier-pendant-catalog': chandeliers,
  '/led-dance-floor': danceFloor,
  '/catalog/event-wedding-band-video': videoCatalog,
  '/hanging-decor': hanging,
  '/led-lighting-catalog': ledCatalog,
  [SHOWROOM_PATH]: lampShowroom,
  '/about-wedding-lighting-co': about,
  '/faq': faq,
  '/stages': stages,
  '/wedding-decor-package-cost': packages,
  '/contact-us': contact,
  '/photo-credit': photoCredit,
  '/silk-florals': async (entry, trail, h) => silkFlorals(entry, trail, h, { postCard, entries: await allEntries() }),
};
const BY_TEMPLATE = {
  product,
  post,
  'blog-index': postListing,
  'blog-category': postListing,
  'blog-tag': postListing,
  'store-category': storeCategory,
};

// Markup placed under the header of a page that has no template of its own (src/pages/[...slug].astro).
const AFTER_HEAD = { '/drape-walls-backdrops-canopies': drapeSwatchbook };

export async function renderEntry(entry) {
  const entries = await allEntries();
  const trail = trailFor(entry, entries, site.nav);
  // One H1 per page: the first one the previous site had. A page that had none keeps
  // its heading as an H2 (styled the same) until the launch freeze on H1 text is lifted.
  const first = (entry.data.h1[0] || '').replace(/\u200b/g, '').trim();
  const h = first ? { text: first, tag: 'h1' } : { text: trail[trail.length - 1]?.name || entry.data.title.split(' | ')[0], tag: 'h2' };
  // Service pages: the ones in the Services menu plus every page a card on /services links to.
  const servicePaths = new Set([...SERVICE_PATHS, ...serviceCards(blocks(entries.get('/services')?.body)).map((c) => c.href)]);
  const fn = BY_PATH[entry.data.path] || (servicePaths.has(entry.data.path) && entry.data.template === 'page' ? service : BY_TEMPLATE[entry.data.template]);
  let out = fn ? await fn(entry, trail, h) : null;
  if (!out && ['page', 'catalog'].includes(entry.data.template)) out = await productList(entry, trail, h);
  return { trail, h, after: AFTER_HEAD[entry.data.path]?.() || '', ...(out || {}), bespoke: Boolean(out) };
}
