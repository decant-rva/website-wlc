// The quote cart in the browser. On every page: the "Add to my quote" buttons and the "Design Choices" link.
// On /get-a-quote: the numbers on the service tiles and the list of picked items (#my-items).
// The list is kept in this browser only (localStorage) until the form is sent.
import * as C from '../lib/quote-cart.js';
import { catalogFor } from '../lib/quote-catalogs.js';
import { serviceGroup } from '../../server/lib/quote-form-data.js';

const KEY = 'wlc-quote';
const SENT = 'wlc-quote-sent';
let list = [];
const load = () => { try { list = C.parseCart(localStorage.getItem(KEY)); } catch { /* storage blocked: the list lasts for this page */ } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* as above */ } };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };

load();
document.documentElement.classList.add('qk-js');

// The form was sent and saved: the list has done its job.
try {
  if (location.pathname === '/quote-sent' && sessionStorage.getItem(SENT)) { sessionStorage.removeItem(SENT); list = []; save(); }
} catch { /* storage blocked */ }

// ---- every page
const form = document.querySelector('form.quote:not(.subscribe)');
const box = document.getElementById('my-items');
const link = el('a', 'qk-cart');
link.href = '/get-a-quote#my-items';
link.append(el('span', '', 'Design Choices'), el('b'));
if (!form) document.body.append(link);
const toast = el('div', 'qk-toast');
toast.setAttribute('role', 'status');
document.body.append(toast);
let timer;
function say(text, label, act) {
  toast.replaceChildren(el('span', '', text));
  if (label) { const b = el('button', '', label); b.type = 'button'; b.onclick = () => { act(); toast.classList.remove('qk-show'); }; toast.append(b); }
  toast.classList.add('qk-show');
  clearTimeout(timer);
  timer = setTimeout(() => toast.classList.remove('qk-show'), 6000);
}

function itemOf(b) {
  let x;
  try { x = JSON.parse(b.dataset.qk); } catch { return null; }
  // The LED dance floor: the floor and size showing on the page.
  if (b.dataset.qkFrom === 'floor') {
    const kind = document.querySelector('input[name=df-kind]:checked')?.closest('label').querySelector('.df-n')?.textContent || '';
    const size = document.querySelector('.df-o-size')?.textContent || '';
    const guests = document.querySelector('.df-gn')?.textContent || '';
    x = { ...x, name: `${kind} LED dance floor`.trim(), spec: [size, guests && `${guests} guests`].filter(Boolean).join(', ') };
  }
  return x;
}

function change(next) { list = next; save(); draw(); }

function remove(id) {
  const was = list;
  const item = list.find((x) => x.id === id);
  change(C.removeItem(list, id));
  if (item) say(`${item.name} removed.`, 'Undo', () => change(was));
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-qk]');
  if (!b) return;
  e.preventDefault();
  const x = itemOf(b);
  if (!x) return;
  const had = C.hasItem(list, x.id);
  // The floor button always takes what the page shows now; the others take the item back out.
  if (had && b.dataset.qkFrom !== 'floor') { remove(x.id); return; }
  const next = C.addItem(list, x);
  if (!C.hasItem(next, x.id)) { say(`That's ${C.MAX_ITEMS} items, as many as the list holds. Send it over and tell us the rest in your message.`); return; }
  change(next);
  say(had ? `${x.name} updated.` : `${x.name} added.`, 'See my quote', () => { location.href = link.href; });
});

// ---- the quote form
const tiles = form ? [...form.querySelectorAll('.q5t')].map((t) => ({ input: t.querySelector('input'), badge: t.querySelector('.qk-n'), name: t.querySelector('input').value, auto: false })) : [];
const order = tiles.map((t) => t.name);
let lit = '';
let opened = '';
let first = true;

// What the form sends.
function sync() { if (form) form.elements.items.value = C.formValue(list); }

function card(x) {
  const li = el('li', `qk-card qk-${serviceGroup(x.service)}`);
  li.dataset.s = x.service;
  const pic = el('span', 'qk-ph');
  if (x.img) { const i = el('img'); i.src = x.img; i.alt = ''; i.loading = 'lazy'; i.decoding = 'async'; pic.append(i); }
  else {
    // No photo of it: the service's own icon.
    const icon = tiles.find((t) => t.name === x.service)?.input.parentElement.querySelector('.si');
    if (icon) pic.append(icon.cloneNode(true));
  }
  const name = el(x.href ? 'a' : 'span', 'qk-nm', x.name);
  if (x.href) name.href = x.href;
  const words = el('div', 'qk-t');
  words.append(name);
  // Cut to two lines on screen so every box is the same size; the office gets all of it.
  if (x.spec) { const sp = el('span', 'qk-sp', x.spec); sp.title = x.spec; words.append(sp); }
  name.title = x.name;
  const note = el('input', 'qk-note');
  note.type = 'text'; note.value = x.note; note.maxLength = C.MAX_NOTE; note.placeholder = 'Add a note';
  note.setAttribute('aria-label', `Note for ${x.name}`);
  note.oninput = () => { list = C.setNote(list, x.id, note.value); save(); sync(); };
  // Enter in a note must not send the whole form.
  note.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); note.blur(); } };
  const side = el('div', 'qk-side');
  if (!x.one) {
    const q = el('div', 'qk-q');
    const n = el('b', '', String(x.qty));
    n.setAttribute('aria-live', 'polite');
    const step = (d, text, label) => {
      const b = el('button', '', text);
      b.type = 'button'; b.setAttribute('aria-label', label);
      b.onclick = () => {
        const now = list.find((y) => y.id === x.id);
        if (!now) return;
        list = C.setQty(list, x.id, now.qty + d);
        save(); sync();
        n.textContent = String(list.find((y) => y.id === x.id).qty);
      };
      return b;
    };
    q.append(step(-1, '−', `One less ${x.name}`), n, step(1, '+', `One more ${x.name}`));
    side.append(q);
  }
  const rm = el('button', 'qk-x', 'Remove');
  rm.type = 'button'; rm.setAttribute('aria-label', `Remove ${x.name}`);
  // The button goes with its card, so keyboard focus moves to the list's heading (or the first tile).
  rm.onclick = () => { remove(x.id); (box.hidden ? tiles[0].input : box.querySelector('h2')).focus({ preventScroll: true }); };
  side.append(rm);
  li.append(pic, words, side, note);
  return li;
}

