// The LED Lighting catalog (/led-lighting-catalog): every light hangs under a can on a truss, in a glow,
// with a small menu screen below it, like the one on the back of a fixture. The screen shows the light's
// type and name; while the light is hovered, focused or picked it shows more about the product.
//
// A click or tap holds a light up until it is clicked or tapped again. Without scripting, both pages of
// each screen are shown one above the other, so every product link is still there.
import { esc } from './html.js';

// What each screen says. Keyed by the last part of the product's URL, or by slug(name) for a light that
// has no product page yet. `kind`: 'scene' for a photo of a lit scene (kept in its own colours, in a
// round frame), 'soft' for a product photo whose background is not white.
// Lines and specs were checked against each product page on 30 November 2026. A light that is not
// listed here still gets a tile, with its name only.
export const LED_INFO = {
  'chauvet-rogue-r2x': { type: 'wash light', line: 'Moving wash light that adds movement across walls or a dance floor.', specs: ['19 RGBW LEDs', '12° to 49° zoom'] },
  'astera-ax3': { type: 'puck light', line: 'Wireless puck that works as an uplight, a spotlight or an accent light.', specs: ['Wireless', 'Up to 20 hours'] },
  'ezpin-zoom': { type: 'pin spot', line: 'Makes centerpieces and other details stand out.', specs: ['5° to 25° zoom', 'Wireless remote'] },
  'rgb-led-flowers': { type: 'decor light', line: 'For centerpieces, accent lighting or walkway decor.', specs: ['Wireless', 'Up to 12 hours'], kind: 'scene' },
  'led-globe-light': { type: 'decor light', line: 'Adds warmth and charm to weddings and parties.', specs: [] },
  'flex-wireless-pin-wash': { type: 'pin spot', line: 'Highlights decor, lights faces or washes a bar.', specs: ['Wireless'] },
  'led-spotlight': { type: 'spotlight', line: 'For entrances and decor at weddings, proms and events.', specs: ['18W'] },
  'chauvet-colorband-rgb-led-batton': { type: 'wash light', line: 'A linear wash light for ambient light and uplighting.', specs: ['RGB', 'Three zones of control'] },
  'hex-cruz-wireless-uplight-bar': { type: 'uplight', line: 'Wireless uplight bar for ambient light at weddings and events.', specs: ['Wireless', 'Battery-powered'] },
  'led-leko': { type: 'spotlight', line: 'Lights a specific area with precise control of the beam.', specs: ['Adjustable beam angle', 'Shutter system'] },
  'flex-fuel-wireless-pin-spot': { type: 'pin spot', line: 'Lights up centerpieces and tablescapes.', specs: ['Wireless', 'Low profile'] },
  'chauvet-colordash-12-ip': { type: 'wash light', line: 'LED wash light for indoor and outdoor use.', specs: ['RGBWA+UV', 'Indoor and outdoor'] },
  'adj-jolt': { type: 'strobe', line: 'High-impact strobe and color effects.', specs: ['High-powered LEDs', 'Compact design'] },
  'chauvet-intimidator-375z': { type: 'moving head', line: 'Adds color and motion to a dance floor, in time with the music.', specs: ['Zoom', 'Refocused remotely', 'Takes gobos'] },
  'astera-titan-tube': { type: 'tube light', line: 'Battery-powered LED tube with tunable white light and color.', specs: ['Battery-powered', 'Pixel control'] },
  'rgb-wireless-led-lighting-pucks': { type: 'puck light', line: 'For detail work and getting light into hard-to-reach places.', specs: ['RGB', 'Wireless'], kind: 'soft' },
  // No product page yet: the type is all we say until the owner supplies the details.
  'astera-ax5': { type: 'par light' },
  'intimidator-375z-spot': { type: 'moving head' },
  'retro-cob-light': { type: 'retro light' },
  'kinetic-light': { type: 'kinetic light' },
  'black-neon-flex-lights': { type: 'neon flex', kind: 'scene' },
};
const COMING = 'New to the catalog. Details to come.';

export const slug = (name) => String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Toggles a light on a click or tap. Only `click` is used, so a finger drag still scrolls the page.
const JS = `<script>(()=>{const s=document.querySelector('.ltr');if(!s)return;s.classList.add('ltr-js');s.addEventListener('click',e=>{const b=e.target.closest('.ltr-lamp');if(!b)return;b.setAttribute('aria-pressed',b.closest('li').classList.toggle('ltr-on'))})})()</script>`;

/**
 * lights: [{ name, key, href, photo }]
 *   key    the product's URL slug, or slug(name) for a light with no page
 *   href   the product page, or undefined
 *   add    the "Add to my quote" button's HTML, or ''
 *   photo  the photo's HTML (a <picture> or <img>, alt ""), or ''
 */
export function ledTruss(lights) {
  const total = lights.length;
  const items = lights.map((l, k) => {
    const info = LED_INFO[l.key] || {};
    const type = info.type || '';
    const line = info.line || (l.href ? '' : COMING);
    const specs = info.specs || [];
    const label = `${l.name}${type ? `, ${type}` : ''}: show more on its screen`;
    const rest = `<div class="ltr-pg ltr-a"><p class="ltr-top"><span>${esc(type)}</span><span>${String(k + 1).padStart(2, '0')}/${total}</span></p><h3 class="ltr-nm">${esc(l.name)}</h3><p class="ltr-sp">${esc(specs[0] || '')}</p></div>`;
    const more = `<div class="ltr-pg ltr-b">${line ? `<p class="ltr-ln">${esc(line)}</p>` : ''}${specs.length ? `<p class="ltr-sp">${specs.map(esc).join(' / ')}</p>` : ''}${l.href ? `<a href="${l.href}">View product<span class="ltr-sr">: ${esc(l.name)}</span> &gt;</a>` : ''}</div>`;
    return `<li${info.kind ? ` class="ltr-${info.kind}"` : ''}><button class="ltr-lamp" type="button" aria-pressed="false" aria-label="${esc(label)}"><span class="ltr-rig"></span><span class="ltr-can"></span><span class="ltr-pool"></span>${l.photo || ''}</button><div class="ltr-scr"><div class="ltr-lcd">${rest}${more}</div><span class="ltr-keys"><i></i><i></i><i></i><i></i></span></div>${l.add || ''}</li>`;
  }).join('');
  return `<section class="ltr" aria-label="LED lighting"><p class="ltr-hint"><span class="ltr-hov">Hover a light to read more on its screen. Click to keep it up, click again to put it back.</span><span class="ltr-tap">Tap a light to read more on its screen. Tap again to put it back.</span></p><ul class="ltr-l">${items}</ul><div class="actions ltr-act"><a class="btn solid" href="/get-a-quote">Get A Quote</a><a class="btn" href="/catalog">Browse Catalog</a></div></section>${JS}`;
}
