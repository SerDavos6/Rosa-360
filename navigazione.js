// ===== Navigazione moderna (dic 2026) =====
// - Partita: si apre scorrendo da destra sopra la schermata di prima e "Indietro" la richiude verso destra (come le app native)
// - Dalla partita si torna indietro anche trascinando dal bordo sinistro dello schermo
// - Schede dal basso (giocatore, avversario, MVP…): sfondo che si scurisce, maniglia, chiusura animata e trascinandole verso il basso
// - Cambio scheda in basso: dissolvenza con un piccolo scorrimento e icona che "rimbalza"
// - Pulsanti e carte che si abbassano leggermente al tocco
// Niente animazioni per chi ha scelto "riduci movimento" nel telefono.
(function(){
const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE='cubic-bezier(.2,.8,.2,1)',DUR=340;
const st=document.createElement('style');st.textContent=`
@keyframes fxl{from{transform:translateX(-14px);opacity:0}}
@keyframes fxr{from{transform:translateX(14px);opacity:0}}
.fx-l,.fx-r{animation-duration:.28s!important;animation-timing-function:cubic-bezier(.2,.8,.2,1)!important}
@keyframes rvfade{from{background:rgba(5,8,14,0)}}
@keyframes rvpop{0%{transform:scale(1)}40%{transform:scale(1.22)}100%{transform:scale(1)}}
.pmw{animation:rvfade .28s ease-out;-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)}
.pm{animation-duration:.36s;animation-timing-function:cubic-bezier(.2,.9,.25,1.05);touch-action:pan-y}
.pm::before{content:"";display:block;width:42px;height:5px;border-radius:3px;background:var(--mu);opacity:.35;margin:-8px auto 10px}
.bn .on span{animation:rvpop .38s cubic-bezier(.3,1.6,.5,1)}
@media (hover:none){
 button:not(:disabled):active,.fut:active,.hm-row:active,.rv-motm:active,.rv-opp:active,.rv-rec:active{transform:scale(.97);transition:transform .08s}
 .bn button:active{transform:none}.bn button:active span{transform:scale(.88)}
}
html.rv-push #app{background:transparent!important}
html.rv-push #app>.view{background:var(--bg)}
html.rv-anim #app{z-index:1}
.rv-snap{position:fixed;display:flex;flex-direction:column;overflow:hidden;pointer-events:none;background:var(--bg)}
.rv-snap>.view{flex:1 1 auto;min-height:0;overflow:hidden}
.rv-snap.pop{box-shadow:-12px 0 30px rgba(0,0,0,.35)}
@media (prefers-reduced-motion:reduce){.pmw,.bn .on span{animation:none}.pm::before{display:block}}
`;document.head.append(st);

const key=()=>({tab:S.tab,mid:S.mid||null,pd:S.pd||null,tid:S.tid||null,fan:!!S.fan});
let prev=null,busy=null,under=null;
const app=()=>document.getElementById('app');
const parts=a=>[...a.children].filter(e=>!e.classList.contains('bn')&&!e.classList.contains('pmw')&&!e.classList.contains('rv-snap')&&!e.classList.contains('sk-b'));

function snapshot(a){const ps=parts(a);if(!ps.length)return null;let t=1e9,l=1e9,b=-1e9,r=-1e9;
  ps.forEach(e=>{const q=e.getBoundingClientRect();if(!q.width&&!q.height)return;t=Math.min(t,q.top);l=Math.min(l,q.left);b=Math.max(b,q.bottom);r=Math.max(r,q.right)});
  if(b<=t)return null;const v=a.querySelector(':scope>.view'),sc=v?v.scrollTop:0,w=document.createElement('div');w.className='rv-snap';w.setAttribute('aria-hidden','true');
  Object.assign(w.style,{top:t+'px',left:l+'px',width:(r-l)+'px',height:(b-t)+'px'});
  ps.forEach(e=>{const c=e.cloneNode(true);c.style.transform='';c.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));if(c.id)c.removeAttribute('id');w.append(c)});
  return {w,sc}}
function place(s){document.body.append(s.w);const v=s.w.querySelector(':scope>.view');if(v)v.scrollTop=s.sc}
function finish(){document.documentElement.classList.remove('rv-push','rv-anim');document.querySelectorAll('.rv-snap').forEach(e=>e.remove());busy=null}