function light(service) {
  lit = service;
  box.classList.toggle('qk-lit', Boolean(service));
  box.querySelectorAll('.qk-card').forEach((c) => {
    c.classList.toggle('qk-hot', Boolean(service) && c.dataset.s === service);
    c.classList.toggle('qk-dim', Boolean(service) && c.dataset.s !== service);
  });
  tiles.forEach((t) => t.input.parentElement.classList.toggle('qk-cur', Boolean(service) && t.name === service));
  const n = service ? list.filter((x) => x.service === service).length : 0;
  box.querySelector('.qk-say').textContent = service ? `${service}: ${n} ${n === 1 ? 'item' : 'items'} highlighted` : '';
}

// A group's heading: a press slides the colour bar open to a "Catalog" button for that kind of item.
function heading(service) {
  const name = service || 'Other';
  const h = el('h3', 'qk-h');
  const b = el('button', 'qk-cat', name);
  b.type = 'button';
  const tab = el('span', 'qk-tab');
  const go = el('a', 'qk-go', 'Catalog');
  go.href = catalogFor(service);
  go.setAttribute('aria-label', `Catalog: ${name}`);
  tab.append(go);
  h.append(b, tab);
  const show = () => { const on = opened === name; h.classList.toggle('qk-open', on); b.setAttribute('aria-expanded', String(on)); };
  // The whole row is the target, the colour bar included. Only one group is open at a time.
  h.onclick = (e) => {
    if (e.target.closest('.qk-go')) return;
    opened = opened === name ? '' : name;
    box.querySelectorAll('.qk-h').forEach((x) => x.qkShow());
  };
  h.qkShow = show;
  show();
  return h;
}

function drawForm() {
  if (!form || !box) return;
  const counts = C.countByService(list);
  for (const t of tiles) {
    const n = counts.get(t.name) || 0;
    t.badge.hidden = !n;
    t.badge.firstChild.textContent = n ? String(n) : '';
    t.badge.lastChild.textContent = n ? ` ${n === 1 ? 'item picked. Show it.' : 'items picked. Show them.'}` : '';
    // A tile ticked by an item loses its tick with its last item; one the visitor ticked keeps it.
    if (n) {
      if (first || !t.input.checked) t.auto = true;
      t.input.checked = true;
    } else if (t.auto) { t.input.checked = false; t.auto = false; }
  }
  first = false;
  box.hidden = !list.length;
  box.querySelector('.qk-list').replaceChildren(...C.groupItems(list, order).map((g) => {
    const s = el('li', `qk-g qk-${serviceGroup(g.service)}`);
    const ul = el('ul');
    ul.append(...g.items.map(card));
    s.append(heading(g.service), ul);
    return s;
  }));
  box.querySelector('.qk-tot').textContent = String(list.length);
  light(counts.get(lit) ? lit : '');
  sync();
}

function draw() {
  link.hidden = !list.length;
  link.lastChild.textContent = String(list.length);
  link.setAttribute('aria-label', `Design Choices, ${list.length} ${list.length === 1 ? 'item' : 'items'}`);
  document.querySelectorAll('[data-qk]').forEach((b) => {
    const x = itemOf(b);
    b.setAttribute('aria-pressed', String(Boolean(x) && C.hasItem(list, x.id)));
  });
  drawForm();
}

if (form && box) {
  // A tile with items in it stays ticked; a press shows those items instead.
  tiles.forEach((t) => t.input.addEventListener('click', (e) => {
    if (!list.some((x) => x.service === t.name)) { t.auto = false; return; }
    e.preventDefault();
    light(lit === t.name ? '' : t.name);
    if (lit) box.querySelector('.qk-hot')?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }));
  form.addEventListener('submit', () => { sync(); try { sessionStorage.setItem(SENT, '1'); } catch { /* storage blocked */ } });
  // A drape mix or a stage sent here from its builder (the scripts in the page leave them in this list).
  const sent = window.qkQueue || [];
  for (const x of sent) list = C.addItem(list, x);
  if (sent.length) { save(); history.replaceState(null, '', location.pathname + location.hash); }
}
addEventListener('storage', (e) => { if (e.key === KEY) { load(); draw(); } });
// Back from another page: the browser may show the old copy of this one.
addEventListener('pageshow', (e) => { if (e.persisted) { load(); draw(); } });
draw();
if (box && location.hash === '#my-items' && list.length) box.scrollIntoView({ block: 'start' });
