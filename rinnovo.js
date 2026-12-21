// ===== Rinnovo (dic 2026) =====
// Funzioni nuove, tutte in questo file e caricate per ultime: avvolgono le funzioni esistenti senza toccarle.
// - Home: giocatore del mese e avviso "mancano giocatori" sotto la prossima partita
// - Classifiche › Squadra: record e curiosità, traguardi in arrivo, avversari (con scheda avversario), riepilogo stagione da condividere
// - Scheda giocatore: confronto testa a testa con un compagno
// - Partita: dal box "precedenti" si apre la scheda completa dell'avversario
// - Schermi grandi (tablet orizzontale e computer): navigazione laterale e contenuto più largo
(function(){
const st=document.createElement('style');st.textContent=`
.rv-h2{display:flex;align-items:center;gap:8px}
.rv-recs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:12px}
.rv-rec{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;background:var(--sf);border:1px solid var(--bd);border-radius:16px;padding:12px 14px;min-height:0;color:var(--tx);font-weight:400}
button.rv-rec{cursor:pointer}
.rv-rec .rv-k{font-size:11px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--mu);display:flex;align-items:center;gap:6px}
.rv-rec .rv-k .ic{width:15px;height:15px;color:var(--ac)}
.rv-rec b{font:700 26px/1.1 var(--num);color:var(--ac)}
.rv-rec span.rv-s{font-size:12.5px;color:var(--mu);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
.rv-ms{display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--bd)}
.rv-ms:last-child{border-bottom:0}
.rv-ms .rv-av{flex:none}
.rv-ms .rv-mt{flex:1;min-width:0}
.rv-ms .rv-mt b{display:block}
.rv-bar{height:6px;border-radius:3px;background:var(--bg);margin-top:6px;overflow:hidden}
.rv-bar i{display:block;height:100%;border-radius:3px;background:var(--acf)}
.rv-gap{flex:none;font:700 20px var(--num);color:var(--ac);text-align:right;line-height:1}
.rv-gap small{display:block;font:600 10px var(--ui);color:var(--mu);letter-spacing:.04em;text-transform:uppercase;margin-top:3px}
.rv-av{width:40px;height:40px;border-radius:50%;object-fit:cover;display:grid;place-items:center;background:var(--ac2);color:var(--ac);font-weight:800;font-size:16px;overflow:hidden}
.rv-av.rv-lg{width:64px;height:64px;font-size:26px}
.rv-av.sq{border-radius:12px;background:#fff;color:#111;font-size:14px}
.rv-opp{display:flex;align-items:center;gap:12px;width:100%;padding:10px 0;border:0;border-bottom:1px solid var(--bd);border-radius:0;background:none;color:var(--tx);text-align:left;min-height:0;font-weight:400}
.rv-opp:last-child{border-bottom:0}
.rv-opp .rv-on{flex:1;min-width:0}
.rv-opp .rv-on b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rv-opp .rv-on span{font-size:12.5px;color:var(--mu)}
.rv-vnp{display:flex;gap:4px;flex:none}
.rv-vnp i{font-style:normal;font:700 13px var(--num);min-width:26px;text-align:center;padding:4px 0;border-radius:8px}
.rv-vnp .v{background:rgba(52,211,153,.16);color:#34d399}.rv-vnp .n{background:rgba(251,191,36,.16);color:#f5b40a}.rv-vnp .p{background:rgba(248,113,113,.16);color:#f87171}
.rv-more{width:100%;margin-top:6px}
.rv-tools{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:4px 0 12px}
.rv-motm{display:flex;align-items:center;gap:14px;width:100%;text-align:left;background:linear-gradient(120deg,var(--ac2),var(--sf));border:1px solid var(--bd);border-radius:18px;padding:14px;margin:0 0 12px;color:var(--tx);font-weight:400;min-height:0;position:relative;overflow:hidden}
.rv-motm .rv-av{border:3px solid #ffd54a;width:58px;height:58px;font-size:24px}
.rv-motm .rv-mt{flex:1;min-width:0}
.rv-motm .rv-mt b{display:block;font:800 19px/1.15 var(--ui);letter-spacing:-.01em;overflow-wrap:anywhere}
.rv-motm .rv-mt span{display:block;overflow-wrap:anywhere}
.rv-motm .rv-mt .eb{white-space:nowrap;letter-spacing:.06em;font-size:10.5px;overflow:hidden;text-overflow:ellipsis}
.rv-motm .rv-mt span{font-size:12.5px;color:var(--mu)}
.rv-star{position:absolute;top:8px;right:8px;z-index:3;background:#ffd54a;color:#111;font:800 10px/1 var(--ui);letter-spacing:.06em;padding:5px 7px;border-radius:999px;box-shadow:0 2px 6px rgba(0,0,0,.3)}
.fut.rv-m{box-shadow:0 0 0 2px #ffd54a,0 0 22px -2px rgba(255,213,74,.55)}
.rv-warn{display:flex;gap:12px;align-items:flex-start;background:var(--sf);border:1px solid var(--bd);border-left:4px solid #f5b40a;border-radius:16px;padding:12px 14px;margin:0 0 12px}
.rv-warn>.ic{flex:none;width:22px;height:22px;color:#f5b40a;margin-top:2px}
.rv-warn .rv-mt{flex:1;min-width:0}
.rv-warn b{display:block}
.rv-warn .mu{white-space:normal}
.rv-warn .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.rv-cmp{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;text-align:center;margin:6px 0 14px}
.rv-cmp .rv-p{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0}
.rv-cmp .rv-p b{font:800 16px/1.15 var(--ui);overflow-wrap:anywhere}
.rv-cmp .rv-p span{font-size:12px;color:var(--mu)}
.rv-cmp .rv-vs{font:700 22px var(--num);color:var(--mu)}
.rv-row{display:grid;grid-template-columns:52px 1fr 52px;align-items:center;gap:8px;padding:7px 0}
.rv-row .rv-l{grid-column:1/-1;text-align:center;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--mu);margin-bottom:-3px}
.rv-row .rv-n{font:700 20px/1 var(--num);text-align:center;color:var(--mu)}
.rv-row .rv-n.w{color:var(--ac)}
.rv-row .rv-b{display:flex;height:10px;gap:3px}
.rv-row .rv-b i{flex:1;display:flex;border-radius:5px;background:var(--bg);overflow:hidden}
.rv-row .rv-b i:first-child{justify-content:flex-end}
.rv-row .rv-b i u{display:block;height:100%;border-radius:5px;background:var(--mu);opacity:.55;text-decoration:none}
.rv-row .rv-b i u.w{background:var(--acf);opacity:1}
.rv-pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;max-height:52vh;overflow:auto}
.rv-pick button{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 4px;min-height:0;font-size:13px;font-weight:700}
.rv-pick button span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rv-ohd{display:flex;align-items:center;gap:14px;margin-bottom:10px}
.rv-ohd .rv-mt{flex:1;min-width:0}
.rv-ohd h2{margin:0;overflow-wrap:anywhere}
.rv-mvp{display:flex;align-items:center;gap:12px}.rv-mvp>.ic{flex:none;width:24px;height:24px;color:#ffd54a}.rv-mvp .rv-mt{flex:1;min-width:0}.rv-mvp .rv-mt b{display:block;font-size:17px}
.rv-tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 0 12px}
.rv-tiles div{background:var(--bg);border-radius:12px;padding:10px 4px;text-align:center;font-size:11px;font-weight:700;color:var(--mu);letter-spacing:.04em}
.rv-tiles b{display:block;font:700 24px/1.1 var(--num);color:var(--tx)}
@media (min-width:560px){.rv-recs{grid-template-columns:repeat(3,minmax(0,1fr))}}

/* --- schermi grandi: barra di navigazione a sinistra, contenuto più largo --- */
@media (min-width:1000px){
 #app:has(>.bn){max-width:1280px;display:grid;grid-template-columns:240px minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;grid-auto-rows:auto}
 #app:has(>.bn)>*{grid-column:2}
 #app:has(>.bn)>.bn{grid-column:1;grid-row:1/-1;flex-direction:column;justify-content:flex-start;gap:4px;border-top:0;border-right:1px solid var(--bd);padding:calc(env(safe-area-inset-top,0px) + 18px) 12px 18px}
 #app:has(>.bn)>.bn::before{content:"Rosa 360";display:block;font:700 22px/1 var(--num);letter-spacing:.04em;text-transform:uppercase;color:var(--ac);padding:4px 14px 18px}
 #app:has(>.bn)>.bn button{flex:none;flex-direction:row;justify-content:flex-start;gap:14px;min-height:50px;padding:0 14px;border-radius:14px;font-size:15px}
 #app:has(>.bn)>.bn button span{font-size:22px}
 #app:has(>.bn)>.bn button:hover{background:var(--bg)}
 #app:has(>.bn)>.bn .on{background:var(--ac2)}
 #app:has(>.bn)>.bn button span,#app:has(>.bn)>.bn .on span{background:none!important;box-shadow:none!important;width:auto;padding:0}
 #app:has(>.bn)>.bn .on::before{left:0;right:auto;top:12px;bottom:12px;width:3px;height:auto;border-radius:0 3px 3px 0}
 #app:has(>.bn)>.bn .dot{left:30px;top:10px}
 #app:has(>.bn) .pg{max-width:1040px;padding:20px 28px 40px}
 #app:has(>.bn) .bar{padding-left:28px;padding-right:28px}
 #app:has(>.bn) .grid{grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:18px}
 .rv-recs{grid-template-columns:repeat(4,minmax(0,1fr))}
 .rv-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 24px;align-items:start}
 #app:has(>.bn) .pmw .pm{max-width:620px}
}
@media (min-width:1000px) and (pointer:coarse){.kb #app:has(>.bn)>.bn{display:flex}}
`;document.head.append(st);

const E=s=>typeof esc==='function'?esc(s):String(s==null?'':s);
const today=()=>{const n=new Date();return n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0')};
const key=s=>String(s||'').trim().toLowerCase();
const MESI=['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
const players=tid=>S.members.filter(m=>m.tid===tid&&m.role==='giocatore');
const playedAll=tid=>S.matches.filter(x=>x.tid===tid&&x.played).sort((a,b)=>a.date<b.date?-1:1);
const playedSeason=tid=>playedAll(tid).filter(inSeason);
const res=x=>{if(isInh(x))return 'n';const a=+x.gf||0,b=+x.ga||0;return a>b?'v':a<b?'p':'n'};
const vote=s=>typeof rate==='function'?rate(s||{}):6;
const av=(m,c)=>m&&m.photo&&safeSrc(m.photo)?`<img loading="lazy" decoding="async" class="rv-av ${c||''}" src="${safeSrc(m.photo)}" alt="">`:`<span class="rv-av ${c||''}">${E(((m&&m.nick)||'?').slice(0,1).toUpperCase())}</span>`;
const ini=s=>E(String(s||'?').replace(/[^A-Za-z0-9À-ÿ ]/g,'').split(/\s+/).filter(Boolean).map(w=>w[0]).join('').slice(0,2).toUpperCase()||'?');
const oppLogoOf=(tid,name)=>{const k=key(name),x=S.matches.filter(m=>m.tid===tid&&m.oppLogo&&key(m.opp)===k).sort((a,b)=>a.date<b.date?1:-1)[0];return x?x.oppLogo:''};
const oppAv=(tid,name,c)=>{const l=oppLogoOf(tid,name),s=l&&safeSrc(l);return s?`<img loading="lazy" decoding="async" class="rv-av sq ${c||''}" src="${s}" alt="">`:`<span class="rv-av sq ${c||''}">${ini(name)}</span>`};
const openM=id=>`rvGo('${id}')`;
// Apre una partita da Classifiche o da una scheda (avversario, giocatore del mese); "indietro" riporta lì, scheda riaperta allo stesso punto.
window.rvGo=function(id){const sh=document.querySelector('#sheet .pm'),v=document.querySelector('.view');
  S.ret={mid:id,rv:1,tab:S.tab,pd:S.pd,sc:v?v.scrollTop:0,re:sh?S.rvRe:null,ssc:sh?sh.scrollTop:0};closeSheet();S.pd=null;
  if(S.tab!=='home'&&S.tab!=='cal')S.tab='home';S.mid=id;S.mt=null;try{LIVE.mid=null}catch(e){}render();setTimeout(()=>{const w=document.querySelector('.view');if(w)w.scrollTop=0},0)};
const dshort=d=>{try{return dt(d).f}catch(e){return d||''}};
const seasonTxt=()=>{try{return activeSeason()==='all'?'tutte le stagioni':seasonLabel().toLowerCase()}catch(e){return 'stagione'}};
const mgrNow=()=>typeof canManage==='function'&&canManage()&&!!S.edit&&!S.fan;

// ---------- Record e curiosità ----------
function records(tid){const l=playedSeason(tid).filter(offMatch);if(l.length<2)return null;
  const streak=ok=>{let best=0,cur=0,end=null,bestEnd=null;l.forEach(x=>{if(ok(x)){cur++;if(cur>best){best=cur;bestEnd=x}}else cur=0});return{n:best,x:bestEnd}};
  const win=streak(x=>res(x)==='v'),unb=streak(x=>res(x)!=='p');
  const last=res(l[l.length-1]);let curN=0;for(let i=l.length-1;i>=0&&res(l[i])===last;i--)curN++;
  const by=(f)=>l.slice().sort((a,b)=>f(b)-f(a)||(a.date<b.date?1:-1))[0];
  const bigW=by(x=>(+x.gf||0)-(+x.ga||0)),bigL=by(x=>(+x.ga||0)-(+x.gf||0)),most=by(x=>(+x.gf||0)+(+x.ga||0));
  let top=null;l.forEach(x=>Object.entries(x.stats||{}).forEach(([id,s])=>{const g=+s.g||0;if(g>0&&(!top||g>top.g)){const m=(typeof mbr==='function'?mbr(x,id):null)||S.members.find(q=>q.id===id);if(m)top={g,m,x}}}));
  // gol in partite consecutive (contano solo le partite in cui il giocatore era presente)
  let run=null;players(tid).forEach(m=>{let c=0;l.forEach(x=>{if(!(x.present||[]).includes(m.id))return;const g=+((x.stats||{})[m.id]||{}).g||0;if(g>0){c++;if(!run||c>run.n)run={n:c,m}}else c=0})});
  const cs=l.filter(x=>(+x.ga||0)===0).length;
  let bad=null,fair=null;players(tid).forEach(m=>{let y=0,rr=0,p=0;l.forEach(x=>{if(!(x.present||[]).includes(m.id))return;p++;const s=(x.stats||{})[m.id]||{};y+=+s.y||0;rr+=+s.r||0});
    const k=y+rr*2;if(k>0&&(!bad||k>bad.k))bad={m,y,r:rr,k};if(k===0&&p>0&&(!fair||p>fair.p))fair={m,p}});
  return {l,win,unb,curN,last,bigW,bigL,most,top,run,cs,bad,fair}}
function recordsHtml(t){const r=records(t.id);if(!r)return '';
  const card=(icon,k,v,s,id)=>`<${id?`button type="button" onclick="${openM(id)}"`:'div'} class="rv-rec"><span class="rv-k">${ic(icon)}${k}</span><b>${v}</b><span class="rv-s">${s}</span></${id?'button':'div'}>`;
  const lastW={v:['vittoria','vittorie'],n:['pareggio','pareggi'],p:['sconfitta','sconfitte']}[r.last];
  const out=[
    r.win.n>1?card('trophy','Vittorie di fila',r.win.n,'la striscia più lunga',r.win.x&&r.win.x.id):'',
    r.unb.n>1?card('shield','Imbattuti per',r.unb.n+' partite','senza sconfitte',r.unb.x&&r.unb.x.id):'',
    card('chart','Momento attuale',r.curN,(r.curN===1?lastW[0]:lastW[1])+(r.curN>1?' di fila':' nell’ultima partita')),
    r.bigW&&(+r.bigW.gf||0)>(+r.bigW.ga||0)?card('ball','Vittoria più larga',E(r.bigW.gf)+'–'+E(r.bigW.ga),'vs '+E(r.bigW.opp)+' · '+E(dshort(r.bigW.date)),r.bigW.id):'',
    r.bigL&&(+r.bigL.ga||0)>(+r.bigL.gf||0)?card('og','Sconfitta più pesante',E(r.bigL.gf)+'–'+E(r.bigL.ga),'vs '+E(r.bigL.opp)+' · '+E(dshort(r.bigL.date)),r.bigL.id):'',
    r.most&&(+r.most.gf||0)+(+r.most.ga||0)>0?card('grid','Partita con più gol',(+r.most.gf||0)+(+r.most.ga||0)+' gol',E(r.most.gf)+'–'+E(r.most.ga)+' vs '+E(r.most.opp),r.most.id):'',
    r.top?card('star','Più gol in una partita',r.top.g,E(r.top.m.nick)+' vs '+E(r.top.x.opp),r.top.x.id):'',
    r.run&&r.run.n>1?card('ball','In gol di fila',r.run.n+' partite',E(r.run.m.nick)):'',
    r.bad?card('card',SPORT==='pallanuoto'?'Più espulsioni':'Più cartellini',r.bad.y+r.bad.r,E(r.bad.m.nick)+' · '+r.bad.y+' '+spw('ys')+(r.bad.r?', '+r.bad.r+' '+(r.bad.r>1?spw('rs'):SPORT==='pallanuoto'?'esp. definitiva':'rosso'):'')):'',
    r.fair&&r.fair.p>=5?card('rvthumb',SPORT==='pallanuoto'?'Mai espulso':'Mai un cartellino',r.fair.p+' presenze',E(r.fair.m.nick)):'',
    r.cs?card('glove','Porta inviolata',r.cs,r.cs===1?'partita senza gol subiti':'partite senza gol subiti'):''
  ].filter(Boolean).join('');
  return `<h2>Record e curiosità · ${E(seasonTxt())}</h2><div class="rv-recs">${out}</div>`}

// ---------- Traguardi in arrivo (in carriera, tutte le stagioni) ----------
const STEPS={g:[10,25,50,75,100,150,200,250,300,400,500],a:[10,25,50,75,100,150,200,300],p:[10,25,50,75,100,150,200,250,300,400,500]};
const STEP_LBL={g:['gol','gol'],a:['assist','assist'],p:['presenza','presenze']};
function career(m){const c={g:0,a:0,p:0};S.matches.forEach(x=>{if(x.tid!==m.tid||!x.played||!offMatch(x))return;const s=(x.stats||{})[m.id];if((x.present||[]).includes(m.id))c.p++;if(s){c.g+=+s.g||0;c.a+=+s.a||0}});return c}
function milestones(tid,only){const out=[];(only?[only]:players(tid)).forEach(m=>{const c=career(m);['g','a','p'].forEach(k=>{const nx=STEPS[k].find(v=>v>c[k]);if(!nx)return;const gap=nx-c[k],prev=[0,...STEPS[k]].filter(v=>v<=c[k]).pop();
    if(only||gap<=(k==='p'?3:2))out.push({m,k,nx,gap,have:c[k],pct:Math.round((c[k]-prev)/(nx-prev)*100)})})});
  return out.sort((a,b)=>a.gap-b.gap||b.nx-a.nx)}
function msRow(e,self){return `<div class="rv-ms">${self?'':av(e.m,'rv-av')}<div class="rv-mt"><b>${self?(e.nx+' '+STEP_LBL[e.k][1]):E(e.m.nick)+' · '+e.nx+' '+STEP_LBL[e.k][1]}</b><span class="mu">${e.have} finora</span><div class="rv-bar"><i style="width:${Math.max(4,e.pct)}%"></i></div></div><div class="rv-gap">${e.gap}<small>${e.gap===1?'manca':'mancano'}</small></div></div>`}
function milestonesHtml(t){const l=milestones(t.id).slice(0,6);if(!l.length)return '';
  return `<h2>Traguardi in arrivo</h2><div class="card">${l.map(e=>msRow(e)).join('')}</div>`}
function myMilestonesHtml(m){if(!m||m.role!=='giocatore')return '';const l=milestones(m.tid,m);if(!l.length)return '';
  return `<h2>I tuoi prossimi traguardi</h2><div class="card">${l.map(e=>msRow(e,true)).join('')}</div>`}

// ---------- Avversari ----------
function oppList(tid){const g={};playedAll(tid).forEach(x=>{const k=key(x.opp);if(!k||isInh(x))return;(g[k]=g[k]||{name:x.opp,l:[]}).l.push(x);g[k].name=x.opp});
  return Object.values(g).map(o=>({...o,r:teamRec(o.l),last:o.l[o.l.length-1]})).sort((a,b)=>b.r.g-a.r.g||(a.last.date<b.last.date?1:-1))}
function oppRow(tid,o){return `<button type="button" class="rv-opp" data-opp="${E(o.name)}" onclick="rvOpp(this.dataset.opp)">${oppAv(tid,o.name)}<span class="rv-on"><b>${E(o.name)}</b><span>${o.r.g} ${o.r.g===1?'partita':'partite'} · gol ${o.r.gf}–${o.r.ga}</span></span><span class="rv-vnp"><i class="v">${o.r.v}</i><i class="n">${o.r.n}</i><i class="p">${o.r.p}</i></span>${ic('chev')}</button>`}
function oppsHtml(t){const l=oppList(t.id);if(!l.length)return '';const N=6,more=l.length>N&&!S.rvAllOpp;
  return `<h2>Avversari · tutti i precedenti</h2><div class="card">${(more?l.slice(0,N):l).map(o=>oppRow(t.id,o)).join('')}${more?`<button class="s rv-more" onclick="S.rvAllOpp=1;render()">Mostra tutte (${l.length})</button>`:''}</div>`}
window.rvOpp=function(name){S.rvRe=['rvOpp',name];const tid=S.tid,k=key(name),l=playedAll(tid).filter(x=>key(x.opp)===k);if(!l.length)return;
  const r=teamRec(l),sc={};l.forEach(x=>Object.entries(x.stats||{}).forEach(([id,s])=>{if(+s.g>0){const m=(typeof mbr==='function'?mbr(x,id):null);if(m)(sc[m.id]=sc[m.id]||{m,g:0}).g+=+s.g}}));
  const top=Object.values(sc).sort((a,b)=>b.g-a.g).slice(0,5),best=l.slice().sort((a,b)=>((+b.gf||0)-(+b.ga||0))-((+a.gf||0)-(+a.ga||0)))[0];
  const nx=S.matches.filter(x=>x.tid===tid&&!x.played&&x.date>=today()&&key(x.opp)===k).sort((a,b)=>a.date<b.date?-1:1)[0];
  sheet(`<div class="rv-ohd">${oppAv(tid,name,'rv-lg')}<div class="rv-mt"><span class="eb">Scheda avversario</span><h2>${E(name)}</h2>${nx?`<span class="mu">Prossima sfida: ${E(dshort(nx.date))}</span>`:''}</div><button onclick="closeSheet()" aria-label="Chiudi">✕</button></div>
  <div class="rv-tiles"><div><b>${r.g}</b>GIOCATE</div><div><b style="color:#34d399">${r.v}</b>VINTE</div><div><b style="color:#f5b40a">${r.n}</b>PARI</div><div><b style="color:#f87171">${r.p}</b>PERSE</div><div><b>${r.gf}</b>GOL FATTI</div><div><b>${r.ga}</b>GOL SUBITI</div></div>
  ${best&&(+best.gf||0)>(+best.ga||0)?`<p class="mu" style="white-space:normal;margin:0 0 12px">Vittoria più larga: <b style="color:var(--tx)">${E(best.gf)}–${E(best.ga)}</b> il ${E(dshort(best.date))}</p>`:''}
  ${top.length?`<h2 style="margin-top:4px">I nostri marcatori contro di loro</h2><div class="card">${top.map((e,i)=>`<div class="lr"><span class="rk">${i+1}</span>${av(e.m)}<b style="flex:1">${E(e.m.nick)}</b><b class="gold hd">${e.g}</b></div>`).join('')}</div>`:''}
  ${h2hCard(tid,name,null,true).replace(/openMatchFromMatch\('([^']+)'\)/g,"rvGo('$1')")}`)};
window.rvOppBtn=function(name){return `<button class="s" style="width:100%;margin:-4px 0 12px" data-opp="${E(name)}" onclick="rvOpp(this.dataset.opp)">${ic('shield')} Scheda completa dell’avversario</button>`};

// ---------- Giocatore del mese ----------
let motmMemo={k:'',v:null};
const motmYm=(y,m)=>y+'-'+String(m+1).padStart(2,'0');
// vincitore di un mese (ym = 'AAAA-MM'): servono almeno 2 partite ufficiali giocate nel mese e metà delle presenze
function motmFor(tid,ym,all){all=all||playedAll(tid).filter(offMatch);const l=all.filter(x=>String(x.date||'').slice(0,7)===ym);
  let v=null;if(l.length>=2){const need=Math.max(2,Math.ceil(l.length/2)),mo=+ym.slice(5,7)-1;
    players(tid).forEach(m=>{const g=l.filter(x=>(x.present||[]).includes(m.id));if(g.length<need)return;let sv=0,gl=0,as=0;g.forEach(x=>{const s=(x.stats||{})[m.id]||{};sv+=vote(s);gl+=+s.g||0;as+=+s.a||0});
      const r={m,avg:sv/g.length,g:gl,a:as,p:g.length,mon:MESI[mo],y:+ym.slice(0,4),ym,ids:g.map(x=>x.id)};if(!v||r.avg>v.avg+1e-9||(Math.abs(r.avg-v.avg)<1e-9&&r.g>v.g))v=r})}
  return v}
function motm(tid){const all=playedAll(tid).filter(offMatch),mk=all.length+'|'+tid+'|'+S.matches.length+'|'+(all.length?all[all.length-1].id+(all[all.length-1].gf||0)+(all[all.length-1].ga||0):'');if(motmMemo.k===mk)return motmMemo.v;
  const n=new Date();let y=n.getFullYear(),mo=n.getMonth();
  let v=motmFor(tid,motmYm(y,mo),all);
  if(!v&&all.filter(x=>String(x.date||'').slice(0,7)===motmYm(y,mo)).length<2){mo--;if(mo<0){mo=11;y--}v=motmFor(tid,motmYm(y,mo),all)}
  motmMemo={k:mk,v};return v}
// tutti i giocatori del mese, dal più recente (fino al mese corrente)
function motmHistory(tid){const all=playedAll(tid).filter(offMatch),now=motmYm(new Date().getFullYear(),new Date().getMonth());
  return [...new Set(all.map(x=>String(x.date||'').slice(0,7)).filter(k=>/^\d{4}-\d{2}$/.test(k)&&k<=now))].sort().reverse().map(k=>motmFor(tid,k,all)).filter(Boolean)}
function motmHtml(tid){const r=motm(tid);if(!r)return '';
  return `<button type="button" class="rv-motm" onclick="rvMotm()">${av(r.m)}<span class="rv-mt"><span class="eb">Giocatore del mese</span><b style="font-size:${typeof nameFs==='function'?nameFs(r.m.nick,19,11):19}px">${E(r.m.nick)}</b><span>${[E(r.mon[0].toUpperCase()+r.mon.slice(1)),r.p+' partite',r.g+' gol',r.a+' assist'].map(x=>'<i style="font-style:normal;white-space:nowrap">'+x+'</i>').join(' · ')}</span></span>${ic('chev')}</button>`}
// tocco sulla card: le partite di quel mese con i numeri del giocatore, e sotto i giocatori dei mesi passati (si aprono allo stesso modo)
window.rvMotm=function(ym){const r=ym?motmFor(S.tid,ym):motm(S.tid);if(!r)return;S.rvRe=['rvMotm',ym||''];const m=r.m,l=playedAll(S.tid).filter(offMatch).filter(x=>String(x.date||'').slice(0,7)===r.ym).sort((a,b)=>a.date<b.date?1:-1);
  const row=x=>{const s=(x.stats||{})[m.id]||{},inn=(x.present||[]).includes(m.id),k=res(x),bits=inn?[s.g?ic('ball')+s.g:'',s.a?ic('assist')+s.a:'',s.y?ic('card','y')+s.y:'',s.r?ic('card','r')+s.r:''].filter(Boolean).map(b=>`<span>${b}</span>`).join('')||'<span class="mu">in campo</span>':'<span class="mu">non presente</span>';
    return `<button class="hm-row" onclick="${openM(x.id)}"><span class="hm-d"><b>${E(dt(x.date).d)}</b>${E(dt(x.date).m)}</span>${oppAv(S.tid,x.opp)}<span class="hm-t"><b>${E(x.opp||'')}</b><span class="lrb">${bits}</span></span><span class="hm-s ${k}">${E(x.gf)}–${E(x.ga)}</span></button>`};
  const cap=s=>s[0].toUpperCase()+s.slice(1),hist=motmHistory(S.tid).filter(h=>h.ym!==r.ym),
    hrow=h=>`<button class="hm-row" onclick="rvMotm('${h.ym}')"><span class="hm-d"><b>${E(cap(h.mon).slice(0,3))}</b>${E(String(h.y))}</span>${av(h.m)}<span class="hm-t"><b>${E(h.m.nick)}</b><span class="mu">${h.p} partite · ${h.g} gol · ${h.a} assist</span></span>${ic('chev')}</button>`;
  sheet(`<div class="rv-ohd">${av(m,'rv-lg')}<div class="rv-mt"><span class="eb">Giocatore di ${E(r.mon)} ${E(String(r.y))}</span><h2>${E(m.nick)}</h2><span class="mu">${r.p} partite · ${r.g} gol · ${r.a} assist</span></div><button onclick="closeSheet()" aria-label="Chiudi">✕</button></div>
  <h2 style="margin-top:6px">Le partite di ${E(r.mon)}</h2><div class="card" style="padding:0 4px">${l.map(row).join('')}</div>
  <button class="p" style="width:100%" onclick="closeSheet();S.pd='${m.id}';render()">${ic('user')} Apri la scheda di ${E(m.nick)}</button>
  ${hist.length?`<h2 style="margin-top:18px">Giocatori del mese</h2><div class="card" style="padding:0 4px">${hist.map(hrow).join('')}</div>`:''}`)};

// ---------- Avviso "mancano giocatori" ----------
function warnHtml(tid){const x=S.matches.filter(m=>m.tid===tid&&!m.played&&m.date>=today()).sort((a,b)=>a.date<b.date?-1:1)[0];if(!x)return '';
  const days=Math.round((new Date(x.date+'T12:00')-new Date(today()+'T12:00'))/864e5);if(days>3)return '';
  const T=S.teams.find(t=>t.id===tid)||{},min=minFor(T,x),pl=players(tid),pr=x.present||[],ok=pl.filter(m=>pr.includes(m.id)).length,miss=min-ok;if(miss<=0)return '';
  const when=days===0?'oggi':days===1?'domani':'tra '+days+' giorni',forW=days>1?'la partita '+when:'la partita di '+when;
  if(!mgrNow())return `<div class="rv-warn">${ic('users')}<div class="rv-mt"><b>${miss===1?'Serve':'Servono'} ancora ${miss} giocator${miss===1?'e':'i'}</b><span class="mu">Per ${forW} ci sono ${ok} conferme su ${min}.</span></div></div>`;
  const wait=pl.filter(m=>!pr.includes(m.id)).length;
  return `<div class="rv-warn">${ic('users')}<div class="rv-mt"><b>${miss===1?'Manca':'Mancano'} ${miss} giocator${miss===1?'e':'i'} per ${forW}</b><span class="mu">${ok} conferme su ${min} minime${wait?' · '+wait+' non hanno ancora confermato':''}.</span><div class="row"><button class="s" onclick="rvMin('${x.id}')">Minimo: ${min}</button></div></div></div>`}
window.rvNudge=function(id){const x=S.matches.find(m=>m.id===id);if(!x)return;const pl=players(x.tid),pr=x.present||[],T=S.teams.find(t=>t.id===x.tid)||{},min=minFor(T,x);
  const d=typeof matchDetail==='function'?matchDetail(x):{},wait=pl.filter(m=>!pr.includes(m.id)).map(m=>m.nick).filter(Boolean),ok=pl.filter(m=>pr.includes(m.id)).length;
  const txt=`⚽ ${T.name||'Squadra'} vs ${x.opp} · ${dshort(x.date)}${d.time?' ore '+d.time:''}\nSiamo in ${ok}, ne servono almeno ${min}: mancano ${min-ok}!${wait.length?'\nNon hanno ancora risposto: '+wait.join(', '):''}\nConfermate su Rosa 360 👉 ${location.origin}`;
  window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank','noopener')};
window.rvMin=function(id){const T=S.teams.find(t=>t.id===S.tid);if(!T)return;const x=S.matches.find(m=>m.id===id)||{tid:T.id},n=matchSize(x),cur=minFor(T,x);S.rvMinN=n;
  sheet(`<h2 style="margin-top:0">Giocatori minimi</h2><p class="mu" style="white-space:normal">Per le partite ${SPORT==='pallanuoto'?'di pallanuoto':'di calcio a '+n}: sotto questo numero di conferme, nei 3 giorni prima della partita compare l’avviso in Home.</p><div class="stp" style="justify-content:center;margin:14px 0"><div><button type="button" onclick="stp('rv-min',-1)">−</button><input type="number" inputmode="numeric" min="1" max="30" id="rv-min" value="${cur}"><button type="button" onclick="stp('rv-min',1)">+</button></div></div><div class="row"><button class="p" onclick="rvMinSave()">Salva</button><button onclick="closeSheet()">Annulla</button></div>`)};
window.rvMinSave=async function(){const n=Math.max(1,Math.min(30,parseInt(document.getElementById('rv-min').value,10)||7)),T=S.teams.find(t=>t.id===S.tid);if(!T)return;
  const k=S.rvMinN||teamSize(T),ms={...(T.minPs||{}),[k]:n};try{await S.db.doc('teams/'+T.id).update({minPs:ms});T.minPs=ms;closeSheet();toast('Minimo aggiornato',true);render()}catch(e){toast('Salvataggio non riuscito: riprova.')}};

// ---------- Cambio MVP dopo la fine partita ----------
window.rvMvp=function(id){const x=S.matches.find(m=>m.id===id);if(!x)return;const cur=(typeof mvp==='function'&&mvp(x)||{}).m;
  const l=(x.present||[]).map(pid=>{const m=typeof mbr==='function'?mbr(x,pid):null,s=(x.stats||{})[pid]||{};return m&&m.role!=='dirigente'?{m,s,v:vote(s)}:null}).filter(Boolean).sort((a,b)=>b.v-a.v);
  const line=s=>[s.g?s.g+' gol':'',s.a?s.a+' assist':''].filter(Boolean).join(' · ')||'&nbsp;';
  sheet(`<h2 style="margin-top:0">Migliore in campo</h2><p class="mu" style="white-space:normal">vs ${E(x.opp)} · ${E(dshort(x.date))}</p><div class="rv-pick">${l.map(e=>`<button class="${cur&&cur.id===e.m.id?'p':''}" onclick="rvMvpSave('${x.id}','${e.m.id}')">${av(e.m)}<span>${E(e.m.nick)}</span><small class="mu" style="font-weight:600">${line(e.s)}</small></button>`).join('')}</div><div class="row" style="margin-top:12px"><button onclick="closeSheet()">Annulla</button></div>`)};
window.rvMvpSave=async function(id,pid){const x=S.matches.find(m=>m.id===id);if(!x)return;
  try{await S.db.doc('matches/'+id).update({mvp:pid});x.mvp=pid;closeSheet();toast('MVP aggiornato',true);render()}catch(e){toast('MVP non salvato: riprova.')}};

// ---------- Testa a testa tra giocatori ----------
window.rvCmp=function(id){const m=S.members.find(x=>x.id===id);if(!m)return;const l=players(m.tid).filter(x=>x.id!==id).sort((a,b)=>ovr(b)-ovr(a));
  sheet(`<h2 style="margin-top:0">Confronta ${E(m.nick)} con…</h2><div class="rv-pick">${l.map(x=>`<button onclick="rvCmpShow('${id}','${x.id}')">${av(x)}<span>${E(x.nick)}</span></button>`).join('')}</div><div class="row" style="margin-top:12px"><button onclick="closeSheet()">Chiudi</button></div>`)};
window.rvCmpShow=function(ia,ib){const A=S.members.find(x=>x.id===ia),B=S.members.find(x=>x.id===ib);if(!A||!B)return;
  const sA=stats(A),sB=stats(B),ms=playedSeason(A.tid).filter(offMatch),avg=m=>{const g=ms.filter(x=>(x.present||[]).includes(m.id));return g.length?g.reduce((t,x)=>t+vote((x.stats||{})[m.id]),0)/g.length:0},
    mv=m=>ms.filter(x=>{const b=typeof mvp==='function'?mvp(x):null;return b&&b.m&&b.m.id===m.id}).length,both=ms.filter(x=>(x.present||[]).includes(A.id)&&(x.present||[]).includes(B.id)),br=teamRec(both);
  const rows=[['Overall',ovr(A),ovr(B)],['Presenze',sA.p,sB.p],['Gol',sA.g,sB.g],['Assist',sA.a,sB.a],['Gol a partita',sA.p?sA.g/sA.p:0,sB.p?sB.g/sB.p:0,2],['Media voto',avg(A),avg(B),1],['Migliore in campo',mv(A),mv(B)],[SPORT==='pallanuoto'?'Espulsioni':'Cartellini',(sA.y||0)+(sA.r||0),(sB.y||0)+(sB.r||0),0,true]];
  const f=(v,d)=>d?v.toFixed(d).replace('.',','):v;
  const row=([l,a,b,d,low])=>{const mx=Math.max(a,b)||1,wa=low?a<b:a>b,wb=low?b<a:b>a;return `<div class="rv-row"><span class="rv-l">${l}</span><span class="rv-n${wa?' w':''}">${f(a,d)}</span><span class="rv-b"><i><u class="${wa?'w':''}" style="width:${a/mx*100}%"></u></i><i><u class="${wb?'w':''}" style="width:${b/mx*100}%"></u></i></span><span class="rv-n${wb?' w':''}">${f(b,d)}</span></div>`};
  const P=m=>`<div class="rv-p">${av(m,'rv-lg')}<b>${E(m.nick)}</b><span>${E(m.pos||'')}${m.num?' · #'+E(m.num):''}</span></div>`;
  sheet(`<div class="row" style="align-items:center"><h2 style="margin:0;flex:1">Testa a testa</h2><button onclick="closeSheet()">Chiudi</button></div><p class="mu" style="margin:4px 0 0">${E(seasonTxt())}</p>
  <div class="rv-cmp">${P(A)}<span class="rv-vs">VS</span>${P(B)}</div><div class="card">${rows.map(row).join('')}</div>
  ${both.length?`<div class="card"><b>Insieme in campo: ${both.length} ${both.length===1?'partita':'partite'}</b><div class="mu" style="white-space:normal">${br.v} vittorie, ${br.n} pareggi, ${br.p} sconfitte · gol ${br.gf}–${br.ga}</div></div>`:''}
  <div class="row"><button class="s" onclick="rvCmp('${A.id}')">Cambia avversario</button></div>`)};

// ---------- Riepilogo della stagione (storie da condividere) ----------
window.rvRecap=function(){const t=S.teams.find(x=>x.id===S.tid);if(!t)return;
  shareImage('Riepilogo della stagione','riepilogo-'+String(seasonTxt()).replace(/[^a-z0-9]+/gi,'-'),async(ctx,P,team,logo,lay)=>{
    const W=1080,l=playedSeason(t.id),r=teamRec(l),pl=players(t.id).map(m=>({m,s:stats(m),o:ovr(m)}));
    statHead(ctx,P,team,logo,'LA NOSTRA STAGIONE · '+seasonLabel().toUpperCase());
    const big=(txt,y,sz,col)=>{ctx.textAlign='center';ctx.fillStyle=col||P.text;ctx.font=`700 ${sz}px Oswald, sans-serif`;ctx.fillText(txt,W/2,y)};
    if(lay==='num'){big(String(r.g),720,220,P.accent);big(r.g===1?'PARTITA GIOCATA':'PARTITE GIOCATE',800,44);
      [[r.v,'VITTORIE'],[r.n,'PAREGGI'],[r.p,'SCONFITTE']].forEach((e,i)=>statTile(ctx,P,90+i*310,890,280,210,e[0],e[1]));
      [[r.gf,'GOL FATTI'],[r.ga,'GOL SUBITI']].forEach((e,i)=>statTile(ctx,P,90+i*460,1130,440,210,e[0],e[1]));
      const pc=r.g?Math.round(r.v/r.g*100):0;big(pc+'%',1540,130,P.accent);big('DELLE PARTITE VINTE',1605,38)}
    else if(lay==='top'){const best=(f,lab,unit)=>{const a=pl.filter(x=>f(x)>0).sort((p,q)=>f(q)-f(p))[0];return a?{a,v:f(a),lab,unit}:null};
      const L=[best(x=>x.s.g,'CAPOCANNONIERE','GOL'),best(x=>x.s.a,'ASSISTMAN','ASSIST'),best(x=>x.s.p,'SEMPRE PRESENTE','PRESENZE'),best(x=>x.o,'OVERALL PIÙ ALTO','OVR')].filter(Boolean);
      for(let i=0;i<L.length;i++){const e=L[i],y=560+i*290;ctx.fillStyle='rgba(255,255,255,.07)';reportRoundRect(ctx,90,y,900,250,32);ctx.fill();
        await drawAv(ctx,e.a.m,230,y+125,82,P);ctx.textAlign='left';ctx.fillStyle=P.accent;if('letterSpacing' in ctx)ctx.letterSpacing='5px';ctx.font='700 30px Oswald, sans-serif';ctx.fillText(e.lab,350,y+88);if('letterSpacing' in ctx)ctx.letterSpacing='0px';
        ctx.fillStyle=P.text;let fs=64;const nm=String(e.a.m.nick||'').toUpperCase();do{ctx.font=`700 ${fs}px Oswald, sans-serif`;fs-=2}while(ctx.measureText(nm).width>400&&fs>30);ctx.fillText(nm,350,y+165);
        ctx.textAlign='right';ctx.fillStyle=P.accent;ctx.font='700 96px Oswald, sans-serif';ctx.fillText(String(e.v),950,y+150);ctx.fillStyle=P.text;ctx.globalAlpha=.7;ctx.font='500 26px Oswald, sans-serif';ctx.fillText(e.unit,950,y+190);ctx.globalAlpha=1}}
    else{const R=records(t.id);const L=R?[R.win.n>1&&[R.win.n,'VITTORIE DI FILA'],R.bigW&&(+R.bigW.gf||0)>(+R.bigW.ga||0)&&[R.bigW.gf+'-'+R.bigW.ga,'VITTORIA PIÙ LARGA · '+String(R.bigW.opp||'').toUpperCase()],R.top&&[R.top.g,'GOL IN UNA PARTITA · '+String(R.top.m.nick||'').toUpperCase()],R.unb.n>1&&[R.unb.n,'PARTITE SENZA PERDERE'],R.cs&&[R.cs,'PARTITE A PORTA INVIOLATA']].filter(Boolean).slice(0,4):[];
      if(!L.length)big('Ancora pochi dati',900,48);
      L.forEach((e,i)=>{const y=560+i*290;ctx.fillStyle='rgba(255,255,255,.07)';reportRoundRect(ctx,90,y,900,250,32);ctx.fill();big(String(e[0]),y+150,120,P.accent);ctx.fillStyle=P.text;ctx.font='600 30px Oswald, sans-serif';ctx.fillText(reportFit(ctx,e[1],840),W/2,y+210)})}
    formationFooter(ctx,P.accent,1838,'Forza ragazzi')},[['num','In numeri'],['top','I migliori'],['rec','Record']],'rvRecapLay')};


// ---------- Nuovi badge dei giocatori: compaiono solo quando sono stati ottenuti ----------
try{Object.assign(IC,{rvflame:'<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4.1 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',rveye:'<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',rvzap:'<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',rvthumb:'<path d="M7 10v12M15 5.9 14 10h5.8a2 2 0 0 1 2 2.3l-1.4 8A2 2 0 0 1 18.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.8a2 2 0 0 0 1.8-1.1L12 2a3.1 3.1 0 0 1 3 3.9z"/>',rvlock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',rvflag:'<path d="M4 22V3"/><path d="M4 4h14l-3 4.5L18 13H4"/>',rvcrown:'<path d="m2 7 5 5 5-8 5 8 5-5-2 12H4z"/><path d="M4 22h16"/>',rvtherm:'<path d="M14 14.8V4a2 2 0 0 0-4 0v10.8a4 4 0 1 0 4 0z"/>'})}catch(e){}
try{Object.assign(BADGES,{rvsr:['Bomber di serie','rvflame','BOMBER DI SERIE'],rvrg:['Regista','rveye','REGISTA'],rvga:['Doppia firma','rvzap','DOPPIA FIRMA'],rvsp:['Sempre presente','cal','SEMPRE PRESENTE'],rvfp:['Fair play','rvthumb','FAIR PLAY'],rvsa:['Saracinesca','rvlock','SARACINESCA'],rvb50:['Bandiera','rvflag','50 PRES.'],rvb100:['Bandiera','rvflag','100 PRES.'],rvl25:['Leggenda','rvcrown','25 GOL'],rvl50:['Leggenda','rvcrown','50 GOL'],rvy5:['Cartellino facile','card','5 GIALLI'],rvy10:['Collezionista di gialli','card','10 GIALLI'],rvred:['Testa calda','rvtherm','TESTA CALDA']})}catch(e){}
function rvBadgeCalc(m,over){const all=S.matches.filter(x=>x.tid===m.tid).map(x=>over&&x.id===over.id?over:x).filter(x=>x.played&&offMatch(x)).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
  const mine=all.filter(x=>(x.present||[]).includes(m.id)),st=x=>(x.stats||{})[m.id]||{};
  let run=0,sr=0,clean=0,fp=0,rg=0,ga=0,sa=0,g=0,y=0,r=0;
  mine.forEach(x=>{const s=st(x),n=+s.g||0,a=+s.a||0;g+=n;run=n>0?run+1:0;sr=Math.max(sr,run);if(a>=3)rg++;if(n>0&&a>0)ga++;
    y+=+s.y||0;r+=+s.r||0;clean=(+s.y||0)+(+s.r||0)>0?0:clean+1;fp=Math.max(fp,clean);if(m.pos==='P'&&(+x.ga||0)===0)sa++});
  let se;try{se=activeSeason()==='all'?curSeason():activeSeason()}catch(e){se=null}
  const sl=se?all.filter(x=>seasonOf(x.date||'2000-01-01')===se):[],sp=sl.length>=5&&sl.every(x=>(x.present||[]).includes(m.id));
  return {sr,rg,ga,sp,se,spn:sl.length,fp,sa,p:mine.length,g,y,r}}
function rvBadgeKeys(c){return [c.sr>=3&&'rvsr',c.rg>0&&'rvrg',c.ga>0&&'rvga',c.sp&&'rvsp',c.fp>=10&&'rvfp',c.sa>=3&&'rvsa',c.p>=100?'rvb100':c.p>=50&&'rvb50',c.g>=50?'rvl50':c.g>=25&&'rvl25',c.y>=10?'rvy10':c.y>=5&&'rvy5',c.r>0&&'rvred'].filter(Boolean)}
function rvBadgeNote(k,c){return {rvsr:c.sr>3?'Record: '+c.sr+' partite di fila in gol':'In gol 3 partite di fila',rvrg:'3 assist in una partita'+(c.rg>1?' · ×'+c.rg:''),rvga:'Gol + assist in una partita'+(c.ga>1?' · ×'+c.ga:''),
  rvsp:'Tutte le partite '+c.se,rvfp:c.fp+' partite di fila senza '+spw('cards'),rvsa:c.sa+' porte inviolate',rvb50:c.p+' presenze',rvb100:c.p+' presenze',rvl25:c.g+' gol',rvl50:c.g+' gol',rvy5:c.y+' '+spw('ys'),rvy10:c.y+' '+spw('ys'),rvred:c.r>1?c.r+' '+spw('rs'):SPORT==='pallanuoto'?'Una esp. definitiva':'Un rosso'}[k]}

// Capocannoniere e Assistman sono titoli di stagione: nella stagione scelta vale chi è in testa,
// e chi li ha vinti in stagioni passate li tiene, con l'elenco delle stagioni (in "tutte le stagioni" si vedono tutti i titoli).
function rvTitles(tid){const by={};S.matches.forEach(x=>{if(x.tid!==tid||!x.played||!x.date||!offMatch(x))return;const se=seasonOf(x.date);const b=by[se]=by[se]||{g:{},a:{}};
  Object.entries(x.stats||{}).forEach(([id,s])=>{b.g[id]=(b.g[id]||0)+(+s.g||0);b.a[id]=(b.a[id]||0)+(+s.a||0)})});
  const ids=new Set(players(tid).map(m=>m.id)),out={};
  Object.entries(by).forEach(([se,b])=>['g','a'].forEach(k=>{const l=Object.entries(b[k]).filter(([id,v])=>ids.has(id)&&v>0),top=Math.max(0,...l.map(e=>e[1]));
    l.filter(e=>e[1]===top).forEach(([id,v])=>{((out[id]=out[id]||{g:[],a:[]})[k]).push({se,v})})}));
  for(const id in out)['g','a'].forEach(k=>out[id][k].sort((p,q)=>p.se<q.se?-1:1));return out}
// ---------- aggancio alle funzioni esistenti ----------
const wrap=(n,f)=>{const o=window[n];if(typeof o!=='function')return;window[n]=function(){return f(o,arguments)}};
// Home: sotto la prossima partita, avviso conferme e giocatore del mese
wrap('nextMatch',(o,a)=>{const h=o.apply(this,a);let extra='';try{const tid=S.tid;if(tid&&S.tab==='home'&&!S.mid)extra=(S.fan?'':warnHtml(tid))+motmHtml(tid)+'<!--rvnx-->'}catch(e){}return h+extra});
// Home a matita spenta: "Nuova partita" per chi ha i poteri, nello stesso punto di quando la matita è accesa (dopo il riquadro del torneo)
wrap('homeTab',(o,a)=>{let h=o.apply(this,a);try{if(!S.fan&&!a[1]&&!S.nm&&typeof canManage==='function'&&canManage()){const btn=`<button class="hm-new" onclick="setEdit(true);openNm()">${ic('plus')} Nuova partita</button>`,
  tH=typeof torneoHome==='function'?torneoHome():'',i=tH?h.indexOf(tH):-1;h=i>=0?h.slice(0,i+tH.length)+btn+h.slice(i+tH.length):h.replace('<!--rvnx-->','<!--rvnx-->'+btn)}}catch(e){}return h});
// Classifiche › Squadra: record, traguardi, avversari e riepilogo
wrap('squadBlock',(o,a)=>{const t=a[0],h=o.apply(this,a);if(S.tab!=='cls')return h;let x='';try{x=`<button class="p" style="width:100%;margin:4px 0 12px" onclick="rvRecap()">${ic('share')} Riepilogo stagione da condividere</button>`+recordsHtml(t)+oppsHtml(t)}catch(e){console.error(e)}return h+x});
// Partita: dai precedenti alla scheda completa dell'avversario
wrap('h2hCard',(o,a)=>{const h=o.apply(this,a);if(!h||a[3])return h;try{const tid=a[0],k=key(a[1]);if(playedAll(tid).some(x=>key(x.opp)===k&&x.id!==a[2]))return h+rvOppBtn(a[1])}catch(e){}return h});
// Scheda giocatore: confronto con un compagno
wrap('badgePanel',(o,a)=>{const m=a[0],h0=o.apply(this,a),h=/class="bgl"><\/div>/.test(h0)?'':h0;if(!m||m.role!=='giocatore'||players(m.tid).length<2)return h;return h+`<div class="row" style="margin:12px 0 0"><button class="s" onclick="rvCmp('${m.id}')">${ic('users')} Testa a testa con un compagno</button></div>`});
// Indietro da una partita aperta con rvGo
wrap('matchBack',(o,a)=>{const r=S.ret;if(!(r&&r.rv&&r.mid===S.mid))return o.apply(this,a);
  S.ret=null;S.mid=null;S.mt=null;S.tab=r.tab;S.pd=r.pd;render();
  setTimeout(()=>{const v=document.querySelector(r.pd?'.pm':'.view');if(v)v.scrollTop=r.sc||0;if(r.re&&typeof window[r.re[0]]==='function'){window[r.re[0]](r.re[1]);const sh=document.querySelector('#sheet .pm');if(sh)setTimeout(()=>{sh.scrollTop=r.ssc||0},0)}},30)});
// Partita giocata, dirigente in modifica: MVP sempre cambiabile
wrap('matchParts',(o,a)=>{const p=o.apply(this,a);try{const x=a[0];if(p&&x&&x.played&&a[1]&&mgrNow()){const b=typeof mvp==='function'?mvp(x):null;
  p.body=`<div class="card rv-mvp">${ic('trophy')}<div class="rv-mt"><span class="eb">Migliore in campo</span><b>${b&&b.m?E(b.m.nick):'Nessuno'}</b>${x.mvp?'':'<span class="mu">scelto in automatico</span>'}</div><button class="s" onclick="rvMvp('${x.id}')">Cambia</button></div>`+p.body}}catch(e){}return p});
wrap('badgeList',(o,a)=>{const m=a[0],l=o.apply(this,a);if(!m||m.role!=='giocatore')return l;try{
  const t=(rvTitles(m.tid)[m.id])||{g:[],a:[]},act=activeSeason(),all=act==='all',cur=curSeason();
  [['cap','g','gol'],['ast','a','assist']].forEach(([k,f,u])=>{const won=t[f],past=won.filter(w=>w.se!==cur&&(all||w.se!==act)),i=l.findIndex(e=>e.k===k),here=!all&&i>=0&&l[i].on;
    if(all){if(i>=0)l.splice(i,1);if(won.length)l.push({k,on:true,note:won.map(w=>w.se===cur?w.se+' (in corso)':w.se).join(', '),label:BADGES[k][0]+(won.length>1?' ×'+won.length:''),icon:BADGES[k][1],short:BADGES[k][2]});return}
    if(here){if(past.length)l[i]={...l[i],note:l[i].note+' · vinto anche nel '+past.map(w=>w.se).join(', ')};return}
    if(past.length)l.push({k,on:true,note:'Stagion'+(past.length>1?'i ':'e ')+past.map(w=>w.se).join(', '),label:BADGES[k][0],icon:BADGES[k][1],short:BADGES[k][2]})})}catch(e){}return l});
// Badge nuovi: nell'elenco dei traguardi (solo quelli ottenuti), sulla carta e nei festeggiamenti dopo il salvataggio
wrap('badgeList',(o,a)=>{const m=a[0],l=o.apply(this,a);if(!m||m.role!=='giocatore')return l;try{const c=rvBadgeCalc(m);return l.concat(rvBadgeKeys(c).map(k=>({k,on:true,note:rvBadgeNote(k,c),label:BADGES[k][0],icon:BADGES[k][1],short:BADGES[k][2]})))}catch(e){return l}});
wrap('badgeKeys',(o,a)=>{const r=o.apply(this,a);try{players(a[0]).forEach(m=>{r[m.id]=(r[m.id]||[]).concat(rvBadgeKeys(rvBadgeCalc(m,a[1])))})}catch(e){}return r});
// Traguardi: si vedono solo quelli già sbloccati
wrap('badgeList',(o,a)=>o.apply(this,a).filter(b=>b.on));
// Carte: stella sul giocatore del mese
wrap('fut',(o,a)=>{const m=a[0],h=o.apply(this,a);try{const r=m&&m.role==='giocatore'&&motm(m.tid);if(r&&r.m.id===m.id)return h.replace('<div class="fut ','<div class="fut rv-m ').replace(/(<div class="fut rv-m [^"]*"[^>]*>)/,`$1<span class="rv-star">★ ${E(r.mon.slice(0,3).toUpperCase())}</span>`)}catch(e){}return h});
try{render()}catch(e){}
})();
