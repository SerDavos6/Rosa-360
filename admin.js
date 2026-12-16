// ===== Pannello amministratore (dic 2026) =====
// Visibile solo a chi è nella tabella app_admins su Supabase (vedi supabase/pannello-admin.sql, eseguito a mano).
// Il controllo vero è nel database: admin_overview risponde "Non autorizzato" a chiunque altro.
(function(){const st=document.createElement('style');st.textContent=`
.adm .pm{max-height:94vh;height:94vh;display:flex;flex-direction:column}
#admc{flex:1;min-height:0;display:flex;flex-direction:column}
.adm-h{display:flex;align-items:center;gap:8px;margin-bottom:10px}.adm-h h2{flex:1;margin:0}
.adm-t{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px}
.adm-t .tl small{display:block;font-weight:600;font-size:10.5px;color:var(--mu);margin-top:2px}
.adm-l{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;margin-top:8px;padding-bottom:20px}
.adm-r{display:flex;align-items:center;gap:10px;padding:10px 4px;border-bottom:1px solid var(--line,var(--bd))}
.adm-r .mid{flex:1;min-width:0}.adm-r b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.adm-r .mu{font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.adm-r .n{text-align:right;font-size:12px;color:var(--mu);white-space:nowrap}.adm-r .n b{font:700 18px/1 var(--num);color:var(--tx)}
.adm-new{display:inline-block;font-size:10px;font-weight:800;padding:1px 6px;border-radius:99px;background:var(--ac);color:var(--on);margin-left:6px;vertical-align:2px}
@media(max-width:380px){.adm-t{grid-template-columns:repeat(2,1fr)}}`;document.head.append(st)})();

let ADM={tab:'teams',q:'',data:null,err:''};

// Chiede una volta al database se l'account è amministratore; il risultato resta in memoria per l'account.
async function adminCheck(){if(!S.uid||S._admChk===S.uid)return;S._admChk=S.uid;
  const k='adm:'+S.uid;try{if(localStorage.getItem(k)==='1'&&!S.isAdmin){S.isAdmin=true;render()}}catch(e){}
  try{const r=await sb.rpc('admin_check'),ok=!r.error&&r.data===true;
    try{ok?localStorage.setItem(k,'1'):localStorage.removeItem(k)}catch(e){}
    if(ok!==!!S.isAdmin){S.isAdmin=ok;render()}}catch(e){}}
function adminBtn(){if(S.uid&&S._admChk!==S.uid)setTimeout(adminCheck,0);
  return S.isAdmin?`<button onclick="adminOpen()">${ic('chart')} Amministratore</button>`:''}

function admDay(s){if(!s)return'—';const d=new Date(s);if(isNaN(d))return'—';
  const g=Math.floor((Date.now()-d)/864e5);if(g<1&&d.getDate()===new Date().getDate())return'oggi';if(g<2)return'ieri';if(g<7)return g+' giorni fa';
  return d.toLocaleDateString('it-IT',{day:'numeric',month:'short',year:d.getFullYear()===new Date().getFullYear()?undefined:'numeric'})}
function admNew(s){return s&&(Date.now()-new Date(s))<7*864e5?'<span class="adm-new">NUOVO</span>':''}

async function adminOpen(){const w=sheet('<div id="admc"></div>');w.classList.add('adm');ADM.err='';adminDraw();
  try{const r=await sb.rpc('admin_overview');if(r.error)throw r.error;ADM.data=r.data}
  catch(e){ADM.err=/autorizzat/i.test(e.message||'')?'Questo account non è amministratore.':'Non riesco a leggere i dati: '+(e.message||e)}
  adminDraw()}

function adminDraw(){const c=document.getElementById('admc');if(!c)return;const D=ADM.data,T=D&&D.totals||{};
  const tl=(n,l,s)=>`<div class="tl"><b>${n??'–'}</b>${l}${s?`<small>${s}</small>`:''}</div>`;
  const q=ADM.q.trim().toLowerCase(),has=(...a)=>!q||a.some(x=>x&&String(x).toLowerCase().includes(q));
  let list='';
  if(D&&ADM.tab==='teams'){const L=(D.teams||[]).filter(t=>has(t.name,t.owner,t.ownerEmail));
    list=L.map(t=>`<div class="adm-r">${crest(t.logo,typeof teamIni==='function'?teamIni(t.name||''):ic('ball'),'sm')}<div class="mid"><b>${esc(t.name||'Senza nome')}${admNew(t.created)}</b>
      <div class="mu">${esc(t.owner||'')}${t.ownerEmail?' · '+esc(t.ownerEmail):''}</div>
      <div class="mu">${t.created?'Creata '+admDay(t.created)+' · ':''}${t.last?'ultima partita '+admDay(t.last):'nessuna partita giocata'}</div></div>
      <div class="n"><b>${t.players}</b> gioc.<br>${t.played}/${t.matches} part.</div></div>`).join('')||'<p class="mu">Nessuna squadra.</p>'}
  if(D&&ADM.tab==='users'){const L=(D.users||[]).filter(u=>has(u.email,u.nick,u.name,...(u.teams||[])));
    list=L.map(u=>`<div class="adm-r"><div class="mid"><b>${esc(u.nick||u.name||u.email||'—')}${admNew(u.created)}</b>
      ${u.nick||u.name?`<div class="mu">${esc(u.email||'')}</div>`:''}
      <div class="mu">${(u.teams||[]).length?esc(u.teams.join(', ')):(u.role==='tifoso'?'Tifoso':'Nessuna squadra')}</div></div>
      <div class="n">iscritto ${admDay(u.created)}<br>visto ${admDay(u.lastSeen)}</div></div>`).join('')||'<p class="mu">Nessun iscritto.</p>'}
  c.innerHTML=`<div class="adm-h"><h2>Amministratore</h2><button class="ib" onclick="ADM.data=null;adminOpen()" aria-label="Aggiorna">↻</button><button class="ib" onclick="closeSheet()" aria-label="Chiudi">✕</button></div>
    ${ADM.err?`<p class="err">${esc(ADM.err)}</p>`:''}
    ${!D&&!ADM.err?'<p class="mu">Carico i dati…</p>':''}
    ${D?`<div class="adm-t">${tl(T.users,'Iscritti',`+${T.users7} in 7 gg`)}${tl(T.active7,'Attivi','ultimi 7 gg')}${tl(T.teams,'Squadre')}${tl(T.players,'Giocatori')}</div>
    <div class="adm-t" style="grid-template-columns:repeat(3,1fr)">${tl(T.users30,'Nuovi','ultimi 30 gg')}${tl(T.played,'Partite','giocate')}${tl(T.matches-T.played,'In programma')}</div>
    <div class="seg"><button class="${ADM.tab==='teams'?'on':''}" onclick="ADM.tab='teams';adminDraw()">Squadre (${(D.teams||[]).length})</button><button class="${ADM.tab==='users'?'on':''}" onclick="ADM.tab='users';adminDraw()">Iscritti (${(D.users||[]).length})</button></div>
    <input id="admq" placeholder="Cerca nome, email o squadra" value="${esc(ADM.q)}" oninput="ADM.q=this.value;adminList()" style="margin-top:8px">
    <div class="adm-l" id="adml">${list}</div>`:''}`}
// La ricerca ridisegna solo la lista, così la tastiera non si chiude
function adminList(){const s=document.getElementById('admq'),pos=s&&s.selectionStart;adminDraw();const n=document.getElementById('admq');if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}}}
