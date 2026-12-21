// ===== Messaggi tra amministratore dell'app e dirigenti (dic 2026) =====
// Una conversazione per squadra tra l'amministratore (app_admins) e chi la gestisce (dirigenti, capitano, fondatore).
// L'amministratore può anche mandare "Novità a tutte le squadre": arrivano nella conversazione di ogni squadra.
// Tutto passa dalle funzioni di supabase/chat-dirigenti.sql (da eseguire a mano): se mancano, qui non compare nulla.
(function(){const st=document.createElement('style');st.textContent=`
.chs .pm{max-height:94vh;height:94vh;display:flex;flex-direction:column;padding-bottom:calc(10px + env(safe-area-inset-bottom,0px))}
#chc{flex:1;min-height:0;display:flex;flex-direction:column}
.ch-h{display:flex;align-items:center;gap:8px;margin-bottom:6px}.ch-h h2{flex:1;margin:0;font-size:19px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ch-l{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;display:flex;flex-direction:column;gap:6px;padding:8px 2px 12px}
.ch-m{max-width:84%;padding:8px 12px 6px;border-radius:16px 16px 16px 5px;background:color-mix(in srgb,var(--tx) 9%,transparent);align-self:flex-start;font-size:15px;line-height:1.38;white-space:pre-wrap;overflow-wrap:anywhere}
.ch-m.me{align-self:flex-end;border-radius:16px 16px 5px 16px;background:var(--ac);color:var(--on)}
.ch-m .w{display:block;font-size:11.5px;font-weight:800;opacity:.75;margin-bottom:2px}
.ch-m .t{display:block;text-align:right;font-size:10.5px;opacity:.6;margin-top:3px}
.ch-m a{color:inherit;text-decoration:underline}
.ch-all{display:inline-block;font-size:10px;font-weight:800;padding:1px 6px;border-radius:99px;background:color-mix(in srgb,var(--tx) 14%,transparent);margin-left:6px}
.ch-m.me .ch-all{background:rgba(0,0,0,.18)}
.ch-day{align-self:center;font-size:11.5px;font-weight:700;color:var(--mu);margin:6px 0 2px}
.ch-f{display:flex;gap:8px;align-items:flex-end;padding-top:8px;border-top:1px solid var(--line,var(--bd))}
.ch-f textarea{flex:1;min-height:42px;max-height:130px;resize:none;margin:0;font:inherit;font-size:16px}
.ch-f button{flex:0 0 auto;height:42px}
.ch-e{color:var(--mu);text-align:center;margin:auto 12px;font-size:14px;line-height:1.45}
.ch-n{display:inline-grid;place-items:center;min-width:19px;height:19px;padding:0 5px;border-radius:99px;background:var(--dg,#e5484d);color:#fff;font:800 11px/1 var(--num,inherit);margin-left:6px}
.ch-ban{display:flex;align-items:center;gap:10px;cursor:pointer;border:1px solid var(--ac)}
.ch-ban .mid{flex:1;min-width:0}.ch-ban b{display:block}
.ch-ico{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:var(--ac);color:var(--on);flex:0 0 auto}
`;document.head.append(st)})();
if(typeof IC==='object'&&!IC.chat)IC.chat='<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/>';

const CH={un:{teams:{},admin:0},off:false,tid:null,msgs:[],admin:false,from:'',busy:false,uid:null,last:0};

// --- non letti: all'avvio, quando l'app torna in primo piano e ogni 2 minuti
async function chatPoll(force){if(CH.off||!window.sb||!S||!S.uid||S.adm)return;
  if(!force&&Date.now()-CH.last<20000)return;CH.last=Date.now();
  try{const r=await sb.rpc('chat_unread');if(r.error){if(/chat_unread|function|schema cache/i.test(r.error.message||''))CH.off=true;return}
    const n=r.data||{},o=JSON.stringify(CH.un);CH.un={teams:n.teams||{},admin:n.admin||0};
    if(JSON.stringify(CH.un)!==o){try{render()}catch(e){}chatAdmBadge()}}catch(e){}}
