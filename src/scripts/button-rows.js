// Shapes a row of buttons like the "Design Choices" link: straight at both ends of the row, slanted where two
// buttons meet. A row that wraps gets straight ends on every line. Without scripting the buttons stay rectangles.
const hd = document.querySelector('.hd');
const rows = [...document.querySelectorAll('.actions')].map((box) => ({ box, items: () => [...box.children].filter((n) => n.matches('.btn')) }));
if (hd) rows.push({ box: hd, head: true, items: () => [...hd.querySelectorAll('.q, .menu>summary')] });

function shape({ items, head }) {
  const all = items();
  const on = all.filter((n) => n.getClientRects().length);
  const lines = [];
  for (const n of on) {
    const r = n.getBoundingClientRect();
    const last = lines.at(-1);
    // Same line when they overlap from top to bottom.
    if (last && r.top < last.bottom - 2 && r.bottom > last.top + 2) { last.items.push(n); last.top = Math.min(last.top, r.top); last.bottom = Math.max(last.bottom, r.bottom); } else lines.push({ top: r.top, bottom: r.bottom, items: [n] });
  }
  all.forEach((n) => n.classList.remove('bev', 'bev-l', 'bev-r'));
  for (const { items: line } of lines) {
    line.forEach((n, i) => {
      const left = i > 0 || (Boolean(head) && line.length === 1); // alone in the header: slanted toward the page
      const right = i < line.length - 1;
      if (left || right) n.classList.add('bev');
      n.classList.toggle('bev-l', left);
      n.classList.toggle('bev-r', right);
    });
  }
}

const draw = () => rows.forEach(shape);
draw();
document.fonts?.ready.then(draw);
const seen = new ResizeObserver((entries) => entries.forEach((e) => { const r = rows.find((x) => x.box === e.target); if (r) shape(r); }));
rows.forEach((r) => seen.observe(r.box));

// The phone button in the footer: its right end runs along the panel's slanted edge, which crosses a fifth of the
// panel's width from top to bottom (.ft2 .fa in site.css). How steep that is depends on the panel's size.
const panel = document.querySelector('.ft2 .fa');
const phone = panel?.querySelector('.btn');
if (phone) new ResizeObserver(() => {
  phone.style.setProperty('--fs', `${((panel.offsetWidth * 0.2 * phone.offsetHeight) / panel.offsetHeight).toFixed(1)}px`);
}).observe(panel);
