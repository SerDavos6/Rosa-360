// ===== Pannello amministratore (dic 2026) =====
// Visibile solo a chi è nella tabella app_admins su Supabase (vedi supabase/pannello-admin.sql, eseguito a mano).
// Il controllo vero è nel database: admin_overview risponde "Non autorizzato" a chiunque altro.
// Le modifiche (loghi, dati ed eliminazione di una squadra) passano da funzioni admin_* che rifanno lo stesso controllo.
(function(){const st=document.createElement('style');st.textContent=`
.adm .pm{max-height:94vh;height:94vh;display:flex;flex-direction:column}
#admc{flex:1;min-height:0;display:flex;flex-direction:column}
.adm-h{display:flex;align-items:center;gap:8px;margin-bottom:10px}.adm-h h2{flex:1;margin:0}
.adm-t{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:6px}
.adm-t .tl small{display:block;font-weight:600;font-size:10.5px;color:var(--mu);margin-top:2px}
.adm-l{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;margin-top:8px;padding-bottom:20px}
.adm-r{display:flex;align-items:center;gap:10px;padding:10px 4px;border-bottom:1px solid var(--line,var(--bd))}
.adm-r[role=button]{cursor:pointer}
.adm-r .mid{flex:1;min-width:0}.adm-r b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.adm-r .mu{font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.adm-r .n{text-align:right;font-size:12px;color:var(--mu);white-space:nowrap}.adm-r .n b{font:700 18px/1 var(--num);color:var(--tx)}
.adm-new{display:inline-block;font-size:10px;font-weight:800;padding:1px 6px;border-radius:99px;background:var(--ac);color:var(--on);margin-left:6px;vertical-align:2px}
.adm-sec{font-weight:800;font-size:13px;letter-spacing:.04em;text-transform:uppercase;color:var(--mu);margin:16px 0 6px}
.adm-ch{display:flex;align-items:flex-end;gap:3px;height:92px;padding:18px 0 0;border-bottom:1px solid var(--line,var(--bd))}
.adm-ch i{flex:1;position:relative;background:var(--ac);border-radius:4px 4px 0 0;min-height:2px}
.adm-ch i.z{background:color-mix(in srgb,var(--tx) 12%,transparent)}
.adm-ch i span{position:absolute;bottom:100%;left:50%;transform:translateX(-50%);font:700 11px/1.4 var(--num);color:var(--tx)}
.adm-ax{display:flex;justify-content:space-between;font-size:11px;color:var(--mu);margin-top:4px}
.adm-pill{display:inline-block;font-size:11px;font-weight:700;padding:2px 8px;border-radius:99px;background:color-mix(in srgb,var(--tx) 9%,transparent);margin:2px 4px 0 0}
.adm-sc{font:700 16px/1 var(--num);white-space:nowrap}
.adm-ico{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,var(--tx) 8%,transparent);flex:0 0 auto}
.adm .seg button{flex:1}
#admv{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--navh,64px) + env(safe-area-inset-bottom,0px) + 12px);z-index:65;display:flex;align-items:center;gap:8px;max-width:calc(100% - 24px);padding:6px 6px 6px 14px;border-radius:999px;background:#0b0f17;color:#fff;border:1px solid var(--ac);box-shadow:0 8px 24px rgba(0,0,0,.45);font-size:13px;font-weight:700}#admv span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#admv.ed{border-color:#f59e0b}body:has(#sbar:not([hidden])) #admv,body:has(#sheet) #admv,body:has(.pmw) #admv{display:none}body:has(#admv) .view .pg{padding-bottom:calc(var(--navh,64px) + env(safe-area-inset-bottom,0px) + 84px)}#admv button{min-height:34px;padding:4px 12px;border-radius:999px}
#admc>.seg button{padding-left:4px;padding-right:4px;font-size:13px;min-width:0}`;document.head.append(st)})();

let ADM={tab:'home',q:'',data:null,err:'',team:null,user:null,oall:false,busy:'',del:false};

