// Small HTML builders shared by the page templates. Everything here returns a
// string of static markup; nothing runs in the browser.
import site from '../data/site.json';
import { picture as sourcesFor, photos } from './photos.js';

export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Inline Markdown: bold and links. Enough for the short runs of text the templates place by hand. */
export function inline(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\\_/g, '_');
}

/**
 * Splits a Markdown body into blocks the templates can lay out by hand:
 *   ['img', id, alt, href|null, caption lines]  ['h', level, text]  ['p', text]
 *   ['ul'|'ol', items]  ['link', label, href]  ['raw', html]
 * A paragraph under a <!-- caption --> line is the caption of the photo before it, not a paragraph.
 */
export function blocks(body) {
  const out = [];
  let caption = false;
  for (const chunk of String(body || '').trim().split(/\n\s*\n/)) {
    const c = chunk.trim();
    if (!c) continue;
    if (/^<!--\s*caption\s*-->$/.test(c)) { caption = true; continue; }
    if (c.startsWith('<!--')) continue;
    if (caption) {
      caption = false;
      const photo = out.findLast((b) => b[0] === 'img');
      if (photo) { (photo[4] ||= []).push(c); continue; }
    }
    if (c.startsWith('<')) { out.push(['raw', c]); continue; }
    let m = c.match(/^\[!\[([^\]]*)\]\(wix:([^)]+)\)\]\(([^)]+)\)$/);
    if (m) { out.push(['img', decodeURIComponent(m[2]), m[1], m[3]]); continue; }
    m = c.match(/^!\[([\s\S]*)\]\(wix:([^)]+)\)$/);
    if (m) { out.push(['img', decodeURIComponent(m[2]), m[1].replace(/\\_/g, '_'), null]); continue; }
    m = c.match(/^(#{1,4})\s*([\s\S]*)$/);
    if (m) { if (m[2].trim()) out.push(['h', m[1].length, m[2].trim()]); continue; }
    if (/^(- |\d+\. )/.test(c)) {
      const items = c.split('\n').filter((l) => l.trim()).map((l) => l.replace(/^(- |\d+\. )/, ''));
      out.push([/^\d/.test(c) ? 'ol' : 'ul', items]);
      continue;
    }
    m = c.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (m) { out.push(['link', m[1], m[2]]); continue; }
    out.push(['p', c]);
  }
  return out;
}

/** Alt text that is only a file name says nothing, so it is dropped. */
export const cleanAlt = (a) => (/\.(jpe?g|png|webp)$/i.test(String(a || '').trim()) ? '' : String(a || ''));

/**
 * A responsive <picture> for a photo ID: AVIF first, then WebP, then a JPEG fallback.
 * Empty string when the photo is not in the manifest. The stylesheet sets
 * picture { display: contents }, so the <img> lays out as if it had no wrapper.
 */
export function pic(id, { alt, sizes = '(min-width: 62rem) 50vw, 100vw', eager = false, cls = '' } = {}) {
  const p = sourcesFor(id, sizes);
  if (!p) return '';
  const text = esc(cleanAlt(alt ?? photos[id]?.alt ?? ''));
  const load = eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
  const c = cls ? ` class="${cls}"` : '';
  if (p.single) return `<img${c} src="${p.single}" alt="${text}" width="${p.width}" height="${p.height}" ${load} decoding="async">`;
  return `<picture><source type="image/avif" srcset="${p.avif}" sizes="${p.sizes}"><source type="image/webp" srcset="${p.webp}" sizes="${p.sizes}"><img${c} src="${p.fallback}" alt="${text}" width="${p.width}" height="${p.height}" ${load} decoding="async"></picture>`;
}

/** Go Back, at the end of the breadcrumb. Without scripting it goes up one page (src/scripts/go-back.js). */
export const goBack = (up = '/') => `<a class="gobk" href="${up}"><span aria-hidden="true">\u2190</span>Go Back</a>`;

/** Breadcrumb: string lights. trail is [{ name, path }], home first. */
export function crumbs(trail) {
  if (!trail.length) return '';
  const last = trail[trail.length - 1];
  const links = trail.slice(0, -1).map((c) => `<li><a href="${c.path}">${esc(c.name)}</a></li>`).join('');
  return `<nav class="crumbs bc bc7" aria-label="Breadcrumb"><ol>${links}<li><span aria-current="page">${esc(last.name)}</span></li></ol>${goBack(trail.at(-2)?.path)}</nav>`;
}

