// The drape swatchbook on /drape-walls-backdrops-canopies (vault decision D-016): fabric samples on a line, color
// families, a fan of chips sorted light to dark, and "Your mix" with a rough backdrop preview.
// The server renders the first state; a small inline script re-renders it on each tap with
// the same model and view code, inlined here so there is one copy of each.
import fs from 'node:fs';
import path from 'node:path';
import * as M from './drape-model.js';
import { START, swatchbookInner } from './drape-view.js';

const read = (f) => fs.readFileSync(path.resolve(process.cwd(), f), 'utf8');
export const DRAPES = JSON.parse(read('content/drapes.json'));
const inlined = (f) => read(f).replace(/^export /gm, '');
// JSON inside <script> must not be able to close the tag.
const json = (x) => JSON.stringify(x).replace(/</g, '\\u003c');

const NAMES = Object.keys(M).filter((k) => typeof M[k] === 'function');

const CONTROLLER = `
const M={${NAMES.join(',')}};
const root=document.getElementById('dsw'),D=JSON.parse(document.getElementById('dsw-data').textContent);
let st={...START};
// The rows that scroll sideways: arrows, faded edges and a bar while there is more to see.
const rails=()=>[...root.querySelectorAll('.dsw-rail')];
const mark=(r)=>{
  const x=r.firstElementChild,max=x.scrollWidth-x.clientWidth,more=max>4&&getComputedStyle(x).overflowX==='auto';
  r.classList.toggle('dsw-more',more);
  r.classList.toggle('dsw-hasl',more&&x.scrollLeft>4);
  r.classList.toggle('dsw-hasr',more&&x.scrollLeft<max-4);
  const i=r.querySelector('.dsw-pos i');
  if(more){const w=x.clientWidth/x.scrollWidth*100;i.style.width=w+'%';i.style.left=x.scrollLeft/max*(100-w)+'%'}
};
const markAll=()=>rails().forEach(mark);
root.addEventListener('scroll',(e)=>{const r=e.target.closest('.dsw-rail');if(r)mark(r)},{capture:true,passive:true});
addEventListener('resize',markAll);
root.addEventListener('click',(e)=>{
  const b=e.target.closest('[data-go]');if(!b)return;
  const x=b.parentElement.firstElementChild;
  x.scrollBy({left:Number(b.dataset.go)*x.clientWidth*.75,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
});
// Fabrics with no colors in a family (they drop off the line).
const gone=(s)=>D.fabrics.filter((f)=>M.fabricCount(D,s.fam,f.id)===0).map((f)=>f.id);
root.addEventListener('click',(e)=>{
  const b=e.target.closest('[data-act]');if(!b||!root.contains(b))return;
  const a=b.dataset.act,v=b.dataset.v;
  if(b.disabled)return;
  if(a==='fab')st={...st,fab:v};
  else if(a==='fam'){
    const was=gone(st),fam=Number(v),fab=st.fab!=='all'&&M.fabricCount(D,fam,st.fab)===0?'all':st.fab,next={...st,fam,fab},now=gone(next);
    st={...next,fresh:{fall:now.filter((x)=>!was.includes(x)),hang:was.filter((x)=>!now.includes(x))}};
  }
  else if(a==='sel')st={...st,sel:v};
  else if(a==='add')st={...st,mix:M.addToMix(st.mix,v)};
  else if(a==='rm')st={...st,mix:M.removeFromMix(st.mix,v)};
  else if(a==='lead')st={...st,mix:M.leadMix(st.mix,v)};
  else if(a==='use')st={...st,use:M.toggleUse(st.use,v)};
  else if(a==='light')st={...st,light:Number(v)};
  else return;
  // The redraw must not send the rows back to their start. A new family or fabric is a new fan, so that one does start over.
  const was=new Map(rails().map((r)=>[r.dataset.rail,r.firstElementChild.scrollLeft]));
  root.innerHTML=swatchbookInner(M,D,st);
  rails().forEach((r)=>{if(r.dataset.rail!=='fan'||(a!=='fam'&&a!=='fab'))r.firstElementChild.scrollLeft=was.get(r.dataset.rail)||0});
  markAll();
  st={...st,fresh:null};
  // Keep keyboard focus on the control that was used, or the nearest one that can take it
  // ("Add to my mix" is disabled once the color is in the mix, so focus moves to "Send my mix").
  const ok=':not([disabled])',same=root.querySelector('button[data-act="'+a+'"][data-v="'+CSS.escape(v)+'"]'+ok)||root.querySelector('button[data-act="'+a+'"]'+ok)||root.querySelector('.dsw-send');
  if(same)same.focus({preventScroll:true});
});
markAll();`;

export function drapeSwatchbook() {
  const script = `(()=>{${inlined('src/lib/drape-model.js')}\n${inlined('src/lib/drape-view.js')}\n${CONTROLLER}})()`;
  return `<section class="dsw" id="dsw" aria-label="Drape swatchbook">${swatchbookInner(M, DRAPES, START)}</section><script type="application/json" id="dsw-data">${json(DRAPES)}</script><script>${script}</script>`;
}

// On /get-a-quote: a link from the swatchbook (?drapes=…&setup=…) becomes an item in the quote, which ticks Drapes
// (src/scripts/quote-cart.js reads window.qkQueue).
export function quotePrefill() {
  const slim = { colors: DRAPES.colors, families: DRAPES.families, fabrics: DRAPES.fabrics.map(({ id, name, sheer, colors }) => ({ id, name, sheer, colors })) };
  return `<script>(()=>{${inlined('src/lib/drape-model.js')}
const q=new URLSearchParams(location.search),use=parseUses(q.get('setup'));
const D=${json(slim)},mix=parseDrapes(D,q.get('drapes'));if(!mix.length&&!use.length)return;
(window.qkQueue=window.qkQueue||[]).push({id:'drapes:'+mix.join(','),name:'Drape mix',service:'Drapes',href:'/drape-walls-backdrops-canopies',spec:quoteSpec(D,mix,use),one:true})})()</script>`;
}