// Chiede una volta al database se l'account è amministratore; il risultato resta in memoria per l'account.
async function adminCheck(){if(!S.uid||S._admChk===S.uid)return;S._admChk=S.uid;
  const k='adm:'+S.uid;try{if(localStorage.getItem(k)==='1'&&!S.isAdmin){S.isAdmin=true;render()}}catch(e){}
  try{const r=await sb.rpc('admin_check'),ok=!r.error&&r.data===true;
    try{ok?localStorage.setItem(k,'1'):localStorage.removeItem(k)}catch(e){}
    if(ok!==!!S.isAdmin){S.isAdmin=ok;render()}}catch(e){}}
function adminBtn(){if(S.uid&&S._admChk!==S.uid)setTimeout(adminCheck,0);
  return S.isAdmin?`<button onclick="adminOpen()">${ic('chart')} Amministratore</button>`:''}

function admDay(s){if(!s)return'—';const d=new Date(s);if(isNaN(d))return'—';
  const g=Math.floor((Date.now()-d)/864e5);if(g<1&&g>-1&&d.getDate()===new Date().getDate())return'oggi';if(g<2&&g>-1)return'ieri';if(g>1&&g<7)return g+' giorni fa';
  return d.toLocaleDateString('it-IT',{day:'numeric',month:'short',year:d.getFullYear()===new Date().getFullYear()?undefined:'numeric'})}
function admNew(s){return s&&(Date.now()-new Date(s))<7*864e5?'<span class="adm-new">NUOVO</span>':''}
const admCrest=(logo,name)=>crest(logo,typeof teamIni==='function'?teamIni(name||''):ic('ball'),'sm');
const admRole=p=>[p.owner?'Fondatore':'',p.role==='dirigente'?'Dirigente':p.role==='giocatore'?'Giocatore':esc(p.role||''),p.captain?'Capitano':'',p.admin&&!p.owner&&p.role!=='dirigente'?'Admin':''].filter(Boolean).join(' · ');
function admScore(m){if(!m.played)return'<span class="mu">da giocare</span>';const a=+m.gf,b=+m.ga;
  const c=m.inh?'var(--tx)':a>b?'var(--ac)':a<b?'var(--dg)':'var(--mu)';return`<span class="adm-sc" style="color:${c}">${esc(m.gf??'-')}–${esc(m.ga??'-')}</span>`}
// Barre settimanali: una serie sola, niente legenda; il valore è scritto sopra le barre non vuote.
function admChart(W,k){if(!W||!W.length)return'';const mx=Math.max(1,...W.map(x=>x[k]||0));
  const lab=d=>new Date(d).toLocaleDateString('it-IT',{day:'numeric',month:'short'});
  return`<div class="adm-ch" role="img" aria-label="${W.map(x=>lab(x.w)+': '+(x[k]||0)).join(', ')}">${W.map(x=>{const v=x[k]||0;
    return`<i class="${v?'':'z'}" style="height:${v?Math.max(6,v/mx*100):2}%" title="Settimana dal ${lab(x.w)}: ${v}">${v?`<span>${v}</span>`:''}</i>`}).join('')}</div>
    <div class="adm-ax"><span>${lab(W[0].w)}</span><span>questa settimana</span></div>`}

async function adminOpen(){const w=sheet('<div id="admc"></div>');w.classList.add('adm');ADM.err='';adminDraw();
  try{const r=await sb.rpc('admin_overview');if(r.error)throw r.error;ADM.data=r.data}
  catch(e){ADM.err=/autorizzat/i.test(e.message||'')?'Questo account non è amministratore.':'Non riesco a leggere i dati: '+(e.message||e)}
  adminDraw()}
function admGo(tab,o={}){ADM.tab=tab;ADM.team=o.team||null;ADM.user=o.user||null;ADM.del=false;adminDraw();const l=document.getElementById('adml');if(l)l.scrollTop=0}

