// /silk-florals: "the big index". Five numbered sections; each vine, runner and roll has a drawn
// strip that rolls out when it scrolls into view, with the real photo beside its name where we hold one.
// Copy and items: content/silk-florals.json. Drawings: public/img/silk.
import fs from 'node:fs';
import path from 'node:path';
import { blocks, esc, inline, pageHead, pic } from './html.js';
import { addButton, thumb } from './quote-services.js';
import { slug } from './led-truss.js';

const DATA = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'content/silk-florals.json'), 'utf8'));
const SECTIONS = ['vines', 'runners', 'drops', 'rolls', 'trees'];
const INDEX_LABEL = { rolls: 'Greenery rolls & hedges', runners: 'Runners & garlands' };

// Marks each strip as it comes into view so it rolls out then. Without script, or with reduced motion, every strip is simply shown.
const ROLL_JS = `<script>(()=>{const r=document.querySelector('.sf');if(!r||matchMedia('(prefers-reduced-motion:reduce)').matches||!('IntersectionObserver'in window))return;r.classList.add('sf-js');const o=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('on');o.unobserve(e.target)}}),{threshold:.1});r.querySelectorAll('.sf-an').forEach(s=>o.observe(s))})()</script>`;

const tile = (name, h) => `<i class="sf-tile" aria-hidden="true" style="background-image:url(/img/silk/${name}.svg);height:${h}rem"></i>`;
const add = (name, spec, id) => addButton({ id: `silk:${slug(name)}`, name, service: 'Silk Florals & Trees', href: '/silk-florals', img: id ? thumb(id) : '', spec });
const photo = (x, sizes) => (x.photo ? pic(x.photo, { alt: x.alt || '', sizes }) : '');
const head = (key, n, s, extra = '') => `<div class="sf-in sf-hd"><div><b class="sf-no" aria-hidden="true">0${n}</b><h2>${esc(s.title)}</h2><p>${esc(s.text)}</p>${extra}</div>${s.photo ? `<figure>${photo(s, '(min-width: 62rem) 36rem, 100vw')}</figure>` : ''}</div>`;

/** A vine or runner: the drawn strip edge to edge, then the photo, name, size and a line about it. */
function row(x) {
  const p = photo(x, '9.5rem');
  return `<li class="sf-an"><div class="sf-strip">${tile(x.tile, x.h)}</div><div class="sf-in sf-it${x.cut ? ' cut' : ''}">${p}<div><h3>${esc(x.name)}</h3><p class="sf-sz">${esc(x.size)}</p><p>${esc(x.text)}</p>${add(x.name, x.size, x.photo)}</div></div></li>`;
}

export function silkFlorals(entry, trail, h, { postCard, entries }) {
  const d = entry.data;
  const D = DATA;
  const n = (key) => SECTIONS.indexOf(key) + 1;
  const idx = `<ol class="sf-idx">${SECTIONS.map((k, i) => `<li><a href="#${k}"><span>${esc(INDEX_LABEL[k] || D[k].title)}</span><b>0${i + 1}</b></a></li>`).join('')}</ol>`;
  const top = `${pageHead(h.text, trail, { lede: D.lede, extra: idx, tag: h.tag, cls: 'sf-ph' })}<div class="sf-top sf-an">${tile('vine-ruscus', 6.25)}</div>`;
  const film = `<div class="sf-film">${D.film.map((x, k) => pic(x.photo, { alt: x.alt, sizes: '(min-width: 62rem) 24rem, 100vw', eager: k === 0 })).join('')}</div><p class="sf-cr">${esc(D.filmCredit)}</p>`;

  const vines = `<section class="sf-sec" id="vines">${head('vines', n('vines'), D.vines)}<ul class="sf-rows">${D.vines.items.map(row).join('')}</ul></section>`;
  const runners = `<section class="sf-sec m" id="runners">${head('runners', n('runners'), D.runners)}<ul class="sf-rows">${D.runners.items.map(row).join('')}</ul></section>`;

  const colors = `<ul class="sf-col" aria-label="Colors">${D.drops.colors.map(([name, hex]) => `<li><i style="background:${hex}" aria-hidden="true"></i>${esc(name)}</li>`).join('')}</ul>`;
  const dropPhotos = `<div class="sf-in sf-ev">${D.drops.photos.map((x) => `<span${x.cut ? ' class="cut"' : ''}>${photo(x, '(min-width: 62rem) 24rem, 100vw')}</span>`).join('')}</div><p class="sf-cr">${esc(D.drops.credit)}</p>`;
  const drops = `<section class="sf-sec n" id="drops">${head('drops', n('drops'), D.drops, colors + add(D.drops.title, '', D.drops.photo))}${dropPhotos}</section>`;

  const rollRows = D.rolls.items.map((x) => `<li class="sf-an"><div class="sf-matw"><i class="sf-mat" aria-hidden="true" style="background-image:url(/img/silk/${x.tile}.svg)"></i></div><div class="sf-in sf-it"><div><h3>${esc(x.name)}</h3><p>${esc(x.text)}</p>${add(x.name, '', x.photo)}</div></div></li>`).join('');
  const hedges = `<div class="sf-in sf-hg"><dl>${D.rolls.hedges.map((x) => `<div><dt>${esc(x.name)}</dt><dd>${esc(x.size)}${add(x.name, x.size, x.photo)}</dd></div>`).join('')}</dl><p>${esc(D.rolls.hedgeText)}</p></div>`;
  const rolls = `<section class="sf-sec" id="rolls">${head('rolls', n('rolls'), D.rolls)}<ul class="sf-rl">${rollRows}</ul>${hedges}</section>`;

  const treeCards = D.trees.items.map((x) => `<li><figure${x.cut ? ' class="cut"' : ''}>${photo(x, '(min-width: 62rem) 11rem, 50vw')}</figure><h3>${esc(x.name)}</h3><p class="sf-sz">${esc(x.size)}</p><p>${esc(x.text)}</p>${add(x.name, x.size, x.photo)}</li>`).join('');
  const trees = `<section class="sf-sec m" id="trees">${head('trees', n('trees'), D.trees)}<ul class="sf-in sf-tr">${treeCards}</ul></section>`;

  // The buttons and the "more" heading still come from the page's Markdown.
  const bl = blocks(entry.body);
  const links = bl.filter((b) => b[0] === 'link');
  const more = bl.find((b) => b[0] === 'h' && /^MORE\b/i.test(b[2]))?.[2] || '';
  const why = `<section class="sf-sec sf-why"><div class="sf-in"><h2>Why silk?</h2><ul>${D.why.map(([a, b]) => `<li><h3>${esc(a)}</h3><p>${esc(b)}</p></li>`).join('')}</ul><div class="actions"><a class="btn solid" href="/get-a-quote">Get A Quote</a>${links.map((x) => `<a class="btn" href="${x[2]}">${esc(x[1])}</a>`).join('')}</div></div></section>`;
  const related = (d.related || []).map((p) => entries.get(p)).filter(Boolean);
  const rel = related.length ? `<section class="rel">${more ? `<h2>${inline(more)}</h2>` : ''}<ul class="posts">${related.map(postCard).join('')}</ul></section>` : '';

  return { html: `<div class="sf">${top}${film}${vines}${runners}${drops}${rolls}${trees}${why}${rel}</div>${ROLL_JS}`, bodyClass: 'sfp' };
}