function slide(kind,s,from){if(busy)busy.forEach(x=>{try{x.cancel()}catch(e){}});finish();
  const a=app(),now=parts(a),H=document.documentElement;H.classList.add('rv-anim');
  if(kind==='push'){H.classList.add('rv-push');under={w:s.w.cloneNode(true),sc:s.sc,mid:S.mid};s.w.style.zIndex=0;place(s);
    busy=[s.w.animate([{transform:'translateX(0)',opacity:1},{transform:'translateX(-28%)',opacity:.55}],{duration:DUR,easing:EASE}),
      ...now.map(e=>e.animate([{transform:'translateX(100%)',boxShadow:'-12px 0 30px rgba(0,0,0,.35)'},{transform:'translateX(0)',boxShadow:'-12px 0 30px rgba(0,0,0,0)'}],{duration:DUR,easing:EASE}))]}
  else{s.w.style.zIndex=3;s.w.classList.add('pop');place(s);const x0=from||0;
    busy=[s.w.animate([{transform:`translateX(${x0}px)`},{transform:'translateX(100%)'}],{duration:DUR*(1-Math.min(.6,x0/innerWidth)),easing:EASE}),
      ...now.map(e=>e.animate([{transform:`translateX(${-28*(1-Math.min(1,x0/innerWidth))}%)`,opacity:.55+.45*Math.min(1,x0/innerWidth)},{transform:'translateX(0)',opacity:1}],{duration:DUR*(1-Math.min(.6,x0/innerWidth)),easing:EASE}))]}
  busy[0].finished.then(finish,()=>{})}

// chiusura animata di una scheda dal basso: si clona e si fa scendere mentre l'originale è già sparito
function sheetOut(pmw){if(!pmw)return;const pm=pmw.querySelector('.pm'),sc=pm?pm.scrollTop:0,c=pmw.cloneNode(true),cur=pm?getComputedStyle(pm).transform:'none';
  c.removeAttribute('id');c.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));c.style.pointerEvents='none';c.style.zIndex=80;c.setAttribute('aria-hidden','true');document.body.append(c);
  const cp=c.querySelector('.pm');if(cp){cp.style.animation='none';cp.scrollTop=sc}c.style.animation='none';
  const a1=cp?cp.animate([{transform:cur==='none'?'translateY(0)':cur},{transform:'translateY(105%)'}],{duration:240,easing:'cubic-bezier(.4,0,.9,.6)'}):null;
  const a2=c.animate([{opacity:1},{opacity:0}],{duration:260,easing:'ease-in'});a2.finished.then(()=>c.remove(),()=>c.remove())}

function wrapRender(name){const o=window[name];if(typeof o!=='function'||o.__rvNav)return;
  const f=function(){if(RM()){const r=o.apply(this,arguments);prev=key();return r}
    const before=prev,cur=key(),a=app();let kind=null,s=null,pm=null;
    if(before&&a&&before.tid===cur.tid&&before.fan===cur.fan){if(cur.mid&&cur.mid!==before.mid)kind='push';else if(!cur.mid&&before.mid)kind='pop'}
    if(kind)s=snapshot(a);
    if(before&&before.pd&&!cur.pd&&a){const p=a.querySelector(':scope>.pmw');if(p)pm=p.cloneNode(true),pm.__src=p}
    const pmLive=pm&&pm.__src;let pmScroll=0,pmTf='none';if(pmLive){const q=pmLive.querySelector('.pm');if(q){pmScroll=q.scrollTop;pmTf=getComputedStyle(q).transform}}
    const r=o.apply(this,arguments);prev=key();
    try{if(kind&&s)slide(kind,s,kind==='pop'?(window.__rvEdge||0):0);window.__rvEdge=0;
      if(pm){const q=pm.querySelector('.pm');if(q){q.scrollTop=pmScroll}document.body.append(pm);if(q&&pmTf!=='none')q.style.transform=pmTf;sheetOut(pm);pm.remove()}}catch(e){finish()}
    return r};
  f.__rvNav=1;window[name]=f}
wrapRender('render');wrapRender('fanRender');

// cambio scheda: resta lo scorrimento leggero; aprire o chiudere una partita lo gestisce lo scorrimento a pagina intera
const fx0=window.fxAfter;if(typeof fx0==='function')window.fxAfter=function(f){if(!f||RM())return;if(f.tab!==S.tab&&!S.mid&&!f.mid)return fx0(f)};

// schede dal basso aperte con sheet(): chiusura animata
const cs0=window.closeSheet;if(typeof cs0==='function')window.closeSheet=function(){const w=document.getElementById('sheet');if(w&&!RM()){w.removeAttribute('id');const c=w;sheetOut(c);c.remove();return}return cs0.apply(this,arguments)};

