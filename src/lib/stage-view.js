// The stage builder's markup on /stages. One function, no imports: the server calls it for the
// first state and the page script calls it again after every tap (the page inlines this file
// with its `export` keywords removed). M is the model, src/lib/stage-model.js.
// Everything written here comes from the model's own constants, so nothing needs escaping.

export function stageInner(M, st) {
  const m = M.measure(st.cells);
  const cells = st.cells.map((on, i) => {
    const row = Math.floor(i / M.COLS) + 1;
    const col = (i % M.COLS) + 1;
    const label = `${on ? 'Remove the deck at' : 'Add a deck at'} row ${row}, column ${col}`;
    return `<button type="button" class="stg-c" data-act="cell" data-v="${i}" aria-pressed="${on}" aria-label="${label}"></button>`;
  }).join('');
  const options = M.PRESETS.map(([id, name]) => `<option value="${id}"${st.preset === id ? ' selected' : ''}>${name}</option>`).join('');
  const buttons = M.PRESETS.map(([id, name]) => `<button type="button" class="stg-p" data-act="preset" data-v="${id}">${name}</button>`).join('');
  const heights = M.HEIGHTS.map((h) => `<button type="button" class="stg-o" data-act="height" data-v="${h}" aria-pressed="${st.height === h}">${M.heightName(h)}</button>`).join('');
  const skirtName = { black: 'Black', white: 'White', none: 'None' };
  const skirts = M.SKIRTS.map((k) => `<button type="button" class="stg-o" data-act="skirt" data-v="${k}" aria-pressed="${st.skirt === k}">${skirtName[k]}</button>`).join('');
  const size = m.count ? `${m.width} x ${m.depth} ft` : 'Empty floor';
  const detail = m.count ? `${m.area} sq ft, ${M.heightName(st.height)} off the floor` : 'Nothing placed yet';
  const send = m.count
    ? `<a class="btn stg-send" href="/get-a-quote?stage=${M.encodeStage(st)}">Send this stage with my quote</a>`
    : '<p class="stg-n">Place a deck and you can send the stage with your quote.</p>';
  return `<div class="stg-in">
<div class="stg-floor">
<p class="stg-how">Build yours right here. Tap the floor to drop in a deck, tap again to pull it. Every square is 4 x 4 feet.</p>
<p class="stg-ends" aria-hidden="true"><span>Back wall</span><span>24 ft across</span></p>
<div class="stg-grid" role="group" aria-label="Stage floor, 6 squares across and 4 deep. The back wall is row 1.">${cells}</div>
<p class="stg-aud" aria-hidden="true">Your guests are down here</p>
<label class="stg-menu"><span>Start from a common size:</span><select data-act="preset-menu"><option value=""${st.preset ? '' : ' selected'}>Pick a size...</option>${options}</select></label>
<div class="stg-pre" role="group" aria-label="Start from a common size"><span aria-hidden="true">Start from:</span>${buttons}</div>
</div>
<div class="stg-card">
<p class="stg-k">Your stage</p>
<p class="stg-size">${size}</p>
<p class="stg-det">${detail}</p>
<p class="stg-fit">${M.fitLine(m.area)}</p>
<div class="stg-g" role="group" aria-label="How high?"><p class="stg-k" aria-hidden="true">How high?</p><div class="stg-os">${heights}</div><p class="stg-n">8 inches is standard for most wedding stages.</p></div>
<div class="stg-g" role="group" aria-label="Skirt"><p class="stg-k" aria-hidden="true">Skirt</p><div class="stg-os">${skirts}</div></div>
<div class="stg-g" aria-hidden="true"><p class="stg-k">From the front</p><div class="stg-fr"><i class="stg-fv" data-skirt="${st.skirt}" style="--w:${m.width};--h:${st.height}"></i></div></div>
${send}
<p class="stg-n">Bringing lights or drape too? The stage comes on the same delivery, which saves you on labor.</p>
</div>
</div>`;
}
