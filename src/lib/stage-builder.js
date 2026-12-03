// The stage builder on /stages (vault decision D-029): tap squares on a floor grid to build a
// stage, pick a height and a skirt, and send it with a quote request.
// The server renders the first state; a small inline script re-renders it on each tap with the
// same model and view code, inlined here so there is one copy of each. Without scripting the
// page shows the 12 x 16 stage and the controls do nothing.
import fs from 'node:fs';
import path from 'node:path';
import * as M from './stage-model.js';
import { stageInner } from './stage-view.js';

const read = (f) => fs.readFileSync(path.resolve(process.cwd(), f), 'utf8');
const inlined = (f) => read(f).replace(/^export /gm, '');
// JSON inside <script> must not be able to close the tag.
const json = (x) => JSON.stringify(x).replace(/</g, '\\u003c');

const NAMES = Object.keys(M);

export const START = { cells: M.presetCells('band34'), height: 8, skirt: 'black', preset: 'band34' };

// After a tap the whole builder is drawn again, so keyboard focus is put back on the control
// that was used.
const CONTROLLER = `
const M={${NAMES.join(',')}};
const root=document.getElementById('stg');
let st=${json(START)};
const draw=(sel)=>{root.innerHTML=stageInner(M,st);const f=root.querySelector(sel);if(f)f.focus({preventScroll:true})};
const preset=(id)=>{const c=M.presetCells(id);if(!c)return false;st={...st,cells:c,preset:id==='clear'?'':id};return true};
root.addEventListener('click',(e)=>{
  const b=e.target.closest('button[data-act]');if(!b||!root.contains(b))return;
  const a=b.dataset.act,v=b.dataset.v;
  if(a==='cell')st={...st,cells:M.toggle(st.cells,Number(v)),preset:''};
  else if(a==='preset'){if(!preset(v))return}
  else if(a==='height')st={...st,height:Number(v)};
  else if(a==='skirt')st={...st,skirt:v};
  else return;
  draw('button[data-act="'+a+'"][data-v="'+v+'"]');
});
root.addEventListener('change',(e)=>{
  const s=e.target.closest('select[data-act="preset-menu"]');if(!s||!preset(s.value))return;
  draw('select[data-act="preset-menu"]');
});`;

export function stageBuilder() {
  const script = `(()=>{${inlined('src/lib/stage-model.js')}\n${inlined('src/lib/stage-view.js')}\n${CONTROLLER}})()`;
  return `<section class="stg" id="stg" aria-label="Stage builder">${stageInner(M, START)}</section><script>${script}</script>`;
}

// On /get-a-quote: a link from the builder (?stage=…) becomes an item in the quote
// (src/scripts/quote-cart.js reads window.qkQueue). Anything the builder did not write is ignored (parseStage returns null).
export function stageQuotePrefill() {
  return `<script>(()=>{${inlined('src/lib/stage-model.js')}
const st=parseStage(new URLSearchParams(location.search).get('stage'));if(!st)return;
const text=quoteText(st);if(!text)return;
(window.qkQueue=window.qkQueue||[]).push({id:'stage:'+encodeStage(st),name:'Stage',service:'Staging',href:'/stages',spec:text.replace(/^Stage from the stage builder: /,'').replace(/\\n(Plan, back wall at the top)[^\\n]*\\n/,' $1: ').replace(/\\n/g,' / '),one:true})})()</script>`;
}