function adminDraw(){const c=document.getElementById('admc');if(!c)return;const D=ADM.data,T=D&&D.totals||{};
  const tl=(n,l,s,on)=>`<div class="tl"${on?` role="button" style="cursor:pointer" onclick="${on}"`:''}><b>${n??'–'}</b>${l}${s?`<small>${s}</small>`:''}</div>`;
  const q=ADM.q.trim().toLowerCase(),has=(...a)=>!q||a.some(x=>x&&String(x).toLowerCase().includes(q));
  const TS=D&&D.teams||[],US=D&&D.users||[],tid=n=>esc((TS.find(t=>t.name===n)||{}).id||'');
  let list='',search=false;
  if(D&&ADM.tab==='home'){
    const old=!D.weeks;
    list=`<div class="adm-t">${tl(T.users,'Iscritti',`+${T.users7??0} in 7 gg`,"admGo('users')")}${tl(T.active7,'Attivi','ultimi 7 gg')}${tl(T.users30,'Nuovi','ultimi 30 gg')}</div>
      <div class="adm-t">${tl(T.teams,'Squadre',T.teamsLive!=null?T.teamsLive+' attive nel mese':'',"admGo('teams')")}${tl(T.players,'Giocatori',T.linked!=null?T.linked+' con account':'')}${tl(T.played,'Partite',T.goals!=null?T.goals+' gol':'giocate')}</div>
      ${!old?`<div class="adm-t">${tl(T.matches-T.played,'In programma')}${tl(T.noTeam,'Senza squadra','tifosi o in attesa')}${tl(T.requests,'Richieste','da approvare')}</div>`:''}
      ${old?'<p class="mu">Per vedere grafici e attività riesegui su Supabase il file pannello-admin.sql aggiornato.</p>':`
      <div class="adm-sec">Nuovi iscritti per settimana</div>${admChart(D.weeks,'users')}
      <div class="adm-sec">Partite giocate per settimana</div>${admChart(D.weeks,'played')}
      <div class="adm-sec">Squadre più attive (30 giorni)</div>
      ${TS.filter(t=>t.played30).sort((a,b)=>b.played30-a.played30).slice(0,5).map(t=>`<div class="adm-r" role="button" onclick="admGo('teams',{team:'${esc(t.id)}'})">${admCrest(t.logo,t.name)}<div class="mid"><b>${esc(t.name||'')}</b></div><div class="n"><b>${t.played30}</b> part.</div></div>`).join('')||'<p class="mu">Nessuna partita giocata nell’ultimo mese.</p>'}`}`}
  else if(D&&ADM.tab==='act'){
    list=!D.activity?'<p class="mu">Per vedere l’attività riesegui su Supabase il file pannello-admin.sql aggiornato.</p>':
      D.activity.map(a=>a.k==='user'?`<div class="adm-r" role="button" onclick="admGo('users',{user:'${esc(a.email||'')}'})"><div class="adm-ico">${ic('user')}</div><div class="mid"><b>${esc(a.who||'')}</b><div class="mu">si è iscritto</div></div><div class="n">${admDay(a.at)}</div></div>`
       :a.k==='team'?`<div class="adm-r" role="button" onclick="admGo('teams',{team:'${tid(a.team)}'})">${admCrest(a.logo,a.team)}<div class="mid"><b>${esc(a.team||'')}</b><div class="mu">nuova squadra</div></div><div class="n">${admDay(a.at)}</div></div>`
       :`<div class="adm-r" role="button" onclick="admGo('teams',{team:'${tid(a.team)}'})">${admCrest(a.logo,a.team)}<div class="mid"><b>${esc(a.team||'')} – ${esc(a.inh?'Partitella':a.opp||'')}</b><div class="mu">${a.inh?'Tra di noi':a.tourn?esc(a.tourn):'Amichevole'}</div></div><div class="n">${admScore({...a,played:true})}<br>${admDay(a.at)}</div></div>`).join('')||'<p class="mu">Ancora nessuna attività.</p>'}
  else if(D&&ADM.tab==='teams'&&ADM.team){const TM=TS.find(t=>t.id===ADM.team);
    if(!TM)list='<p class="mu">Squadra non trovata.</p>';else{const P=TM.people;search=true;
    list=`<div class="adm-r" role="button" style="border:0" onclick="admGo('teams')">${ic('back')}<b style="flex:1">Tutte le squadre</b></div>
      <div class="adm-r">${admCrest(TM.logo,TM.name)}<div class="mid"><b>${esc(TM.name||'Senza nome')}</b><div class="mu">${esc(TM.owner||'')}${TM.ownerEmail?' · '+esc(TM.ownerEmail):''}</div><div class="mu">${TM.created?'Creata '+admDay(TM.created):''}${TM.code?(TM.created?' · ':'')+'codice '+esc(TM.code):''}</div></div></div>
      <div class="adm-t" style="margin-top:8px">${tl(TM.players,'Giocatori',TM.linked!=null?TM.linked+' con account':'')}${tl(TM.played,'Giocate',TM.w!=null?`${TM.w}V ${TM.d}N ${TM.l}P`:'')}${tl(TM.requests??'–','Richieste','in attesa')}</div>
      <div class="row" style="margin:6px 0;gap:6px"><button style="flex:1" onclick="adminViewAs('${esc(TM.id)}')">Vedi come la squadra</button><button class="p" style="flex:1" onclick="adminViewAs('${esc(TM.id)}',true)">Modifica la squadra</button></div>${typeof chatOpen==='function'?`<button style="width:100%;margin-bottom:6px" onclick="chatOpen('${esc(TM.id)}','adm')">${ic('chat')} Scrivi ai dirigenti</button>`:''}
      ${TM.tourns&&TM.tourns.length?`<div>${TM.tourns.map(x=>`<span class="adm-pill">${esc(x)}</span>`).join('')}</div>`:''}
      <div class="adm-sec">Profili (${P?P.length:0})</div>
      ${!P?'<p class="mu">Per vedere i profili riesegui su Supabase il file pannello-admin.sql aggiornato.</p>'
      :P.filter(p=>has(p.nick,p.name,p.email)).map(p=>`<div class="adm-r"${p.email?` role="button" onclick="admGo('users',{user:'${esc(p.email)}'})"`:''}>${crest(p.photo,ic('user'),'sm')}<div class="mid"><b>${esc(p.nick||p.name||'—')}${p.num?' <span class="mu">#'+esc(p.num)+'</span>':''}</b>
        <div class="mu">${admRole(p)}</div><div class="mu">${p.email?esc(p.email):'Nessun account collegato'}</div></div>
        <div class="n">${p.email?'iscritto '+admDay(p.created)+'<br>visto '+admDay(p.lastSeen):''}</div></div>`).join('')||'<p class="mu">Nessun profilo.</p>'}
      ${TM.recent?`<div class="adm-sec">Ultime partite</div>${TM.recent.map(m=>`<div class="adm-r"><div class="mid"><b>${esc(m.inh?'Partitella':m.opp||'')}</b><div class="mu">${admDay(m.date)} · ${m.inh?'Tra di noi':m.tourn?esc(m.tourn):'Amichevole'}</div></div><div class="n">${admScore(m)}</div></div>`).join('')||'<p class="mu">Nessuna partita.</p>'}`:''}
      ${admDelBox(TM)}`}}
  else if(D&&ADM.tab==='teams'){search=true;const L=TS.filter(t=>has(t.name,t.owner,t.ownerEmail));
    list=L.map(t=>`<div class="adm-r" role="button" onclick="admGo('teams',{team:'${esc(t.id)}'})">${admCrest(t.logo,t.name)}<div class="mid"><b>${esc(t.name||'Senza nome')}${admNew(t.created)}</b>
      <div class="mu">${esc(t.owner||'')}${t.ownerEmail?' · '+esc(t.ownerEmail):''}</div>
      <div class="mu">${t.created?'Creata '+admDay(t.created)+' · ':''}${t.last?'ultima partita '+admDay(t.last):'nessuna partita giocata'}</div></div>
      <div class="n"><b>${t.players}</b> gioc.<br>${t.played}/${t.matches} part.</div>${ic('chev')}</div>`).join('')||'<p class="mu">Nessuna squadra.</p>'}
  else if(D&&ADM.tab==='opp'){search=true;const O=D.opps;
    if(!O)list='<p class="mu">Per gestire i loghi degli avversari riesegui su Supabase il file pannello-admin.sql aggiornato.</p>';
    else{const senza=O.filter(o=>!o.logo).length,L=O.filter(o=>(ADM.oall||!o.logo)&&has(o.opp,o.team));
    list=`<p class="mu" style="margin:0 0 6px">Avversari scritti a mano dalle squadre nelle loro partite. Il logo che metti qui compare anche a loro.</p>
      <div class="seg" style="margin-bottom:4px"><button class="${ADM.oall?'':'on'}" onclick="ADM.oall=false;adminDraw()">Senza logo (${senza})</button><button class="${ADM.oall?'on':''}" onclick="ADM.oall=true;adminDraw()">Tutti (${O.length})</button></div>
      <input type="file" accept="image/*" id="admf" style="display:none" onchange="admOppFile(this)">`+
      (L.map((o,i)=>{const k=O.indexOf(o),bz=ADM.busy===String(k);return`<div class="adm-r">${crest(o.logo,typeof teamIni==='function'?teamIni(o.opp||''):ic('ball'),'sm')}<div class="mid" role="button" style="cursor:pointer" onclick="admGo('teams',{team:'${esc(o.tid)}'})"><b>${esc(o.opp)}</b>
        <div class="mu">inserito da ${esc(o.team||'')}${o.linked?' · squadra registrata':''}</div><div class="mu">${admOppInfo(o)}</div></div>
        <button class="s${o.logo?'':' p'}" ${bz?'disabled':''} onclick="admOppPick(${k})">${bz?'Carico…':o.logo?'Cambia':'Metti logo'}</button></div>`}).join('')||`<p class="mu">${ADM.oall?'Nessun avversario.':'Tutti gli avversari hanno un logo.'}</p>`)}}
  else if(D&&ADM.tab==='users'&&ADM.user){const u=US.find(x=>x.email===ADM.user);
    list=`<div class="adm-r" role="button" style="border:0" onclick="admGo('users')">${ic('back')}<b style="flex:1">Tutti gli iscritti</b></div>`+(!u?'<p class="mu">Iscritto non trovato.</p>':
      `<div class="adm-r"><div class="adm-ico">${ic('user')}</div><div class="mid"><b>${esc(u.nick||u.name||u.email||'')}</b>${u.name&&u.nick?`<div class="mu">${esc(u.name)}</div>`:''}<div class="mu">${esc(u.email||'')}</div></div></div>
      <div class="adm-t" style="margin-top:8px">${tl(admDay(u.created),'Iscritto')}${tl(admDay(u.lastSeen),'Ultimo accesso')}${tl(u.confirmed===false?'No':u.confirmed?'Sì':'–','Email confermata')}</div>
      <div class="adm-sec">Squadre</div>
      ${(u.memberships||[]).map(m=>`<div class="adm-r" role="button" onclick="admGo('teams',{team:'${esc(m.tid)}'})">${admCrest(m.logo,m.team)}<div class="mid"><b>${esc(m.team||'')}</b><div class="mu">${admRole(m)}${m.nick?' · '+esc(m.nick):''}</div></div>${ic('chev')}</div>`).join('')
        ||(u.teams||[]).map(n=>`<div class="adm-r"><div class="mid"><b>${esc(n)}</b></div></div>`).join('')
        ||`<p class="mu">${u.role==='tifoso'?'Profilo tifoso: segue squadre ma non ne fa parte.':'Non fa parte di nessuna squadra.'}</p>`}`)}
  else if(D&&ADM.tab==='users'){search=true;const L=US.filter(u=>has(u.email,u.nick,u.name,...(u.teams||[])));
    list=L.map(u=>`<div class="adm-r" role="button" onclick="admGo('users',{user:'${esc(u.email||'')}'})"><div class="mid"><b>${esc(u.nick||u.name||u.email||'—')}${admNew(u.created)}</b>
      ${u.nick||u.name?`<div class="mu">${esc(u.email||'')}</div>`:''}
      <div class="mu">${(u.teams||[]).length?esc(u.teams.join(', ')):(u.role==='tifoso'?'Tifoso':'Nessuna squadra')}</div></div>
      <div class="n">iscritto ${admDay(u.created)}<br>visto ${admDay(u.lastSeen)}</div></div>`).join('')||'<p class="mu">Nessun iscritto.</p>'}
  const tb=(k,n)=>`<button class="${ADM.tab===k?'on':''}" onclick="admGo('${k}')">${n}</button>`;
  c.innerHTML=`<div class="adm-h"><h2>Amministratore</h2>${typeof chatAdmBtn==='function'?chatAdmBtn():''}<button class="ib" onclick="ADM.data=null;adminOpen()" aria-label="Aggiorna">↻</button><button class="ib" onclick="closeSheet()" aria-label="Chiudi">✕</button></div>
    ${ADM.err?`<p class="err">${esc(ADM.err)}</p>`:''}
    ${!D&&!ADM.err?'<p class="mu">Carico i dati…</p>':''}
    ${D?`<div class="seg">${tb('home','Riepilogo')}${tb('teams','Squadre')}${tb('users','Iscritti')}${tb('opp','Avversari')}${tb('act','Attività')}</div>
    ${search?`<input id="admq" placeholder="Cerca nome, email o squadra" value="${esc(ADM.q)}" oninput="ADM.q=this.value;adminList()" style="margin-top:8px">`:''}
    <div class="adm-l" id="adml">${list}</div>`:''}`}