setInterval(()=>{if(S&&S.uid&&CH.uid!==S.uid){CH.uid=S.uid;CH.off=false;chatPoll(true)}},1500);
setInterval(()=>{if(document.visibilityState==='visible')chatPoll()},120000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')chatPoll()});

const chatN=tid=>(CH.un.teams&&CH.un.teams[tid])||0;
const chatCan=()=>!CH.off&&!S.adm&&!S.fan&&typeof canManage==='function'&&canManage();

// Pulsante nel Profilo della squadra (solo per chi la gestisce)
function chatBtn(){if(!S.tid||!chatCan())return'';const n=chatN(S.tid);
  return`<button onclick="chatOpen(S.tid)">${ic('chat')} Messaggi con Rosa 360${n?`<span class="ch-n">${n}</span>`:''}</button>`}

// Pallino sul tasto Profilo e avviso in Home quando c'è un messaggio nuovo
if(typeof profBtn==='function'){const _pb=profBtn;profBtn=function(t){let h=_pb(t);
  if(t&&chatCan()&&chatN(t.id)&&!/class="dot"/.test(h))h=h.replace(/<\/button>$/,'<i class="dot" style="top:4px;left:auto;right:4px"></i></button>');return h}}
if(typeof homeTab==='function'){const _ht=homeTab;homeTab=function(t){const h=_ht.apply(this,arguments),n=t&&chatCan()?chatN(t.id):0;
  return n?`<div class="card ch-ban" onclick="chatOpen('${esc(t.id)}')"><span class="ch-ico">${ic('chat')}</span><div class="mid"><b>${n===1?'Nuovo messaggio':n+' nuovi messaggi'} da Rosa 360</b><div class="mu">Tocca per leggere e rispondere</div></div>${ic('chev')}</div>`+h:h}}

// --- conversazione
function chatTime(s){const d=new Date(s);if(isNaN(d))return'';return d.toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'})}
function chatDay(s){const d=new Date(s);if(isNaN(d))return'';const t=new Date(),y=new Date(t-864e5),k=x=>x.toDateString();
  if(k(d)===k(t))return'Oggi';if(k(d)===k(y))return'Ieri';
  return d.toLocaleDateString('it-IT',{weekday:'short',day:'numeric',month:'long',year:d.getFullYear()===t.getFullYear()?undefined:'numeric'})}
function chatText(s){return esc(s||'').replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/g,'<a href="$1" target="_blank" rel="noopener">$1</a>')}

async function chatOpen(tid,from){if(!tid)return;CH.tid=tid;CH.from=from||'';CH.msgs=null;CH.err='';CH.name='';
  const w=sheet('<div id="chc"></div>');w.classList.add('chs');chatDraw();await chatLoad(true);
  const f=document.getElementById('cht');if(f&&!from&&!matchMedia('(pointer:coarse)').matches)f.focus()}
async function chatLoad(scroll){const tid=CH.tid;if(!tid)return;
  try{const r=await sb.rpc('chat_get',{p_tid:tid});if(r.error)throw r.error;if(CH.tid!==tid)return;
    const d=r.data||{},nw=JSON.stringify(d.msgs||[]),ch=nw!==JSON.stringify(CH.msgs||[]);
    CH.msgs=d.msgs||[];CH.admin=!!d.admin;CH.name=tid==='*'?'Novità a tutte le squadre':(d.team||'Squadra');CH.err='';
    if(CH.un.teams&&CH.un.teams[tid]){delete CH.un.teams[tid];try{render()}catch(e){}}
    if(ch||scroll)chatDraw(scroll||ch)}
  catch(e){CH.err=/chat_get|function|schema cache/i.test((e&&e.message)||'')?'I messaggi non sono ancora attivi: va eseguito su Supabase il file chat-dirigenti.sql.'
    :/autorizzat/i.test((e&&e.message)||'')?'Solo i dirigenti della squadra possono vedere questi messaggi.':'Non riesco a caricare i messaggi: '+((e&&e.message)||e);if(CH.msgs===null)CH.msgs=[];chatDraw()}
  clearTimeout(CH.t);CH.t=setTimeout(()=>{if(document.getElementById('chc')&&CH.tid===tid&&document.visibilityState==='visible')chatLoad();else if(document.getElementById('chc')&&CH.tid===tid)CH.t=setTimeout(()=>chatLoad(),5000)},12000)}
function chatDraw(scroll){const c=document.getElementById('chc');if(!c)return;
  const L=c.querySelector('.ch-l'),atEnd=!L||L.scrollHeight-L.scrollTop-L.clientHeight<40,ta=document.getElementById('cht'),draft=ta?ta.value:'',foc=document.activeElement===ta;
  const M=CH.msgs;let day='',body='';
  if(M===null)body='<p class="ch-e">Carico i messaggi…</p>';
  else if(!M.length&&!CH.err)body=`<p class="ch-e">${CH.tid==='*'?'Scrivi qui le novità dell’app: arrivano ai dirigenti di tutte le squadre, nella loro conversazione.'
    :CH.admin?'Nessun messaggio con questa squadra. Scrivi qui: lo leggeranno i suoi dirigenti nel Profilo della squadra.'
    :'Qui puoi scrivere all’amministratore di Rosa 360: domande sull’app, problemi, idee. Ti risponderà qui, e qui arrivano anche le novità sulle funzioni.'}</p>`;
  else body=M.map(m=>{const d=chatDay(m.at),h=d!==day?`<div class="ch-day">${d}</div>`:'';day=d;
    const me=m.mine||(CH.admin&&m.admin),who=me?'':(m.admin?'Rosa 360':m.who||'Dirigente');
    return h+`<div class="ch-m${me?' me':''}">${who||m.all&&CH.tid!=='*'?`<span class="w">${esc(who)}${m.all&&CH.tid!=='*'?'<span class="ch-all">A TUTTE LE SQUADRE</span>':''}</span>`:''}${chatText(m.body)}<span class="t">${chatTime(m.at)}</span></div>`}).join('');
  const back=CH.from==='adm'?`<button class="ib" onclick="chatAdminOpen()" aria-label="Indietro">${ic('back')}</button>`:'';
  c.innerHTML=`<div class="ch-h">${back}<h2>${esc(CH.name||(CH.tid==='*'?'Novità a tutte le squadre':'Messaggi'))}</h2><button class="ib" onclick="closeSheet()" aria-label="Chiudi">✕</button></div>
    ${CH.admin||CH.tid==='*'?'':'<div class="mu" style="font-size:12.5px">Con l’amministratore di Rosa 360 · la vedono i dirigenti della squadra</div>'}
    ${CH.tid==='*'?'<div class="mu" style="font-size:12.5px">Ogni messaggio arriva ai dirigenti di tutte le squadre</div>':CH.admin?'<div class="mu" style="font-size:12.5px">La vedono i dirigenti, il capitano e il fondatore della squadra</div>':''}
    ${CH.err?`<p class="err">${esc(CH.err)}</p>`:''}
    <div class="ch-l" id="chl">${body}</div>
    <div class="ch-f"><textarea id="cht" rows="1" maxlength="2000" placeholder="${CH.tid==='*'?'Novità per tutte le squadre…':'Scrivi un messaggio…'}" oninput="this.style.height='auto';this.style.height=Math.min(this.scrollHeight,130)+'px'"></textarea><button class="p" onclick="chatSend()"${CH.busy?' disabled':''}>Invia</button></div>`;
  const n=document.getElementById('cht');if(n){n.value=draft;if(draft){n.style.height='auto';n.style.height=Math.min(n.scrollHeight,130)+'px'}if(foc)n.focus()}
  const l=document.getElementById('chl');if(l&&(scroll||atEnd))l.scrollTop=l.scrollHeight}
async function chatSend(){const ta=document.getElementById('cht'),t=ta&&ta.value.trim();if(!t||CH.busy)return;
  // novità a tutte le squadre: il primo tocco chiede conferma sul pulsante stesso
  if(CH.tid==='*'&&!CH.ok){CH.ok=true;const b=document.querySelector('.ch-f button');if(b)b.textContent='Invia a tutte?';setTimeout(()=>{CH.ok=false;const x=document.querySelector('.ch-f button');if(x&&x.textContent!=='Invia')x.textContent='Invia'},4000);return}
  CH.ok=false;CH.busy=true;const tid=CH.tid;
  try{const r=await sb.rpc('chat_send',{p_tid:tid,p_body:t});if(r.error)throw r.error;ta.value='';ta.style.height='';
    CH.busy=false;await chatLoad(true)}
  catch(e){CH.busy=false;toast('Messaggio non inviato: '+(/function|schema cache/i.test((e&&e.message)||'')?'va eseguito su Supabase chat-dirigenti.sql':((e&&e.message)||'errore')));chatDraw()}}

// --- pannello amministratore: elenco conversazioni
function chatAdmBadge(){const b=document.getElementById('admchb');if(b)b.innerHTML=CH.un.admin?`<span class="ch-n" style="margin:0">${CH.un.admin}</span>`:''}
function chatAdmBtn(){return CH.off?'':`<button class="s" onclick="chatAdminOpen()" style="display:inline-flex;align-items:center;gap:6px">${ic('chat')} Messaggi<span id="admchb">${CH.un.admin?`<span class="ch-n" style="margin:0">${CH.un.admin}</span>`:''}</span></button>`}
async function chatAdminOpen(){CH.tid=null;clearTimeout(CH.t);
  let w=document.getElementById('sheet');if(!w||!document.getElementById('chc')){w=sheet('<div id="chc"></div>');w.classList.add('chs')}
  const c=document.getElementById('chc');const head=`<div class="ch-h"><button class="ib" onclick="adminOpen()" aria-label="Indietro">${ic('back')}</button><h2>Messaggi</h2><button class="ib" onclick="closeSheet()" aria-label="Chiudi">✕</button></div>`;
  c.innerHTML=head+'<p class="mu">Carico…</p>';let L=[];
  try{const r=await sb.rpc('chat_admin_list');if(r.error)throw r.error;L=r.data||[]}
  catch(e){c.innerHTML=head+`<p class="err">${/chat_admin_list|function|schema cache/i.test((e&&e.message)||'')?'Va eseguito su Supabase il file chat-dirigenti.sql.':esc((e&&e.message)||'Errore')}</p>`;return}
  const all=L.find(x=>x.tid==='*'),rest=L.filter(x=>x.tid!=='*');
  const row=(x,ico)=>`<div class="adm-r" role="button" onclick="chatOpen('${esc(x.tid)}','adm')">${ico}<div class="mid"><b>${esc(x.name||'Squadra')}</b><div class="mu">${x.last?(x.lastAdmin?'Tu: ':'')+esc(x.last):'Nessun messaggio'}</div></div><div class="n">${x.at?chatDay(x.at).replace(/^(Oggi|Ieri)$/,s=>s==='Oggi'?chatTime(x.at):s):''}${x.unread?`<br><span class="ch-n" style="margin:4px 0 0">${x.unread}</span>`:''}</div></div>`;
  c.innerHTML=head+`<div class="mu" style="font-size:12.5px;margin-bottom:6px">Per scrivere a una squadra nuova: Squadre → tocca la squadra → Scrivi ai dirigenti.</div>
    <div class="adm-l" style="flex:1;min-height:0;overflow-y:auto">${row(all||{tid:'*',name:'Novità a tutte le squadre'},`<span class="ch-ico">${ic('bell')}</span>`)}
    ${rest.map(x=>row(x,typeof admCrest==='function'?admCrest(x.logo,x.name):`<span class="ch-ico">${ic('chat')}</span>`)).join('')||'<p class="mu" style="margin-top:12px">Ancora nessuna conversazione con le squadre.</p>'}</div>`;
  chatPoll(true)}

// Notifica toccata: l'app si apre con ?chat=<squadra> e mostra subito la conversazione
(function(){let tid=null;try{tid=new URLSearchParams(location.search).get('chat')}catch(e){}if(!tid)return;
  try{const u=new URL(location.href);u.searchParams.delete('chat');history.replaceState(history.state,'',u.pathname+u.search+u.hash)}catch(e){}
  let n=0;const t=setInterval(()=>{n++;if(n>60){clearInterval(t);return}
    if(!window.S||!S.uid||!S.db||!S.profile||document.getElementById('sheet'))return;
    if(typeof adminCheck==='function')adminCheck();
    const mine=(S.members||[]).some(m=>m.tid===tid&&m.uid===S.uid);
    if(!mine&&!S.isAdmin&&n<30)return;   // aspetta i dati della squadra o il controllo amministratore
    clearInterval(t);
    if(mine&&S.tid!==tid&&typeof openTeam==='function')openTeam(tid);
    chatOpen(tid,!mine&&S.isAdmin?'adm':'')},500)})();