// ---- trascinare una scheda verso il basso per chiuderla ----
let drag=null;
document.addEventListener('touchstart',e=>{if(e.touches.length!==1)return;const pm=e.target.closest&&e.target.closest('.pm');if(!pm||e.target.closest('input,textarea,select,canvas,.seg,.csl,[data-nodrag]'))return;
  if(pm.scrollTop>0)return;drag={pm,y0:e.touches[0].clientY,x0:e.touches[0].clientX,dy:0,t0:Date.now(),on:false}},{passive:true});
document.addEventListener('touchmove',e=>{if(!drag)return;const t=e.touches[0],dy=t.clientY-drag.y0,dx=t.clientX-drag.x0;
  if(!drag.on){if(Math.abs(dx)>Math.abs(dy)||dy<6){if(dy<0||Math.abs(dx)>10)drag=null;return}if(drag.pm.scrollTop>0){drag=null;return}drag.on=true;drag.pm.style.transition='none'}
  drag.dy=Math.max(0,dy);drag.pm.style.transform=`translateY(${drag.dy}px)`;const w=drag.pm.parentElement;if(w)w.style.background=`rgba(5,8,14,${Math.max(.15,.66-drag.dy/900)})`;e.preventDefault()},{passive:false});
document.addEventListener('touchend',()=>{if(!drag)return;const d=drag;drag=null;if(!d.on)return;const v=d.dy/Math.max(1,Date.now()-d.t0);
  if(d.dy>110||v>.6){const w=d.pm.parentElement;if(w&&w.id==='sheet')closeSheet();else if(S.pd){S.pd=null;render()}else if(w)w.remove()}
  else{d.pm.style.transition='transform .25s cubic-bezier(.2,.8,.2,1)';d.pm.style.transform='';const w=d.pm.parentElement;if(w)w.style.background='';setTimeout(()=>{d.pm.style.transition=''},260)}},{passive:true});

// ---- dalla partita: trascinare dal bordo sinistro per tornare indietro ----
let edge=null;
document.addEventListener('touchstart',e=>{if(e.touches.length!==1||!S.mid||document.querySelector('.pmw')||RM())return;const t=e.touches[0];if(t.clientX>24)return;
  const a=app();if(!a)return;edge={x0:t.clientX,y0:t.clientY,dx:0,on:false,els:parts(a),u:null}},{passive:true});
document.addEventListener('touchmove',e=>{if(!edge)return;const t=e.touches[0],dx=t.clientX-edge.x0,dy=t.clientY-edge.y0;
  if(!edge.on){if(Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>8){edge=null;return}if(dx<8)return;edge.on=true;
    if(under&&under.mid===S.mid){const w=under.w.cloneNode(true);w.style.zIndex=0;document.documentElement.classList.add('rv-anim','rv-push');place({w,sc:under.sc});edge.u=w}}
  if(edge.u){const k=Math.min(1,Math.max(0,dx)/innerWidth);edge.u.style.transform=`translateX(${-28*(1-k)}%)`;edge.u.style.opacity=.55+.45*k}
  edge.dx=Math.max(0,dx);edge.els.forEach(el=>{el.style.transform=`translateX(${edge.dx}px)`;el.style.boxShadow='-12px 0 30px rgba(0,0,0,.35)'});e.preventDefault()},{passive:false});
document.addEventListener('touchend',()=>{if(!edge)return;const d=edge;edge=null;if(!d.on)return;
  const reset=()=>d.els.forEach(el=>{el.style.transform='';el.style.boxShadow=''}),drop=()=>{if(d.u){d.u.remove();document.documentElement.classList.remove('rv-anim','rv-push')}};
  if(d.dx>innerWidth*.28&&typeof matchBack==='function'){window.__rvEdge=d.dx;reset();drop();matchBack()}
  else{if(d.u){const u=d.u;u.animate([{transform:u.style.transform,opacity:u.style.opacity},{transform:'translateX(-28%)',opacity:.55}],{duration:220,easing:EASE}).finished.then(drop,drop)}d.els.forEach(el=>{const a=el.animate([{transform:`translateX(${d.dx}px)`},{transform:'translateX(0)'}],{duration:220,easing:EASE});el.style.transform='';el.style.boxShadow='';a.finished.catch(()=>{})})}},{passive:true});
})();