/** Navy page header with the breadcrumb, the H1 and an optional lede. */
export function pageHead(h1, trail, { lede = '', extra = '', cls = '', tag = 'h1' } = {}) {
  // tag: a page that had no H1 on the previous site keeps its heading as an H2 until the launch freeze lifts.
  const hs = (Array.isArray(h1) ? h1 : [h1]).map((t) => `<${tag}${tag === 'h1' ? '' : ' class="h1"'}>${inline(t)}</${tag}>`).join('');
  return `<header class="ph${cls ? ' ' + cls : ''}">${crumbs(trail)}${hs}${lede ? `<p class="lede">${inline(lede)}</p>` : ''}${extra}</header>`;
}

const emailHref = esc(site.emailHref);

/** Closing band on most pages. */
export const cta = () => `<section class="cta"><h2>Tell us about your event!</h2><div class="actions"><a class="btn solid" href="/get-a-quote">Get A Quote</a><a class="btn" href="tel:${site.phone}">${site.phone}</a><a class="btn" href="${emailHref}">${site.email}</a></div></section>`;

/** Closing band on the blog and About. */
export const friends = (heading = "Let's be friends!") => `<section class="cta ctaf"><h2>${esc(heading)}</h2><div class="actions"><a class="btn solid" href="sms:${site.phone}">Text Us</a><a class="btn" href="tel:${site.phone}">Call us</a><a class="btn" href="mailto:${site.email}">Email us</a><a class="btn" href="${site.social[0].href}">Tag us on Instagram</a></div></section>`;

/** A photo's caption, with the photographer on a small line of its own. Empty when it has none: alt text is never a caption. */
const CREDIT = /^\W*photo\b|(?:Photography|Photo|Images)\W*$/i;
export function caption(lines = []) {
  const out = [];
  for (const raw of lines) {
    const line = raw.replace(/:\](\([^)]*\))\[/g, ':]$1 [');
    const m = line.match(/^(.*\S)[;,]?\s+(photo (?:by:? )?[A-Z].*)$/) || line.match(/^(.*\S)\s+(Photo:? (?:by:? )?[A-Z].*)$/);
    const parts = m && !/^\W*photo\b/i.test(line) ? [m[1].replace(/[;,]$/, ''), m[2][0].toUpperCase() + m[2].slice(1)] : [line];
    parts.forEach((p) => out.push((/^\W*photo/i.test(plain(p)) || (p.length < 120 && plain(p).length < 45 && CREDIT.test(plain(p)))) ? `<span class="fc-cr">${inline(p)}</span>` : `<span class="fc-t">${inline(p)}</span>`));
  }
  return out.length ? `<figcaption>${out.join('')}</figcaption>` : '';
}
const plain = (s) => s.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');

/** Lays out a run of blocks as ordinary prose: galleries, figures, buttons, headings, lists. */
export function prose(bl, { skipH1 = true } = {}) {
  let o = '';
  for (let i = 0; i < bl.length; i++) {
    const b = bl[i];
    if (b[0] === 'img') {
      let j = i;
      while (j < bl.length && bl[j][0] === 'img') j++;
      const g = bl.slice(i, j);
      if (g.length >= 3 && !g.some((x) => x[4])) o += `<div class="gal">${g.map((x) => pic(x[1], { alt: x[2], sizes: '(min-width: 62rem) 25vw, 50vw' })).join('')}</div>`;
      else o += g.map((x) => `<figure class="fig">${pic(x[1], { alt: x[2], sizes: '(min-width: 62rem) 46rem, 100vw' })}${caption(x[4])}</figure>`).join('');
      i = j - 1;
      continue;
    }
    if (b[0] === 'link') {
      let j = i;
      while (j < bl.length && bl[j][0] === 'link') j++;
      o += `<div class="actions">${bl.slice(i, j).map((x) => `<a class="btn" href="${x[2]}">${esc(x[1])}</a>`).join('')}</div>`;
      i = j - 1;
      continue;
    }
    if (b[0] === 'h') {
      if (b[1] === 1 && skipH1) continue;
      const lv = Math.max(b[1], 2);
      o += `<h${lv}>${inline(b[2])}</h${lv}>`;
    } else if (b[0] === 'p') o += `<p>${inline(b[1])}</p>`;
    else if (b[0] === 'ul' || b[0] === 'ol') o += `<${b[0]}>${b[1].map((x) => `<li>${inline(x)}</li>`).join('')}</${b[0]}>`;
    else if (b[0] === 'raw') o += b[1];
  }
  return o;
}

export const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' });