// La ricerca ridisegna solo la lista, così la tastiera non si chiude
function adminList(){const s=document.getElementById('admq'),pos=s&&s.selectionStart;adminDraw();const n=document.getElementById('admq');if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}}}

// Elimina squadra: la conferma si apre in fondo alla scheda e chiede di riscrivere il nome (o il codice, se la squadra non ha nome).
const admDelKey=t=>String(t.name||'').trim()||String(t.code||'').trim();
function admDelBox(t){
  if(!ADM.del)return`<button class="d" style="width:100%;margin-top:20px" onclick="ADM.del=true;adminDraw();document.getElementById('admdel').scrollIntoView({block:'end'})">Elimina squadra</button>`;
  const n=(t.people||[]).filter(p=>p.email).length,m=t.matches||0;
  return`<div class="card" id="admdel" style="margin-top:20px"><b>Eliminare «${esc(admDelKey(t))}»${t.code?' (codice '+esc(t.code)+')':''}?</b>
    <p class="mu" style="white-space:normal">Spariscono per sempre ${t.members??0} profili in rosa${n?` (${n} con account)`:''}, ${m} partit${m===1?'a':'e'}, statistiche, richieste e messaggi con te. La squadra esce anche dai tornei condivisi. Gli account delle persone restano. Non si può annullare.</p>
    <label for="admdn">Per confermare scrivi: ${esc(admDelKey(t))}</label><input id="admdn" autocomplete="off" oninput="admDelType()">
    <div class="err" id="admde"></div><div class="row" style="margin-top:12px"><button class="d" id="admdb" disabled onclick="admDelete()">Elimina per sempre</button><button onclick="ADM.del=false;adminDraw()">Annulla</button></div></div>`}
