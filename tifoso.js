// Modalità tifoso: si entra senza account, si cerca una squadra o un torneo e si seguono partite,
// risultati, dirette, rosa e classifiche in sola lettura. I preferiti restano sul dispositivo.
// I dati arrivano da tre funzioni Supabase (vedi tifoso.sql) che espongono solo informazioni pubbliche.
(function(){
const F={q:"",res:null,loading:false,tour:null,busy:false,sig:{},tick:0,wrapped:false,ts:null};
const ID=s=>/^[\w.:@+~-]{1,120}$/.test(String(s));
const XI='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const focusQ=()=>setTimeout(()=>{const e=document.getElementById("fq");if(e)e.focus()},80);
const SRCH='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
const favs=()=>{try{const a=JSON.parse(localStorage.getItem("favs")||"[]");return Array.isArray(a)?a.filter(f=>f&&ID(f.id)):[]}catch(e){return[]}};
const saveLocal=a=>{try{localStorage.setItem("favs",JSON.stringify(a))}catch(e){}};
// con un profilo tifoso le squadre preferite si salvano anche sull'account, così le ritrovi su ogni telefono
const saveFavs=a=>{saveLocal(a);if(F.dbo&&F.uid)F.dbo.doc("profiles/"+F.uid).update({favs:a}).catch(()=>toast("Preferiti non salvati sull’account. Riprova."))};
window.fanFavsRaw=()=>favs();
// ultime 3 squadre/tornei aperti dalla ricerca (solo su questo dispositivo)
const recents=()=>{try{const a=JSON.parse(localStorage.getItem("recent")||"[]");return Array.isArray(a)?a.filter(r=>r&&((r.k==="t"&&ID(r.id))||(r.k==="c"&&typeof r.name==="string"&&r.name))).slice(0,3):[]}catch(e){return[]}};
const addRecent=r=>{try{const key=x=>x.k+"|"+(x.k==="t"?x.id:x.name);const a=[r].concat(recents().filter(x=>key(x)!==key(r))).slice(0,3);localStorage.setItem("recent",JSON.stringify(a))}catch(e){}};
window.fanClearRecent=function(){try{localStorage.removeItem("recent")}catch(e){}upd()};
const isFav=id=>favs().some(f=>f.id===id);
const rpc=async(n,a)=>{const r=await sb.rpc(n,a);if(r.error)throw r.error;return r.data};
const ymd=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");

const st=document.createElement("style");
st.textContent=`.favon{color:var(--ac)}.favon svg{fill:currentColor}
.lvb{display:inline-block;padding:2px 8px;border-radius:999px;background:#ef4444;color:#fff;font:800 11px var(--ui);letter-spacing:.05em}
.ftb{width:100%;border-collapse:collapse;font-size:14px}.ftb th,.ftb td{padding:9px 3px;text-align:center}
.ftb th{color:var(--mu);font-size:12px;font-weight:700}.ftb .l{text-align:left}.ftb tbody tr+tr td{border-top:1px solid var(--bd)}
.ftb .crest{width:28px;height:28px;min-width:28px;flex:none;border-radius:8px;font-size:14px}.ftb .crest .ic{width:16px;height:16px}.ftb{table-layout:fixed;min-width:0}.ftb td,.ftb th{border-bottom:0}.ftb .n{width:29px}.ftb .k{width:20px}.ftb .pt{width:34px}.ftb th,.ftb td{padding:9px 2px}.ftb td:first-child{padding-left:2px}
.ftb tbody tr{cursor:pointer}.ftb .t{display:flex;align-items:center;gap:8px;min-width:0}.ftb .t b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.frs{display:flex;align-items:center;gap:10px;padding:10px 2px;cursor:pointer}.frs+.frs{border-top:1px solid var(--bd)}.frs .sc{font-weight:800;min-width:48px;text-align:center}.frs .mid{flex:1;min-width:0}
.ofav{display:flex;gap:10px;overflow-x:auto;padding:2px 2px 8px;margin:0 -2px}.ofav button{flex:0 0 66px;display:flex;flex-direction:column;align-items:center;gap:6px;padding:0;min-height:0;background:none;border:0;box-shadow:none;color:var(--tx);font-size:11px;font-weight:700}
.ofav .crest{width:52px;height:52px;border-radius:50%;border:2px solid var(--acf)}.ofav span.n{max-width:64px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ofav .add .crest{border:2px dashed var(--bd);background:none}
.olv{display:block;width:100%;text-align:left;font:inherit;border:0;cursor:pointer;background:#0f172a;color:#fff;border-radius:22px;padding:14px 16px;margin-bottom:10px}
.olv .t{display:flex;justify-content:space-between;align-items:center;font-size:12px;opacity:.85}.olv .sc{display:flex;align-items:center;gap:10px;margin:12px 0 4px}.olv .sc>span{flex:1;min-width:0;text-align:center;font-weight:700;font-size:14px;overflow-wrap:anywhere}
.olv .sc b{font:600 42px/1 var(--num);white-space:nowrap}.olv .min{display:block;text-align:center;font-size:12px;font-weight:700;color:#8fd6ae}
.orow{display:flex;align-items:center;gap:12px;width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer;padding:12px 14px;margin-bottom:8px}.orow .tm{flex:0 0 54px;text-align:center;font:600 17px var(--num)}.orow .mid{flex:1;min-width:0;display:flex;flex-direction:column}.orow .mid b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.orow .rs{font:600 20px var(--num);white-space:nowrap}
.sbx{position:relative}.sbx>.ic{position:absolute;left:13px;top:50%;transform:translateY(-50%);width:18px;height:18px;color:var(--mu);pointer-events:none}.sbx input{padding-left:40px;margin:0}.shint{margin:8px 2px 0;white-space:normal}.bar .tn.fn{overflow-wrap:normal;word-break:normal;hyphens:none}`;
document.head.appendChild(st);

// ---- dati ----
async function load(id){
  const d=await rpc("fan_team",{tid:id});
  if(!d||!d.team)throw new Error("nf");
  const sig=JSON.stringify(d);if(F.sig[id]===sig)return false;
  F.sig[id]=sig;
  S.teams=S.teams.filter(x=>x.id!==id).concat([d.team]);
  S.members=S.members.filter(x=>x.tid!==id).concat(d.members||[]);
  S.matches=S.matches.filter(x=>x.tid!==id).concat(d.matches||[]);
  if(typeof pevFix==="function")pevFix(S.matches);
  return true}
async function refreshFavs(){let ch=false;await Promise.all(favs().map(f=>load(f.id).then(c=>{ch=ch||c}).catch(()=>{})));return ch}
async function poll(){
  if(!S.fan||document.hidden)return;F.tick++;
  try{if(S.tid){if(await load(S.tid))render()}
    else if(!F.tour&&F.tick%4===0&&favs().length&&F.q.trim().length<2){if(await refreshFavs())render()}}catch(e){}}

// ---- ingresso / uscita ----
function core(){
  F.sig={};F.tour=null;F.res=null;F.q="";
  S.teams=[];S.members=[];S.matches=[];S.reqs=[];S.tid=null;S.tab="home";S.mid=null;S.pd=null;S.flt="";S.mf="";S.cs="sq";S.rk="";
  const no=()=>Promise.resolve();   // in sola lettura nessuna scrittura può partire
  S.db={doc:()=>({set:no,update:no,delete:no,onSnapshot:()=>()=>{}}),collection:()=>({onSnapshot:()=>()=>{}})};
  if(!F.wrapped){F.wrapped=true;const r0=render;render=function(){return S.fan?fanRender():r0.apply(this,arguments)}}
  if(typeof lvSync==="function")try{lvSync()}catch(e){}
  if(!F.timer)F.timer=setInterval(poll,15000)}
window.fanStart=async function(pf,uid){
  try{localStorage.setItem("fan","1")}catch(e){}
  F.uid=uid||null;F.dbo=null;F.pf=pf||null;S.fan=1;S.browse=0;S.uid=uid||"tifoso";S.profile={fan:1,nick:"Tifoso"};
  if(uid){try{F.dbo=await claude.use("db")}catch(e){}
    if(pf&&Array.isArray(pf.favs))saveLocal(pf.favs.filter(f=>f&&ID(f.id)));else saveFavs(favs())}
  core();render();refreshFavs().then(c=>{if(c&&!S.tid)render()})};
// Dal profilo giocatore/dirigente: cerca altre squadre e tornei senza uscire dal proprio profilo.
window.fanBrowse=async function(){
  if(S.fan)return;
  S.stash={teams:S.teams,members:S.members,matches:S.matches,reqs:S.reqs,tid:S.tid,tab:S.tab,mid:S.mid,pd:S.pd,flt:S.flt,mf:S.mf,db:S.db,cs:S.cs,rq:S.rq,rf:S.rf,season:S.season};
  S.fan=1;S.browse=1;F.uid=S.uid;F.pf=S.profile;F.dbo=null;
  try{F.dbo=await claude.use("db")}catch(e){}
  if(S.profile&&Array.isArray(S.profile.favs))saveLocal(S.profile.favs.filter(f=>f&&ID(f.id)));
  core();render();focusQ();refreshFavs().then(c=>{if(c&&!S.tid)render()})};
window.fanLeave=function(){
  const k=S.stash;if(!k)return;Object.assign(S,k);S.stash=null;S.fan=0;S.browse=0;
  F.tour=null;F.uid=null;F.dbo=null;F.sig={};render()};
window.fanExit=function(){try{localStorage.removeItem("fan")}catch(e){}location.reload()};
window.fanSignOut=function(){try{localStorage.removeItem("fan")}catch(e){}sb.auth.signOut().then(()=>location.reload())};
window.fanToPlayer=function(){
  const has=F.pf&&F.pf.role;
  ask({title:has?"Tornare al tuo profilo?":"Creare un profilo da giocatore o dirigente?",msg:has?"Torni al profilo da giocatore o dirigente: le tue squadre ti aspettano come prima.":"Ti chiederemo i tuoi dati. Le squadre preferite restano salvate.",ok:has?"Torna al profilo":"Crea il profilo",fn:async()=>{
    try{await F.dbo.doc("profiles/"+F.uid).update({fan:false})}catch(e){toast("Operazione non riuscita. Riprova.");return}
    try{localStorage.removeItem("fan")}catch(e){}location.reload()}})};

// ---- navigazione ----
window.fanOpen=async function(id,mid){
  if(!ID(id))return;F.busy=true;render();
  try{await load(id)}catch(e){F.busy=false;render();
    if(!S.teams.some(t=>t.id===id)){toast("Squadra non disponibile. Controlla la connessione.");return}}
  F.busy=false;
  {const tt=S.teams.find(x=>x.id===id);if(tt)addRecent({k:"t",id,name:String(tt.name||"Squadra").slice(0,80),logo:/^https:\/\//.test(tt.logo||"")?tt.logo:""})}
  const ss=[...new Set(S.matches.filter(x=>x.tid===id&&x.date).map(x=>seasonOf(x.date)))].sort().reverse(),a=activeSeason();
  if(ss.length&&a!=="all"&&!ss.includes(a))S.season=ss[0];
  S.tid=id;S.tab="home";S.rk="";S.mid=mid&&S.matches.some(x=>x.id===mid)?mid:null;S.pd=null;S.rq="";S.rf="";S.cs="sq";S.flt="";S.mf="";
  render()};
window.fanBack=function(){S.tid=null;S.mid=null;S.pd=null;render()};
window.fanHome=function(){F.tv=false;S.tid=null;S.mid=null;S.pd=null;F.tour=null;render();focusQ()};
window.fanTourName=async function(name){
  if(!name)return;F.tv=false;S.tr=null;F.busy=true;render();
  try{const d=await rpc("fan_tournament",{n:name});F.tour={name,teams:d.teams||[],matches:d.matches||[],bracket:d.bracket&&d.bracket.name?d.bracket:null};F.ts=null;addRecent({k:"c",name:String(name).slice(0,80)})}
  catch(e){toast("Torneo non disponibile. Controlla la connessione.")}
  F.busy=false;render()};
window.fanTour=function(i){const t=F.res&&F.res.tours[i];if(t)return window.fanTourName(t.name)};
window.fanTs=function(s){F.ts=s;render()};
window.fanTv=function(on){F.tv=!!on;if(on)S.tr={v:"g",g:"A"};render();toTop()};
window.fanFav=function(id){
  let a=favs();
  if(a.some(f=>f.id===id)){a=a.filter(f=>f.id!==id);toast("Tolta dai preferiti",true)}
  else{const t=S.teams.find(x=>x.id===id)||(F.res&&F.res.teams.find(x=>x.id===id))||(F.tour&&F.tour.teams.find(x=>x.id===id))||(F.all&&F.all.find(x=>x.id===id))||{};
    a.push({id,name:t.name||"Squadra",logo:/^https:\/\//.test(t.logo||"")?t.logo:""});toast("Aggiunta ai preferiti",true);load(id).catch(()=>{})}
  saveFavs(a);if(S.tid||F.tour)render();else upd()};
let tm=0,seq=0;
window.fanSearch=function(v){
  F.q=v;clearTimeout(tm);const q=v.trim();
  if(q.length<2){seq++;F.res=null;F.loading=false;upd();return}
  F.loading=true;upd();const my=++seq;
  tm=setTimeout(async()=>{
    let r;try{r=await rpc("fan_search",{q})}catch(e){r={teams:[],tours:[],err:e&&e.code||"x"}}
    if(my!==seq)return;F.res=r;F.loading=false;upd()},300)};
const upd=()=>{const e=document.getElementById("fres");if(e)e.innerHTML=bodyHtml()};
// Elenco di tutte le squadre iscritte (solo nome e logo, funzione fan_teams in supabase/tifoso-elenco-squadre.sql):
// appare appena si apre la ricerca e si filtra mentre si scrive. Se la funzione non c'è ancora, l'elenco resta nascosto.
let allT=0,allBusy=false;
function loadAll(){
  if(allBusy||(F.all&&Date.now()-allT<300000))return;allBusy=true;
  rpc("fan_teams",{}).then(d=>{F.all=(Array.isArray(d)?d:[]).filter(t=>t&&ID(t.id)&&t.name);allT=Date.now()})
    .catch(()=>{if(!F.all)F.all=null})
    .finally(()=>{allBusy=false;upd()})}
// Elenco dei tornei (funzione fan_tours in supabase/tornei-condivisi.sql): nome e numero di squadre; senza funzione resta nascosto.
let allTo=0,toBusy=false;
function loadTours(){
  if(toBusy||(F.tours&&Date.now()-allTo<300000))return;toBusy=true;
  rpc("fan_tours",{}).then(d=>{F.tours=(Array.isArray(d)?d:[]).filter(t=>t&&t.name);allTo=Date.now()})
    .catch(()=>{if(!F.tours)F.tours=null})
    .finally(()=>{toBusy=false;upd()})}
const tourCard=r=>`<div class="card tcard" data-n="${esc(r.name)}" onclick="fanTourName(this.dataset.n)"><div class="crest">${ic("trophy")}</div><div class="mid"><b class="hd" style="font-size:20px">${esc(r.name)}</b><div class="mu">${r.nteams?r.nteams+(r.nteams==1?" squadra":" squadre")+" nell’app":"Torneo"}</div></div>${ic("chev")}</div>`;
const fold=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s+/g," ").trim();
const allMatch=q=>{const k=fold(q);return F.all?F.all.filter(t=>fold(t.name).includes(k)):[]};

// ---- viste ----
function info(id){
  const ms=S.matches.filter(x=>x.tid===id);if(!ms.length)return"";
  const n=new Date(),today=ymd(n),yest=ymd(new Date(n.getTime()-864e5));
  const live=ms.find(x=>!x.played&&(x.date===today||x.date===yest)&&((x.clock&&x.clock.since)||(x.events||[]).length));
  if(live)return `<div><span class="lvb">IN DIRETTA</span> <b>${esc(live.gf)}–${esc(live.ga)}</b> vs ${esc(live.opp)}</div>`;
  const nx=upNext(id);if(nx)return `<div class="gold">Prossima: vs ${esc(nx.opp)} · ${esc(dt(nx.date).f)}</div>`;
  const l=ms.filter(x=>x.played).sort((a,b)=>a.date<b.date?1:-1)[0];
  return l?`<div class="mu">Ultima: ${esc(l.gf)}–${esc(l.ga)} vs ${esc(l.opp)}</div>`:""}
function tcard(t,withInfo){
  const star=`<button class="ib${isFav(t.id)?" favon":""}" onclick="event.stopPropagation();fanFav(this.closest('.tcard').dataset.fid)" aria-label="Preferiti">${ic("star")}</button>`;
  return `<div class="card tcard" data-fid="${esc(t.id)}" onclick="fanOpen(this.dataset.fid)">${crest(t.logo,ic("ball"))}<div class="mid"><b class="hd" style="font-size:20px">${esc(t.name)}</b>${withInfo?info(t.id):""}</div>${star}</div>`}
function bodyHtml(){
  const q=F.q.trim();
  if(q.length===1){
    if(!F.all)return `<p class="mu shint">Scrivi almeno 2 lettere per cercare.</p>`;
    const m=allMatch(q);return m.length?`<h2>Squadre</h2>${m.map(t=>tcard(t,false)).join("")}`:emptyState("trophy","Nessuna squadra","Nessuna squadra iscritta contiene questa lettera.","")}
  if(q.length<2){
    const fa=favs(),fv=fa.map(f=>S.teams.find(t=>t.id===f.id)||f),rc=recents().filter(r=>r.k==="c"||!fa.some(f=>f.id===r.id));
    const rcard=r=>r.k==="t"?tcard(S.teams.find(t=>t.id===r.id)||r,false)
      :`<div class="card tcard" data-n="${esc(r.name)}" onclick="fanTourName(this.dataset.n)"><div class="crest">${ic("trophy")}</div><div class="mid"><b class="hd" style="font-size:20px">${esc(r.name)}</b><div class="mu">Torneo</div></div>${ic("chev")}</div>`;
    const rh=rc.length?`<div class="row" style="align-items:center"><h2 style="flex:1">Ricerche recenti</h2><button class="s" onclick="fanClearRecent()">Cancella</button></div>${rc.map(rcard).join("")}`:"";
    const fh=fv.length?`<h2>Le tue squadre preferite</h2>${fv.map(t=>tcard(t,true)).join("")}`:"";
    const ah=F.all&&F.all.length?`<h2>Squadre iscritte <span class="mu" style="font-weight:600">${F.all.length}</span></h2>${F.all.map(t=>tcard(t,false)).join("")}`:F.all===undefined?`<p class="mu">Carico le squadre…</p>`:"";
    loadTours();
    const th=F.tours&&F.tours.length?`<h2>Tornei <span class="mu" style="font-weight:600">${F.tours.length}</span></h2>${F.tours.map(tourCard).join("")}`:"";
    return (rh+fh||`<div class="card mu" style="white-space:normal">Nessuna squadra preferita per ora. Cerca una squadra qui sopra e tocca la stella ${ic("star")} per ritrovarla qui, con la prossima partita e la diretta.</div>`)+ah+th}
  const loc=allMatch(q);
  if(F.loading&&!F.res&&!loc.length)return `<p class="mu">Cerco…</p>`;
  const r0=F.res||{teams:[],tours:[]},seen=new Set(loc.map(t=>t.id));
  const r=F.all&&!r0.err?{teams:loc.concat((r0.teams||[]).filter(t=>!seen.has(t.id))),tours:r0.tours||[]}:r0;
  if(F.loading&&!F.res)return `<h2>Squadre</h2>${r.teams.map(t=>tcard(t,false)).join("")}<p class="mu">Cerco anche i tornei…</p>`;
  if(r.err)return `<div class="card" style="white-space:normal">${r.err==="PGRST202"?"La modalità tifoso non è ancora attiva: va eseguito lo script <b>tifoso.sql</b> su Supabase.":"Ricerca non riuscita. Controlla la connessione e riprova."}</div>`;
  if(!r.teams.length&&!r.tours.length)return emptyState("trophy","Nessun risultato","Prova con un altro nome di squadra o di torneo.","");
  return (r.teams.length?`<h2>Squadre</h2>${r.teams.map(t=>tcard(t,false)).join("")}`:"")
    +(r.tours.length?`<h2>Tornei</h2>${r.tours.map((t,i)=>`<div class="card tcard" onclick="fanTour(${i})"><div class="crest">${ic("trophy")}</div><div class="mid"><b class="hd" style="font-size:20px">${esc(t.name)}</b><div class="mu">${t.n} squadr${t.n===1?"a":"e"}</div></div>${ic("chev")}</div>`).join("")}`:"")}
// Tifoso: tre schede in basso. "Oggi" raccoglie le partite di oggi delle squadre preferite (in diretta, più tardi, finite),
// "Cerca" è la ricerca di squadre e tornei, "Io" le impostazioni e l'account.
const fanView=()=>S.browse?"cerca":(F.fv||(favs().length?"oggi":"cerca"));
window.fanGo=function(v){F.fv=v;render();if(v==="cerca")focusQ();toTop()};
function oggiHtml(){
  const fa=favs(),n=new Date(),today=ymd(n),yest=ymd(new Date(n.getTime()-864e5));
  const teams=fa.map(f=>S.teams.find(t=>t.id===f.id)||f);
  const strip=`<div class="ofav">${teams.map(t=>`<button data-fid="${esc(t.id)}" onclick="fanOpen(this.dataset.fid)">${crest(t.logo,ic("ball"))}<span class="n">${esc(t.name||"")}</span></button>`).join("")}<button class="add" onclick="fanGo('cerca')"><span class="crest">${ic("plus")}</span><span class="n">Segui</span></button></div>`;
  if(!fa.length)return `<h1 style="margin:0 0 4px">Oggi</h1>${strip}<div class="card mu" style="white-space:normal">Segui una squadra (tocca la stella ${ic("star")} quando la trovi in Cerca): qui vedrai le sue partite del giorno, la diretta e i risultati.</div>`;
  const ids=new Set(fa.map(f=>f.id)),ms=S.matches.filter(x=>ids.has(x.tid));
  const tn=x=>(S.teams.find(t=>t.id===x.tid)||{}).name||"";
  const isLive=x=>!x.played&&(x.date===today||x.date===yest)&&((x.clock&&x.clock.since)||(x.events||[]).length);
  const live=ms.filter(isLive),later=ms.filter(x=>!x.played&&x.date===today&&!isLive(x)).sort((a,b)=>(matchDetail(a).time||"")<(matchDetail(b).time||"")?-1:1),done=ms.filter(x=>x.played&&x.date===today);
  const open=x=>`data-fid="${esc(x.tid)}" data-mid="${esc(x.id)}" onclick="fanOpen(this.dataset.fid,this.dataset.mid)"`;
  const lv=x=>`<button class="olv" ${open(x)}><span class="t"><span>${esc([x.tourn,matchPhase(x)].filter(Boolean).join(" · ")||"Partita")}</span><span class="lvb">LIVE</span></span>
    <span class="sc"><span>${esc(tn(x))}</span><b>${esc(x.gf)} – ${esc(x.ga)}</b><span>${esc(x.opp)}</span></span>${x.clock&&(x.clock.since||+x.clock.base)&&typeof lvFmt==="function"?`<span class="min">${esc(lvFmt(lvElapsed(x)))}</span>`:""}</button>`;
  const row=(x,right)=>`<button class="card orow" ${open(x)}><span class="tm">${esc(matchDetail(x).time||"–")}</span><span class="mid"><b>${esc(tn(x))} – ${esc(x.opp)}</b><span class="mu">${esc([x.tourn,matchPhase(x)].filter(Boolean).join(" · ")||"Amichevole")}</span></span>${right}</button>`;
  let body=(live.length?`<h2>In diretta</h2>${live.map(lv).join("")}`:"")
    +(later.length?`<h2>Più tardi</h2>${later.map(x=>row(x,"")).join("")}`:"")
    +(done.length?`<h2>Finite oggi</h2>${done.map(x=>row(x,`<span class="rs">${esc(x.gf)}–${esc(x.ga)}</span>`)).join("")}`:"");
  if(!body){const nx=ms.filter(x=>!x.played&&x.date>today).sort((a,b)=>a.date<b.date?-1:1).slice(0,5);
    body=`<p class="mu" style="white-space:normal">Oggi nessuna partita per le tue squadre.</p>`+(nx.length?`<h2>Prossime</h2>${nx.map(x=>row(x,`<span class="mu" style="white-space:nowrap">${esc(dt(x.date).f.slice(0,6))}</span>`)).join("")}`:"")}
  return `<h1 style="margin:0">Oggi</h1><p class="mu" style="margin:2px 0 12px">${esc(n.toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long"}))}</p>${strip}${body}`}
function cercaHtml(){
  loadAll();loadTours();
  const top=S.browse?`<button class="s" onclick="fanLeave()">${XI} Chiudi</button>`:F.uid?"":'<button class="s" onclick="fanExit()">Accedi</button>';
  return `<div class="row"><h1 style="flex:1">${ic("search")} Cerca</h1>${top}</div>
  <div class="sbx">${SRCH}<input id="fq" type="search" enterkeyhint="search" placeholder="Nome di una squadra o di un torneo" aria-label="Cerca squadre e tornei" autocomplete="off" value="${esc(F.q)}" oninput="fanSearch(this.value)"></div>
  <p class="mu shint">Trova una squadra o un torneo per seguire partite, risultati, dirette e classifiche.</p>
  ${F.busy?'<p class="mu">Carico…</p>':""}<div id="fres" style="margin-top:10px">${bodyHtml()}</div>`}
function homeHtml(){
  const v=fanView();
  if(S.browse)return plain(cercaHtml());
  const nav=[["oggi",ic("home"),"Oggi"],["cerca",ic("search"),"Cerca"],["io",ic("user"),"Io"]];
  const body=v==="oggi"?oggiHtml():v==="io"?`<h1 style="margin:0">${ic("user")} Io</h1>${settingsHtml()}`:cercaHtml();
  return `<div class="view"><div class="pg">${body}</div></div><nav class="bn">${nav.map(([k,i,n])=>`<button class="${v===k?"on":""}" onclick="fanGo('${k}')"><span>${i}</span>${n}</button>`).join("")}</nav>`}
function settingsHtml(){
  const seg=`<div class="seg">${[["team","Squadra"],["auto","Auto"],["light","Chiaro"],["dark","Scuro"]].map(([k,n])=>`<button class="${getMode()===k?"on":""}" onclick="setMode('${k}')">${n}</button>`).join("")}</div>`;
  const acc=F.uid?`<div class="card"><b>Account</b><p class="mu" style="white-space:normal">Profilo tifoso: le squadre preferite sono salvate sul tuo account e le ritrovi su ogni telefono.${F.pf&&F.pf.role?" Il tuo profilo da giocatore o dirigente resta salvato.":""}</p><div class="pbtns"><button onclick="fanSignOut()">Esci dall’account</button><button onclick="fanToPlayer()">Passa a giocatore o dirigente</button></div></div>`
    :`<div class="card"><b>Account</b><p class="mu" style="white-space:normal">Crea un profilo tifoso per ritrovare le squadre preferite su ogni telefono. Se hai già un profilo, accedi.</p><button class="p" onclick="fanExit()">Accedi o crea un profilo</button></div>`;
  return `<div style="margin-top:22px"><div class="card"><b>Aspetto</b>${seg}<p class="mu" style="margin-bottom:0;white-space:normal">Vale solo su questo telefono. “Squadra” usa i colori della squadra che stai guardando.</p></div>${acc}${notifHtml()}</div>`}
// Notifiche del tifoso: solo per le squadre preferite, con un interruttore per ciascuna (campo "mute" dentro il preferito).
function notifHtml(){
  if(!F.uid||typeof pushCard!=="function")return "";
  const base=pushCard("fan");if(!base)return "";
  let list="";
  if(typeof pushState==="function"&&pushState()==="on"){
    const fa=favs();
    list=fa.length
      ?`<div class="mu" style="white-space:normal;margin-top:12px">Scegli per quali squadre preferite ricevere gli avvisi:</div>`+fa.map(f=>`<div class="row" style="align-items:center;margin-top:8px;flex-wrap:nowrap"><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(f.name||"Squadra")}</span><button class="chip${f.mute?"":" on"}" data-id="${esc(f.id)}" onclick="fanNotif(this.dataset.id)" aria-pressed="${f.mute?"false":"true"}">${f.mute?"Disattivate":"Attive"}</button></div>`).join("")
      :`<p class="mu" style="white-space:normal;margin-top:12px">Non hai ancora squadre preferite: cerca una squadra e tocca la stella ${ic("star")} per ricevere i suoi avvisi.</p>`}
  return `<div class="card">${base}${list}</div>`}
window.fanNotif=function(id){
  if(!ID(id))return;
  saveFavs(favs().map(f=>f.id===id?{...f,mute:!f.mute}:f));render()};
// scheda "Profilo" del tifoso dentro una squadra: account, notifiche e aspetto (le stesse impostazioni della schermata principale)
function fanProfile(){return `<h1 style="margin:0">${ic("user")} Profilo</h1>${settingsHtml()}`}
function tourHtml(){
  const T=F.tour;
  if(T.bracket&&typeof torneoView==="function"){window.trExt={o:T.bracket,tid:T.bracket.by,matches:T.matches,teams:T.teams,back:"fanHome()"};return torneoView(null,false)}
  window.trExt=null;
  const seasons=[...new Set(T.matches.filter(m=>m.date).map(m=>seasonOf(m.date)))].sort().reverse(),se=seasons.includes(F.ts)?F.ts:seasons[0];
  const ms=T.matches.filter(m=>!se||(m.date&&seasonOf(m.date)===se)),by={};
  T.teams.forEach(t=>by[t.id]={t,g:0,v:0,n:0,p:0,gf:0,gs:0});
  ms.filter(m=>m.played&&by[m.tid]).forEach(m=>{const r=by[m.tid],a=+m.gf||0,b=+m.ga||0;r.g++;r.gf+=a;r.gs+=b;if(a>b)r.v++;else if(a<b)r.p++;else r.n++});
  const rows=Object.values(by).filter(r=>ms.some(m=>m.tid===r.t.id)).map(r=>({...r,pt:r.v*3+r.n,dr:r.gf-r.gs}))
    .sort((a,b)=>b.pt-a.pt||b.dr-a.dr||b.gf-a.gf||String(a.t.name).localeCompare(String(b.t.name)));
  const nm=id=>(by[id]&&by[id].t.name)||"Squadra";
  const line=m=>`<div class="frs" data-t="${esc(m.tid)}" data-m="${esc(m.id)}" onclick="fanOpen(this.dataset.t,this.dataset.m)"><div class="mid"><b>${esc(nm(m.tid))}</b><div class="mu">vs ${esc(m.opp)} · ${esc(dt(m.date).f)}</div></div>${m.played?`<span class="sc">${esc(m.gf)}–${esc(m.ga)}</span>`:""}${ic("chev")}</div>`;
  // Se due squadre iscritte hanno inserito entrambe lo stesso incontro, nell'elenco compare una volta sola.
  // Si riconoscono dalla stessa data e dal collegamento (oppTid) oppure dai nomi che si corrispondono; se i due risultati
  // non coincidono (o uno è finito e l'altro no) restano entrambi visibili, così il problema non resta nascosto.
  const nk=s=>String(s||"").trim().toLowerCase();
  const twinless=list=>{const used=new Set(),out=[];
    list.forEach(m=>{if(used.has(m.id))return;used.add(m.id);
      const t=list.find(o=>!used.has(o.id)&&o.tid!==m.tid&&o.date===m.date&&!!o.played===!!m.played
        &&((m.oppTid&&m.oppTid===o.tid)||(o.oppTid&&o.oppTid===m.tid)||(nk(m.opp)===nk(nm(o.tid))&&nk(o.opp)===nk(nm(m.tid))))
        &&(!m.played||((+m.gf||0)===(+o.ga||0)&&(+m.ga||0)===(+o.gf||0))));
      if(t)used.add(t.id);
      out.push(m)});
    return out};
  const done=twinless(ms.filter(m=>m.played).sort((a,b)=>a.date<b.date?1:-1)).slice(0,15),todo=twinless(ms.filter(m=>!m.played).sort((a,b)=>a.date<b.date?-1:1)).slice(0,10);
  return `<div class="row" style="flex-wrap:nowrap"><button class="ib" style="border:0" onclick="fanHome()" aria-label="Indietro">${ic("back")}</button><h1 style="flex:1;margin:0">${esc(T.name)}</h1></div>
  ${seasons.length>1?`<div class="csl" style="margin-top:8px">${seasons.map(s=>`<button class="chip${s===se?" on":""}" data-s="${esc(s)}" onclick="fanTs(this.dataset.s)">${esc(s)}</button>`).join("")}</div>`:""}
  <h2>Classifica</h2><div class="card" style="padding:6px 10px;overflow-x:auto"><table class="ftb"><thead><tr><th class="k">#</th><th class="l">Squadra</th><th class="n">G</th><th class="n">V</th><th class="n">N</th><th class="n">P</th><th class="n">DR</th><th class="pt">Pt</th></tr></thead><tbody>
  ${rows.map((r,i)=>`<tr data-t="${esc(r.t.id)}" onclick="fanOpen(this.dataset.t)"><td>${i+1}</td><td class="l"><div class="t">${crest(r.t.logo,ic("ball"),"sm")}<b>${esc(r.t.name)}</b></div></td><td>${r.g}</td><td>${r.v}</td><td>${r.n}</td><td>${r.p}</td><td>${r.dr>0?"+":""}${r.dr}</td><td><b class="gold">${r.pt}</b></td></tr>`).join("")||'<tr><td colspan="8" class="mu">Nessuna partita</td></tr>'}</tbody></table></div>
  <p class="mu" style="white-space:normal">La classifica considera solo le squadre iscritte all’app: gli avversari non iscritti non compaiono.</p>
  ${todo.length?`<h2>Prossime partite</h2><div class="card" style="padding:4px 12px">${todo.map(line).join("")}</div>`:""}
  ${done.length?`<h2>Ultimi risultati</h2><div class="card" style="padding:4px 12px">${done.map(line).join("")}</div>`:""}`}
function teamBar(t){
  // nome grande per intero (si rimpicciolisce se serve, mai spezzato a metà parola); il tasto tema qui non serve: sta già in Aspetto
  return `<header class="bar"><button class="ib" style="border:0" onclick="${F.tour?"fanBack()":"fanHome()"}" aria-label="Indietro">${ic("back")}</button>${crest(t.logo,ic("ball"),"sm")}<div class="tnw"><div class="tn fn">${esc(t.name)}</div>${seasonSelect(t.id)}</div>${typeof teamIgBtn==="function"?teamIgBtn(t):""}<button class="ib${isFav(t.id)?" favon":""}" onclick="fanFav('${t.id}')" aria-label="Preferiti">${ic("star")}</button></header>`}
function teamHtml(t){
  // "Torneo" in basso come nella vista della propria squadra, se la squadra ha tornei
  const hasTrn=typeof torneoBtn==="function"&&!!torneoBtn(t,false);
  const nav=[["home",ic("home"),"Home"],...(hasTrn?[["trn",ic("trophy"),"Torneo"]]:[]),["rosa",ic("users"),"Rosa"],["cls",ic("chart"),"Classifiche"]];
  if(S.tab==="trn"&&!hasTrn)S.tab="home";
  if(!S.browse)nav.push(["imp",ic("user"),"Profilo"]);
  if(S.browse&&S.tab==="imp")S.tab="home";
  const onM=S.tab==="cal"||S.tab==="home",mx=onM&&S.mid?S.matches.find(x=>x.id===S.mid):null;if(onM&&S.mid&&!mx)S.mid=null;
  let head,body,foot="";
  if(mx){const p=matchParts(mx,false);head=p.head;body=p.body;foot=p.foot}
  else{head=teamBar(t);body=({home:homeTab,rosa:rosaView,cal:homeTab,cls:x=>clsView(x),imp:fanProfile,trn:(x,m)=>typeof torneoView==="function"?torneoView(x,m):""}[S.tab]||homeTab)(t,false)}
  return `${head}<div class="view"><div class="pg">${body}</div></div>${foot}${S.pd?playerModal(S.pd):""}<nav class="bn">${nav.map(([k,i,n])=>`<button class="${S.tab===k?"on":""}" onclick="${k==="trn"?"S.mid=null;S.pd=null;trOpen()":`S.tab='${k}';S.mid=null;S.pd=null;render()`}"><span>${i}</span>${n}</button>`).join("")}<button onclick="fanHome()"><span>${SRCH}</span>Cerca</button>${S.browse?`<button onclick="fanLeave()"><span>${XI}</span>Chiudi</button>`:""}</nav>`}

window.fanRender=function(){
  const a=$("app"),old=a.querySelector(".view"),oldTop=old?old.scrollTop:0,fx=fxBefore();
  const t=S.tid&&S.teams.find(x=>x.id===S.tid);
  if(t||!F.tour||!F.tour.bracket)window.trExt=null;   // il torneo a gironi "esterno" vale solo nella pagina del torneo cercato
  themeOnce(t?t.color:null,t?t.bg:null);
  let html,key;
  if(t){html=teamHtml(t);key=["f",S.tid,S.tab,S.mid||"",S.cs||"",S.rk||"",S.ps||""].join("|")}
  else if(F.tour){html=plain(tourHtml());key="ft|"+F.tour.name+"|"+(F.ts||"")+"|"+(S.tr&&S.tr.v||"")+(S.tr&&S.tr.g||"")+(S.tr&&S.tr.c||"")}
  else{html=homeHtml();key="fh|"+fanView()}
  morphInto(a,html);keepScroll(key,oldTop);if(t)fxAfter(fx);
  if(S.err){toast(S.err);S.err=""}};
})();