function admDelType(){const t=(ADM.data.teams||[]).find(x=>x.id===ADM.team),v=document.getElementById('admdn').value.trim().toLowerCase();
  document.getElementById('admdb').disabled=!t||!v||v!==admDelKey(t).toLowerCase()}
async function admDelete(){const t=(ADM.data.teams||[]).find(x=>x.id===ADM.team),b=document.getElementById('admdb'),i=document.getElementById('admdn');
  if(!t||!b||b.disabled)return;b.disabled=true;b.textContent='Elimino…';
  let err=null;try{const r=await sb.rpc('admin_delete_team',{p_tid:t.id,p_name:i.value});err=r.error}catch(e){err=e}
  if(err){const m=err.code==='PGRST202'?'Riesegui su Supabase il file pannello-admin.sql aggiornato.':'Squadra non eliminata: '+(err.message||'errore'),e=document.getElementById('admde');
    if(e){e.textContent=m;b.textContent='Elimina per sempre';b.disabled=false}else toast(m);return}
  toast('Squadra eliminata',true);
  if(ADM.team===t.id)admGo('teams');
  if(document.getElementById('admc'))adminOpen()}

// Logo avversario: si sceglie l'immagine, si carica nello spazio file e il database la mette nelle partite di quella squadra
let admOppK=-1;
function admOppPick(k){admOppK=k;const f=document.getElementById('admf');if(f){f.value='';f.click()}}
function admOppFile(inp){const f=inp.files&&inp.files[0],o=ADM.data&&ADM.data.opps&&ADM.data.opps[admOppK];if(!f||!o)return;
  ADM.busy=String(admOppK);adminDraw();
  readLogo(f,async d=>{try{const u=await sbUpload(d,'avversari');if(!/^https:\/\//.test(u||''))throw new Error('caricamento immagine non riuscito');
      const r=await sb.rpc('admin_set_opp_logo',{p_tid:o.tid,p_opp:o.opp,p_logo:u});if(r.error)throw r.error;
      ADM.data.opps.forEach(x=>{if(String(x.opp).trim().toLowerCase()===String(o.opp).trim().toLowerCase()&&(x===o||!x.logo))x.logo=u});
      toast('Logo messo: '+r.data+' partit'+(r.data==1?'a':'e')+' aggiornat'+(r.data==1?'a':'e')+'.')}
    catch(e){toast('Logo non salvato: '+((e&&e.message)||e))}
    ADM.busy='';adminDraw()})}

// Quante partite contro quell'avversario sono state chiuse: una partita creata ma mai chiusa non conta come giocata
function admOppInfo(o){const T=(ADM.data.teams||[]).find(t=>t.id===o.tid),k=String(o.opp||'').trim().toLowerCase(),
  R=((T&&T.recent)||[]).filter(m=>String(m.opp||'').trim().toLowerCase()===k),g=R.filter(m=>m.played).length,today=new Date().toISOString().slice(0,10);
  const n=o.n+' partit'+(o.n==1?'a':'e');
  if(!R.length)return n+' · '+admDay(o.last);
  if(!g)return n+' · '+(o.last&&o.last<today?'del '+admDay(o.last)+', mai chiusa':'in programma '+admDay(o.last));
  return n+(g<R.length?' ('+g+' giocat'+(g==1?'a':'e')+')':'')+' · ultima '+admDay(o.last)}

// "Vedi come la squadra": carica i dati della squadra e mostra l'app come la vede il suo dirigente.
// Sola lettura: nessun salvataggio parte (database finto e chiamate bloccate) e i dati non finiscono nella copia locale.
async function adminViewAs(tid,edit){let d;
  try{const r=await sb.rpc('admin_team_docs',{p_tid:tid});if(r.error)throw r.error;d=r.data}
  catch(e){toast(/admin_team_docs|function/i.test((e&&e.message)||'')?'Riesegui su Supabase il file pannello-admin.sql aggiornato.':'Non riesco a caricare la squadra: '+((e&&e.message)||e));return}
  if(!d||!d.team){toast('Squadra non trovata.');return}
  if(S.fan||S.stash)return;closeSheet();
  S.stash={teams:S.teams,members:S.members,matches:S.matches,reqs:S.reqs,tid:S.tid,tab:S.tab,mid:S.mid,pd:S.pd,flt:S.flt,mf:S.mf,db:S.db,cs:S.cs,rq:S.rq,rf:S.rf,season:S.season,edit:S.edit};
  const M=(d.members||[]).map(m=>({...m})),t=d.team,
    me=M.find(m=>m.uid&&m.uid===t.owner)||M.find(m=>m.role==='dirigente'&&m.uid)||M.find(m=>m.captain)||M.find(m=>m.role==='dirigente')||M[0];
  const orig={};M.forEach(m=>{if(m.uid===S.uid&&m!==me){orig[m.id]=m.uid;m.uid='altro'}});
  if(me){orig[me.id]=me.uid??null;me.uid=S.uid}
  S.adm={tid,name:t.name,rpc:sb.rpc,edit:!!edit,orig};
  const no=()=>Promise.resolve();
  S.db=edit?(typeof fluidDb==='function'?fluidDb(admDb(tid)):admDb(tid)):{doc:()=>({set:no,update:no,delete:no,onSnapshot:()=>()=>{}}),collection:()=>({onSnapshot:()=>()=>{}})};
  // letture sempre permesse; in Modifica anche i tornei condivisi (il database tratta l'amministratore come dirigente)
  const ok=edit?/^(admin_|server_time$|fan_|paired_match$|linked_team_logos$|stour_)/:/^(admin_|server_time$|fan_|paired_match$|linked_team_logos$|stour_get$|stour_find$)/;
  sb.rpc=async(n,a)=>ok.test(n)?S.adm.rpc.call(sb,n,a):{data:null,error:{message:edit?'Questa azione non si può fare dal pannello':'Sola lettura'}};
  S.teams=[t];S.members=M;S.matches=d.matches||[];S.reqs=d.reqs||[];
  if(typeof pevFix==='function')pevFix(S.matches);
  S.tid=tid;S.tab='home';S.mid=null;S.pd=null;S.flt='';S.mf='';S.edit=!!edit;
  const b=document.createElement('div');b.id='admv';if(edit)b.className='ed';b.innerHTML=`<span>${edit?'Modifichi':'Vista di'} ${esc(t.name||'squadra')}${edit?' · le modifiche vanno a loro':(me?' · come '+esc(me.nick||me.name||'dirigente'):'')+' · sola lettura'}</span><button class="p" onclick="adminViewExit()">Esci</button>`;
  document.getElementById('admv')?.remove();document.body.append(b);render()}
function adminViewExit(){const k=S.stash;if(!S.adm||!k)return;sb.rpc=S.adm.rpc;S.adm=null;
  Object.assign(S,k);S.stash=null;document.getElementById('admv')?.remove();render();adminOpen()}

// Database del pannello in modalità Modifica: ogni salvataggio passa da admin_doc_write, che scrive solo dati di quella squadra.
// L'account collegato alla carta usata per guardare l'app resta quello vero della squadra.
function admDb(tid){const MAP={teams:1,members:1,matches:1,requests:1},
  fix=(c,id,d)=>{if(c!=='members'||!d||typeof d!=='object')return d;const o=S.adm&&S.adm.orig||{};
    if('uid' in d&&(d.uid===S.uid||d.uid==='altro'))return{...d,uid:o[id]??null};return d},
  w=async(c,id,op,data)=>{if(!MAP[c])return;const{id:_,...rest}=data||{};
    const r=await S.adm.rpc.call(sb,'admin_doc_write',{p_tid:tid,p_c:c,p_id:id,p_op:op,p_data:op==='delete'?null:fix(c,id,rest)});
    if(r.error){const m=/admin_doc_write|function|schema cache/i.test(r.error.message||'')?'riesegui su Supabase il file pannello-admin.sql aggiornato':(r.error.message||'errore');
      const e=document.querySelector('#admv span');if(e){e.textContent='Non salvato: '+m;e.parentNode.style.borderColor='var(--dg)'}
      setTimeout(()=>toast('Correzione non salvata: '+m),50);throw r.error}
    // niente aggiornamenti in tempo reale in questa modalità: la copia sullo schermo si aggiorna qui
    const K={teams:'teams',members:'members',matches:'matches',requests:'reqs'}[c],L=S[K]||[],i=L.findIndex(x=>x.id===id);
    if(op==='delete')S[K]=L.filter(x=>x.id!==id);
    else if(op==='set'){const n={id,...rest};S[K]=i<0?[...L,n]:L.map((x,j)=>j===i?n:x)}
    else if(i>=0)Object.assign(L[i],rest);else S[K]=[...L,{id,...rest}];
    if(c==='matches'&&typeof pevFix==='function')pevFix(S.matches);
    setTimeout(()=>{try{render()}catch(e){}},0);
    const e=document.querySelector('#admv span');if(e&&/^Non salvato/.test(e.textContent)){e.textContent='Salvato ✓ · modifichi '+(S.adm.name||'');e.parentNode.style.borderColor=''}};
  return{doc:p=>{const[c,id]=String(p).split('/');return{set:d=>w(c,id,'set',d),update:d=>w(c,id,'merge',d),delete:()=>w(c,id,'delete'),onSnapshot:()=>()=>{}}},
    collection:()=>({onSnapshot:()=>()=>{}})}}
