const matchDetail=x=>({location:x.location||'',time:x.time||'',field:x.field||''});
// Luogo + numero del campo (facoltativo) per le righe di testo
// Giornata o fase della partita (campi ph, dn, phx): "G" = giornata con numero; le altre sono fasi finali, con un dettaglio facoltativo (es. Gold).
const PHASES={G:'Giornata',S:'Sedicesimi',O:'Ottavi',Q:'Quarti',F2:'Semifinale',F:'Finale',A:'Altra fase'};
const matchPhase=x=>{const p=x&&x.ph;if(!PHASES[p])return'';if(p==='G')return [x.dn?'Giornata '+x.dn:'',x.phx||''].filter(Boolean).join(' · ');return (p==='A'?'':PHASES[p]+(x.phx?' ':''))+(x.phx||(p==='A'?PHASES.A:''))};
// etichetta del tipo di partita (partitella tra di noi = due squadre interne A e B, senza avversario)
const kindLbl=x=>x.tourn||(x&&x.inh?'Partitella tra di noi':'Amichevole');
const matchComp=x=>[kindLbl(x),matchPhase(x)].filter(Boolean).join(' · ');
function phaseFields(pre,x,dis){const p=PHASES[x&&x.ph]?x.ph:'',d=dis?'disabled':'';
  return `<div class="row"><div><label for="${pre}ph">Giornata / fase</label><select id="${pre}ph" ${d} onchange="phaseSync('${pre}')"><option value="">Nessuna</option>${Object.keys(PHASES).map(k=>`<option value="${k}" ${p===k?'selected':''}>${PHASES[k]}</option>`).join('')}</select></div>
  <div id="${pre}pdw" style="display:${p==='G'?'block':'none'}"><label for="${pre}dn">Numero giornata</label><input id="${pre}dn" type="number" min="1" max="99" inputmode="numeric" value="${esc((x&&x.dn)||'')}" ${d}></div>
  <div id="${pre}tpw" style="display:${TPH_OK(p)?'block':'none'}">${tphField(pre,x&&x.tourn,x&&x.tph,d)}</div>
  <div id="${pre}pxw" style="display:${p?'block':'none'}"><label for="${pre}px">Dettaglio (facoltativo)</label><input id="${pre}px" maxlength="30" placeholder="es. Gold, Play Out" value="${esc((x&&x.phx)||'')}" ${d}></div></div>`}
// Tipo di partita: Amichevole oppure Torneo / campionato. Con Amichevole spariscono torneo e fase (pre = 'm' nuova partita, 'e' modifica).
function kindSeg(pre,fr,inh,sz){sz=sizeOk(sz)||teamSize(S.teams.find(t=>t.id===S.tid));const b=(on,attr,click,n)=>`<button type="button" role="radio" aria-checked="${on}" class="${on?'on':''}" onclick="${click}">${n}</button>`;
  return `<label>Tipo di partita</label><div class="seg kseg" id="${pre}ks" role="radiogroup">${b(!!fr,0,`kindSet('${pre}',1)`,'Amichevole')}${b(!fr,0,`kindSet('${pre}',0)`,'Torneo / campionato')}</div>
  <div id="${pre}fw" data-inh="${inh?1:0}"${fr?'':' hidden'}><div class="seg kseg" id="${pre}vs" role="radiogroup">${b(!inh,0,`vsSet('${pre}',0)`,'Contro un’altra squadra')}${b(!!inh,0,`vsSet('${pre}',1)`,'Tra di noi')}</div><div class="oppf"${SPORT==='pallanuoto'?' hidden':''}><label for="${pre}sz">Si gioca a</label><select id="${pre}sz" onchange="if('${pre}'==='e'&&typeof markDirty==='function')markDirty()">${SIZES.map(n=>`<option value="${n}"${n===sz?' selected':''}>${n} giocatori</option>`).join('')}</select></div></div>`}
function kindSize(pre){const e=document.getElementById(pre+'sz');return sizeOk(e&&e.value)||teamSize(S.teams.find(t=>t.id===S.tid))}
// sotto il nome del torneo: il formato che ne deriva
function szHint(pre,name){const e=document.getElementById(pre+'szh');if(!e)return;const s=tournSize(S.tid,name);e.textContent=s?sizeLbl(s)+', come deciso nel torneo.':name.trim()?sizeLbl(teamSize(S.teams.find(t=>t.id===S.tid)))+' (formato abituale della squadra).':''}
function segOn(id,i){document.querySelectorAll('#'+id+' button').forEach((b,k)=>{b.classList.toggle('on',k===i);b.setAttribute('aria-checked',k===i)})}
function kindSet(pre,f){const w=document.getElementById(pre+'kw'),fw=document.getElementById(pre+'fw');if(!w)return;w.hidden=!!f;if(fw)fw.hidden=!f;segOn(pre+'ks',f?0:1);oppVis(pre);
  if(!f){const t=w.querySelector('input');if(t&&!t.value)setTimeout(()=>t.focus(),50)}if(pre==='e'&&typeof markDirty==='function')markDirty()}
// amichevole tra di noi (partitella): niente avversario, i presenti si dividono in squadra A e B
function vsSet(pre,i){const fw=document.getElementById(pre+'fw');if(!fw)return;fw.dataset.inh=i?1:0;segOn(pre+'vs',i);oppVis(pre);if(pre==='e'&&typeof markDirty==='function')markDirty()}
function kindFriendly(pre){const w=document.getElementById(pre+'kw');return !!(w&&w.hidden)}
function kindInh(pre){const fw=document.getElementById(pre+'fw');return kindFriendly(pre)&&!!fw&&fw.dataset.inh==='1'}
function oppVis(pre){const h=kindInh(pre);document.querySelectorAll((pre==='m'?'#nmcard':'#edet')+' .oppf').forEach(e=>e.style.display=h?'none':'')}
// squadre della partitella: x.side = {idGiocatore:'a'|'b'}
function sideSet(btn,s){const r=btn.closest('.sdr');if(!r)return;r.dataset.s=s;r.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.s===s));if(typeof markDirty==='function')markDirty()}
function sideRead(){const o={};document.querySelectorAll('.sdr[data-s]').forEach(r=>{if(r.dataset.s==='a'||r.dataset.s==='b')o[r.dataset.id]=r.dataset.s});return o}
const isInh=x=>!!(x&&x.inh&&!x.tourn);
// partitelle: le due squadre sono i Chiari e gli Scuri, con una casacca chiara e una scura al posto del logo
const SDN={a:'Chiari',b:'Scuri'};
// partitelle: lato del giocatore che guarda ('a'/'b' o '') e risultato visto dalla sua squadra ('v'/'p'/'n')
const mySd=x=>{const m=typeof myMember==='function'&&myMember();return m&&(x.present||[]).includes(m.id)?((x.side||{})[m.id]||''):''};
const inhRes=x=>{const s=mySd(x),a=+x.gf||0,b=+x.ga||0;if((s!=='a'&&s!=='b')||a===b)return 'n';return (s==='a')===(a>b)?'v':'p'};
const inhTag=x=>{const s=mySd(x);return s?(s==='b'?'eri negli ':'eri nei ')+SDN[s]:''};
const shirt=(s,cls)=>`<span class="${cls||''} shirt sh-${s}" aria-label="${SDN[s]}"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 6l-14 7-6 15 10 4 3-6v34h34V26l3 6 10-4-6-15-14-7c-1 5-5 8-10 8s-9-3-10-8z" stroke-width="3" stroke-linejoin="round"/></svg></span>`;
// ---------- Cronaca semplice delle partitelle (niente timer né diretta) ----------
// Ogni gol: squadra (a/b), marcatore e assist facoltativo. Si salva subito in x.pev e aggiorna gol, assist e risultato.
function pcrSideOf(x,id){return (x.side||{})[id]||''}
function pcrPlayers(x,s){const ps=(x.present||[]).map(i=>mbr(x,i)).filter(m=>m&&m.role==='giocatore'),mine=ps.filter(m=>pcrSideOf(x,m.id)===s);return mine.length?mine:ps.filter(m=>!pcrSideOf(x,m.id))}
function pcrHtml(x,mgr){if(mgr&&pevDirty.has(x.id)){pevDirty.delete(x.id);S.db.doc('matches/'+x.id).update({stats:x.stats,gf:x.gf,ga:x.ga}).catch(()=>pevDirty.add(x.id))}   // chi ha i poteri salva la correzione una volta
  const ev=x.pev||[],nm=id=>{const m=mbr(x,id);return m?esc(m.nick):'?'};
  const cell=(e,i)=>`${e.og?`<div class="lvn"><span>${ic('og')}</span><span><b>Autogol</b> ${nm(e.og)}</span></div>`:`<div class="lvn"><span>${ic('ball')}</span><span><b>${e.p?nm(e.p):'Gol'}</b></span></div>${e.a?`<div class="lvn as"><span>${ic('assist')}</span><span>${nm(e.a)}</span></div>`:''}`}${mgr?`<button class="s pcrx" onclick="event.stopPropagation();pcrDel('${x.id}',${i})" aria-label="Elimina gol">×</button>`:''}`;
  const rows=ev.map((e,i)=>`<li class="lve${mgr?' pcre':''}"${mgr?` role="button" tabindex="0" aria-label="Modifica questo gol" onclick="pcrGoal('${x.id}','${e.s}',${i})"`:''}><div class="lvc l">${e.s==='a'?cell(e,i):''}</div><span class="lvm">•</span><div class="lvc r">${e.s==='b'?cell(e,i):''}</div></li>`).reverse().join('');
  const btns=mgr?((x.present||[]).length?`<div class="lvact lvbig"><button class="p" onclick="pcrGoal('${x.id}','a')">${ic('plus')} Gol Chiari</button><button class="p" onclick="pcrGoal('${x.id}','b')">${ic('plus')} Gol Scuri</button></div>`:'<p class="mu">Segna prima i presenti nella scheda Info, dividili in Chiari e Scuri e salva: poi qui aggiungi i gol con un tocco.</p>'):'';
  return `${btns}<div class="card live lvcr"><b class="hd">Cronaca</b>${ev.length?`${mgr?'<p class="mu" style="margin:6px 0 0;white-space:normal">Tocca un gol per cambiare marcatore, assist o autogol.</p>':''}<div class="lvt"><div class="lvc l">Chiari</div><span class="lvm"></span><div class="lvc r">Scuri</div></div><ol class="lvlog">${rows}</ol>`:'<p class="mu" style="margin:8px 0 0">Ancora nessun gol. Ogni gol si salva subito, non serve premere Salva.</p>'}</div>`}
// i = posizione del gol da modificare nella cronaca (vuoto = nuovo gol)
const pcrI=i=>i===undefined||i===null||i===''?-1:+i;
const pcrAv=m=>`<span class="av">${m.photo?`<img loading="lazy" decoding="async" src="${safeSrc(m.photo)}" alt="">`:esc((m.nick||'?').slice(0,2).toUpperCase())}</span><span class="n">${esc(m.nick)}</span>`;
window.pcrGoal=function(id,s,i){i=pcrI(i);const x=S.matches.find(m=>m.id===id);if(!x)return;const ps=pcrPlayers(x,s);
  const b=m=>`<button onclick="pcrAst('${id}','${s}','${m.id}',${i})">${pcrAv(m)}</button>`;
  sheet(`<h2 style="margin-top:0">${i<0?'Gol':'Modifica il gol'} dei ${SDN[s]}: chi ha segnato?</h2><div class="lvg">${ps.map(b).join('')}</div>
  <button class="s" style="width:100%;margin-top:10px" onclick="pcrSave('${id}','${s}','','',${i})">Non so chi</button>
  <button class="s" style="width:100%;margin-top:8px" onclick="pcrOgPick('${id}','${s}',${i})">${ic('og')} Autogol di uno degli ${SDN[s==='a'?'b':'a']}</button>
  ${i<0?'':`<button class="d" style="width:100%;margin-top:8px" onclick="closeSheet();pcrDel('${id}',${i})">Elimina questo gol</button>`}`)};
window.pcrAst=function(id,s,p,i){i=pcrI(i);const x=S.matches.find(m=>m.id===id);if(!x)return;const ps=pcrPlayers(x,s).filter(m=>m.id!==p);
  const b=m=>`<button onclick="pcrSave('${id}','${s}','${p}','${m.id}',${i})">${pcrAv(m)}</button>`;
  sheet(`<h2 style="margin-top:0">Assist?</h2><div class="lvg">${ps.map(b).join('')}</div><button class="p" style="width:100%;margin-top:10px" onclick="pcrSave('${id}','${s}','${p}','',${i})">Nessun assist</button>`)};
// autogol: il gol va alla squadra s, a sbagliare è un giocatore dell'altra squadra
window.pcrOgPick=function(id,s,i){i=pcrI(i);const x=S.matches.find(m=>m.id===id);if(!x)return;const o=s==='a'?'b':'a',ps=pcrPlayers(x,o);
  const b=m=>`<button onclick="pcrOgSave('${id}','${s}','${m.id}',${i})">${pcrAv(m)}</button>`;
  sheet(`<h2 style="margin-top:0">Autogol: chi degli ${SDN[o]}?</h2><p class="mu" style="margin:-4px 0 10px;white-space:normal">Il gol va ai ${SDN[s]}.</p><div class="lvg">${ps.map(b).join('')}</div><button class="s" style="width:100%;margin-top:10px" onclick="pcrGoal('${id}','${s}',${i})">Indietro</button>`)};
async function pcrWrite(x,pev,stats,gf,ga){const prev={pev:x.pev,stats:x.stats,gf:x.gf,ga:x.ga};Object.assign(x,{pev,stats,gf,ga});render();
  try{await S.db.doc('matches/'+x.id).update({pev,stats,gf,ga})}catch(e){Object.assign(x,prev);render();toast('Gol non salvato: '+(e.message||'errore')+'.')}}
// aggiunge (d=1) o toglie (d=-1) i numeri di un evento della cronaca dalle statistiche dei giocatori
function pcrApply(st,e,d){const inc=(i,k)=>{if(!i)return;const o=st[i]=st[i]||{};o[k]=Math.max(0,(+o[k]||0)+d)};if(e.og)inc(e.og,'og');else{inc(e.p,'g');inc(e.a,'a')}}
// Partitelle: gol, assist e autogol vengono SOLO dalla cronaca. Si ricalcolano da capo (gli altri numeri restano).
function pcrStats(old,pev){const st={};Object.entries(old||{}).forEach(([i,o])=>{st[i]={...o,g:0,a:0,og:0}});(pev||[]).forEach(e=>pcrApply(st,e,1));return st}
const pcrSame=(p,q)=>Object.keys({...p,...q}).every(i=>['g','a','og'].every(k=>(+(p[i]||{})[k]||0)===(+(q[i]||{})[k]||0)));
// all'arrivo dei dati: le partitelle con una cronaca prendono statistiche e risultato dalla cronaca
const pevDirty=new Set();
function pevFix(l){(l||[]).forEach(x=>{if(isInh(x)&&Array.isArray(x.pev)&&x.pev.length){const st=pcrStats(x.stats,x.pev);const ga=x.pev.filter(e=>e.s==='b').length,gf=x.pev.length-ga;if(!pcrSame(st,x.stats||{})||+x.gf!==gf||+x.ga!==ga)pevDirty.add(x.id);x.stats=st;x.gf=x.pev.filter(e=>e.s==='a').length;x.ga=x.pev.filter(e=>e.s==='b').length}})}
// nuovo gol (i<0): si aggiunge e sale il risultato; gol modificato: cambiano solo i nomi, il risultato resta uguale
function pcrPut(id,i,ne){closeSheet();const x=S.matches.find(m=>m.id===id);if(!x)return;const pev=[...(x.pev||[])],old=i>=0?pev[i]:null;if(i>=0&&!old)return;
  if(old){pev[i]={...ne,t:old.t};pcrWrite(x,pev,pcrStats(x.stats,pev),pev.filter(e=>e.s==='a').length,pev.filter(e=>e.s==='b').length);toast('Gol modificato',true)}
  else{pev.push({...ne,t:Date.now()});pcrWrite(x,pev,pcrStats(x.stats,pev),pev.filter(e=>e.s==='a').length,pev.filter(e=>e.s==='b').length)}}
window.pcrSave=function(id,s,p,a,i){pcrPut(id,pcrI(i),{s,p:p||'',a:a||''})};
window.pcrOgSave=function(id,s,o,i){pcrPut(id,pcrI(i),{s,p:'',a:'',og:o})};
window.pcrDel=function(id,i){const x=S.matches.find(m=>m.id===id),e=x&&(x.pev||[])[i];if(!e)return;
  ask({title:'Eliminare questo gol?',msg:'Il risultato e le statistiche si aggiornano da soli.',ok:'Elimina',danger:1,fn:()=>{
    const pev=(x.pev||[]).filter((_,k)=>k!==i);
    pcrWrite(x,pev,pcrStats(x.stats,pev),pev.filter(e=>e.s==='a').length,pev.filter(e=>e.s==='b').length)}})};

// divide i presenti della partitella: 'r' a caso, 'e' equilibrate per overall (a serpentina)
function sideAuto(k){const rows=[...document.querySelectorAll('.sdr[data-id]')];if(!rows.length)return;
  const ov=id=>{const m=(S.members||[]).find(y=>y.id===id);return m&&m.role==='giocatore'&&typeof ovr==='function'?ovr(m):60};
  let l=rows.map(r=>({r,v:ov(r.dataset.id),z:Math.random()}));l.sort(k==='e'?(a,b)=>b.v-a.v||a.z-b.z:(a,b)=>a.z-b.z);
  l.forEach((e,i)=>{const s=k==='e'?([0,3].includes(i%4)?'a':'b'):(i%2?'b':'a');const b=e.r.querySelector('button[data-s="'+s+'"]');if(b)sideSet(b,s)})}
// fase a gironi del torneo (1ª fase, Poule Scudetto…), solo se il torneo ne ha più di una
// la fase a gironi si sceglie con Giornata, Altra fase o nessuna giornata (non per ottavi, quarti, finali…)
const TPH_OK=p=>!p||p==='G'||p==='A';
function tphField(pre,tourn,cur,d){const l=typeof trPhases==='function'?trPhases(tourn):[];
  return `<span id="${pre}tphw">${l.length?`<label for="${pre}tph">Fase del torneo</label><select id="${pre}tph" ${d||''}><option value="">In base alla data</option>${l.map((n,i)=>`<option value="${i}" ${cur!=null&&cur!==''&&+cur===i?'selected':''}>${esc(n)}</option>`).join('')}</select>`:''}</span>`}
const tournInp=pre=>document.getElementById(pre==='m'?'mt':'etr');
function tphSync(pre){const w=document.getElementById(pre+'tphw'),t=tournInp(pre);if(!w||!t)return;const g=document.getElementById(pre+'tph'),cur=g?g.value:'';w.outerHTML=tphField(pre,t.value,cur)}
['change','input'].forEach(ev=>document.addEventListener(ev,e=>{const id=e.target&&e.target.id;if(id==='mt')tphSync('m');else if(id==='etr')tphSync('e')}));
function phaseSync(pre){const p=document.getElementById(pre+'ph').value;document.getElementById(pre+'pdw').style.display=p==='G'?'block':'none';const tw=document.getElementById(pre+'tpw');if(tw)tw.style.display=TPH_OK(p)?'block':'none';document.getElementById(pre+'pxw').style.display=p?'block':'none'}
// Restituisce i campi da salvare, oppure null (con avviso) se manca il numero della giornata.
function phaseRead(pre){const p=(document.getElementById(pre+'ph')||{}).value||'';
  if(p==='G'){const n=parseInt((document.getElementById(pre+'dn')||{}).value,10);if(!(n>=1&&n<=99)){toast('Indica il numero della giornata.');return null}
    const g=document.getElementById(pre+'tph'),gv=g&&g.value!==''?+g.value:'';return{ph:'G',dn:n,phx:String((document.getElementById(pre+'px')||{}).value||'').trim(),tph:gv}}
  const g=document.getElementById(pre+'tph'),gv=TPH_OK(p)&&g&&g.value!==''?+g.value:'';
  return{ph:p,dn:0,tph:gv,phx:p?String((document.getElementById(pre+'px')||{}).value||'').trim():''}}
const tourNames=extra=>[...new Set([...(typeof trNames==='function'?trNames():[]),...extra])];
const matchPlace=x=>[x.location,x.field?spw('Field',x)+' '+x.field:''].filter(Boolean).join(' · ');
// Ospiti: giocatori non iscritti alla squadra che valgono per una sola partita. Stanno dentro la partita (x.guests), non nella rosa,
// quindi i loro numeri restano nella partita e non entrano in classifiche, carte o traguardi.
const matchGuests=x=>((x&&x.guests)||[]).map(g=>({id:g.id,nick:g.nick,name:g.nick,num:g.num||'',pos:POS[g.pos]?g.pos:'C',role:'giocatore',tid:x.tid,guest:true}));
const matchRoster=x=>[...S.members.filter(m=>m.tid===x.tid),...matchGuests(x)];
const mbr=(x,id)=>S.members.find(m=>String(m.id)===String(id))||matchGuests(x).find(g=>String(g.id)===String(id));
// Ospiti già usati nelle altre partite della squadra (uno per nome, con i dati dell'ultima volta), da aggiungere con un tocco.
function guestPast(x){const have=new Set((x.guests||[]).map(g=>gNorm(g.nick))),seen=new Map();
  S.matches.filter(m=>m.tid===x.tid&&m.id!==x.id).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))).forEach(m=>(m.guests||[]).forEach(g=>{const k=gNorm(g.nick);if(k&&!have.has(k)&&!seen.has(k))seen.set(k,{nick:g.nick,num:g.num||'',pos:POS[g.pos]?g.pos:'C'})}));
  return [...seen.values()].sort((a,b)=>String(a.nick).localeCompare(String(b.nick),'it'))}
function guestAddPast(id,i){const x=S.matches.find(m=>m.id===id),g=x&&guestPast(x)[i];if(!g)return;
  const n=document.getElementById('gst-n'),p=document.getElementById('gst-pos'),u=document.getElementById('gst-num');if(n)n.value=g.nick;if(p)p.value=g.pos;if(u)u.value=g.num;guestAddSave(id)}
function guestAdd(id){const x=S.matches.find(m=>m.id===id),past=x?guestPast(x):[];
  sheet(`<h2 style="margin-top:0">Aggiungi ospite</h2><p class="mu">Gioca solo questa partita: non entra nella rosa né nelle classifiche.</p>${past.length?`<div class="pc-sub">Già venuti come ospiti</div><div class="pchs" style="margin-bottom:6px">${past.map((g,i)=>`<button type="button" class="pch" style="opacity:1;padding:6px 12px 6px 8px;min-height:40px" onclick="guestAddPast('${id}',${i})">${ic('plus')}<span>${g.num?`#${esc(g.num)} `:''}${esc(g.nick)} <small class="mu">${esc(POS[g.pos]||'')}</small></span></button>`).join('')}</div><div class="pc-sub">Oppure nuovo ospite</div>`:''}<label for="gst-n">Nome</label><input id="gst-n" maxlength="30" autocomplete="off"><label for="gst-pos">Ruolo</label><select id="gst-pos">${Object.entries(POS).map(([k,n])=>`<option value="${k}" ${k==='C'?'selected':''}>${n}</option>`).join('')}</select><label for="gst-num">Numero di maglia</label><input id="gst-num" type="number" inputmode="numeric" min="0" max="99" onkeydown="if(event.key==='Enter')guestAddSave('${id}')"><div class="err" id="sheet-err"></div><div class="row" style="margin-top:12px"><button class="p" onclick="guestAddSave('${id}')">Aggiungi</button><button onclick="closeSheet()">Annulla</button></div>`);setTimeout(()=>document.getElementById('gst-n')?.focus(),0)}
async function guestPut(x,patch,back){Object.assign(x,patch);render();
  try{await S.db.doc('matches/'+x.id).update(patch);return true}catch(e){Object.assign(x,back);render();toast('Ospite non salvato: verifica la connessione e riprova.');return false}}
async function guestAddSave(id){
  const x=S.matches.find(m=>m.id===id),nick=(document.getElementById('gst-n')?.value||'').trim();if(!x)return closeSheet();if(!nick)return sheetErr('Scrivi il nome.');const num=(document.getElementById('gst-num')?.value||'').trim();if(num&&!(/^\d{1,2}$/.test(num)))return sheetErr('Il numero di maglia va da 0 a 99.');
  const g={id:'osp'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),nick,num,pos:document.getElementById('gst-pos')?.value||'C'},dom=[...document.querySelectorAll('.pc:checked')].map(e=>e.value);
  closeSheet();if(await guestPut(x,{guests:[...(x.guests||[]),g],present:[...new Set([...(dom.length?dom:x.present||[]),g.id])]},{guests:x.guests||[],present:x.present||[]}))toast(nick+' aggiunto ai presenti',true)}
function guestDel(id,gid){
  const x=S.matches.find(m=>m.id===id),b=x&&lvEff(x);if(!b)return;
  if((b.events||[]).some(e=>e.p===gid||e.a===gid||e.gk===gid))return toast('Ha eventi in diretta: annullali prima di toglierlo.');
  const g=(x.guests||[]).find(q=>q.id===gid);if(!g)return;
  ask({title:'Togliere '+esc(g.nick)+'?',msg:'Spariscono anche le sue statistiche in questa partita.',ok:'Togli',danger:1,fn:()=>{
    const st={...(x.stats||{})};delete st[gid];const f=formationData(x);
    guestPut(x,{guests:(x.guests||[]).filter(q=>q.id!==gid),present:(x.present||[]).filter(i=>i!==gid),stats:st,formation:{scheme:f.scheme,players:f.players.map(i=>i===gid?'':i)}},{guests:x.guests||[],present:x.present||[],stats:x.stats||{},formation:x.formation})}})}
// Correggere un ospite (nome, ruolo, numero) e, quando entra in squadra, collegarlo a un giocatore della rosa:
// presenze, statistiche, eventi della diretta e formazione passano dall'ospite al giocatore, in questa partita
// e, se si vuole, in tutte le partite dove c'è un ospite con lo stesso nome.
const gNorm=s=>String(s||'').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ');
const guestTwins=(x,g)=>S.matches.filter(m=>m.tid===x.tid&&(m.guests||[]).some(q=>gNorm(q.nick)===gNorm(g.nick)));
function guestEdit(id,gid){const x=S.matches.find(m=>m.id===id),g=x&&(x.guests||[]).find(q=>q.id===gid);if(!g)return;
  const pl=S.members.filter(m=>m.tid===x.tid&&m.role==='giocatore').sort((a,b)=>String(a.nick).localeCompare(String(b.nick),'it')),tw=guestTwins(x,g).length;
  sheet(`<h2 style="margin-top:0">Ospite: ${esc(g.nick)}</h2>
  <label for="gse-n">Nome</label><input id="gse-n" maxlength="30" autocomplete="off" value="${esc(g.nick)}">
  <label for="gse-pos">Ruolo</label><select id="gse-pos">${Object.entries(POS).map(([k,n])=>`<option value="${k}" ${k===(g.pos||'C')?'selected':''}>${n}</option>`).join('')}</select>
  <label for="gse-num">Numero di maglia</label><input id="gse-num" type="number" inputmode="numeric" min="0" max="99" value="${esc(g.num||'')}">
  <div class="err" id="sheet-err"></div><div class="row" style="margin-top:12px"><button class="p" onclick="guestEditSave('${id}','${gid}')">Salva</button><button onclick="closeSheet()">Annulla</button></div>
  <div class="card" style="margin-top:16px"><b>È entrato in squadra?</b><p class="mu" style="white-space:normal;margin:4px 0 8px">Collegalo al suo giocatore della rosa: presenze, gol, assist, cartellini e cronaca passano a lui e contano per carta, overall e classifiche. Nome, numero di maglia e ruolo del giocatore restano i suoi: quelli dell’ospite valevano solo per la partita.</p>
  ${pl.length?`<label for="gse-m">Giocatore della rosa</label><select id="gse-m"><option value="">Scegli…</option>${pl.map(m=>`<option value="${m.id}" ${gNorm(m.nick)===gNorm(g.nick)||gNorm(m.name)===gNorm(g.nick)?'selected':''}>${esc(m.nick)}${m.num?' · #'+esc(m.num):''}</option>`).join('')}</select>
  ${tw>1?`<label class="chk" style="margin-top:8px"><input type="checkbox" id="gse-all" checked> Anche nelle altre partite con un ospite chiamato «${esc(g.nick)}» (${tw} partite in tutto)</label>`:''}
  <button class="p" style="margin-top:10px" onclick="guestLink('${id}','${gid}')">Collega al giocatore</button>`:`<p class="mu">Prima aggiungilo alla rosa (scheda Rosa → Aggiungi giocatore), poi torna qui.</p>`}</div>`);
  setTimeout(()=>document.getElementById('gse-n')?.focus(),0)}
async function guestEditSave(id,gid){const x=S.matches.find(m=>m.id===id);if(!x)return closeSheet();
  const nick=(document.getElementById('gse-n')?.value||'').trim(),num=(document.getElementById('gse-num')?.value||'').trim(),pos=document.getElementById('gse-pos')?.value||'C';
  if(!nick)return sheetErr('Scrivi il nome.');if(num&&!(/^\d{1,2}$/.test(num)))return sheetErr('Il numero di maglia va da 0 a 99.');
  closeSheet();if(await guestPut(x,{guests:(x.guests||[]).map(q=>q.id===gid?{...q,nick,num,pos}:q)},{guests:x.guests||[]}))toast('Ospite aggiornato',true)}
// sostituisce l'ospite con il giocatore in tutto ciò che la partita salva per giocatore
function guestSwap(x,gid,mid){const r=v=>v===gid?mid:v,st={...(x.stats||{})},f=formationData(x);
  if(st[gid]){const a=st[gid],b=st[mid]||{},m={...b};for(const k in a)m[k]=typeof a[k]==='number'||typeof b[k]==='number'?(+a[k]||0)+(+b[k]||0):a[k];st[mid]=m;delete st[gid]}
  return {guests:(x.guests||[]).filter(q=>q.id!==gid),present:[...new Set((x.present||[]).map(r))],stats:st,
    events:(x.events||[]).map(e=>({...e,...(e.p===gid?{p:mid}:{}),...(e.a===gid?{a:mid}:{}),...(e.gk===gid?{gk:mid}:{})})),
    formation:{scheme:f.scheme,players:f.players.map(r)}}}
async function guestLink(id,gid){const x=S.matches.find(m=>m.id===id),g=x&&(x.guests||[]).find(q=>q.id===gid),mid=document.getElementById('gse-m')?.value;
  if(!g)return closeSheet();if(!mid)return sheetErr('Scegli il giocatore della rosa.');const m=S.members.find(q=>q.id===mid);if(!m)return sheetErr('Giocatore non trovato.');
  const all=document.getElementById('gse-all')?.checked,list=all?guestTwins(x,g):[x];
  if(list.some(y=>typeof lvPending==='function'&&lvPending(y.id)))return sheetErr('C’è una diretta con eventi ancora da inviare: aspetta che partano e riprova.');
  ask({title:'Collegare '+esc(g.nick)+' a '+esc(m.nick)+'?',msg:(list.length>1?list.length+' partite: ':'')+'presenze, statistiche e cronaca dell’ospite passano al giocatore. Non si può annullare in automatico.',ok:'Collega',fn:async()=>{
    closeSheet();let ok=0,ko=0;
    for(const y of list){const q=y.id===x.id?g:(y.guests||[]).find(z=>gNorm(z.nick)===gNorm(g.nick));if(!q)continue;
      const patch=guestSwap(y,q.id,mid),back={guests:y.guests,present:y.present,stats:y.stats,events:y.events,formation:y.formation};Object.assign(y,patch);
      try{await S.db.doc('matches/'+y.id).update(patch);ok++}catch(e){Object.assign(y,back);ko++}}
    render();toast(ko?`Collegato in ${ok} partite, ${ko} non salvate: riprova.`:`${g.nick} ora è ${m.nick}: statistiche spostate${ok>1?' in '+ok+' partite':''}.`,!ko)}})}
function reportLines(x){
  const team=S.teams.find(t=>t.id===x.tid)||{};
  const present=(x.present||[]).map(id=>mbr(x,id)).filter(Boolean);
  const lines=[['TORNEO',matchComp(x)],['DATA',dt(x.date).f],['ORA',x.time||'Non indicata'],['LUOGO',matchPlace(x)||'Non indicato'],['STATO',x.played?'Partita terminata':'Da giocare']];
  const sc=scorers(x);lines.push(['MARCATORI',sc||(x.played?'Nessun marcatore registrato':'Da giocare')]);
  lines.push(['PRESENTI',present.map(m=>m.nick+(m.role==='dirigente'?' (dirigente)':'')).join(', ')||'Nessuna presenza registrata']);
  for(const m of present){
    const s=(x.stats||{})[m.id];if(!s||m.role!=='giocatore')continue;
    const values=[['g','gol'],['a','assist'],['og','autogol'],['y','ammonizioni'],['r','espulsioni'],...(m.pos==='P'||s.gs>0||s.ps>0?[['gs','gol subiti'],['ps','rigori parati']]:[])];
    lines.push([m.nick,values.map(([k,label])=>(s[k]||0)+' '+label).join(' · ')]);
  }
  return {team,lines};
}
function wrapReport(ctx,text,width){
  const lines=[];let line='';
  for(const word of String(text).split(/\s+/)){
    if(ctx.measureText((line?line+' ':'')+word).width<=width){line+=(line?' ':'')+word;continue}
    if(line){lines.push(line);line=''}
    for(const ch of word){if(ctx.measureText(line+ch).width>width&&line){lines.push(line);line=''}line+=ch}
  }
  if(line)lines.push(line);return lines.length?lines:[''];
}
async function reportLogo(src){
  if(!src)return null;
  return new Promise(resolve=>{const img=new Image();const timeout=setTimeout(()=>resolve(null),6000);img.crossOrigin='anonymous';img.onload=()=>{clearTimeout(timeout);resolve(img)};img.onerror=()=>{clearTimeout(timeout);resolve(null)};img.src=src});
}
function reportScorers(x){
  return Object.entries(x.stats||{}).filter(([,s])=>s.g>0).map(([id,s])=>({m:(q=>q&&q.tid===x.tid&&q.role==='giocatore'?q:null)(mbr(x,id)),g:s.g})).filter(s=>s.m).sort((a,b)=>b.g-a.g).map(s=>s.m.nick+(s.g>1?' ×'+s.g:''));
}
async function reportPalette(team){
  let accent=team.color||'#f5c518';
  const logo=await reportLogo(team.logo);
  if(logo)try{accent=dominant(logo)||accent}catch{}
  return {accent:/^#[0-9a-f]{6}$/i.test(accent)?accent:'#f5c518',background:'#101216',text:'#f5f4ed'};
}
function reportPlayerStats(x){
  const present=(x.present||[]).map(id=>mbr(x,id)).filter(Boolean);
  const players=present.filter(m=>m.role==='giocatore').map(m=>{
    const s=(x.stats||{})[m.id]||{};
    const parts=[['g','G'],['a','A'],['og','AG'],['y','AMM'],['r','ESP'],...(m.pos==='P'||s.gs>0||s.ps>0?[['gs','GS'],['ps','RP']]:[])].filter(([k])=>(s[k]||0)>0).map(([k,l])=>s[k]+' '+l);
    return {nick:m.nick,stats:parts.join(' · ')||'—'};
  });
  const staff=present.filter(m=>m.role==='dirigente').map(m=>m.nick);
  return {players,staff};
}
function reportRoundRect(ctx,x,y,w,h,r){
  ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}
function reportFit(ctx,text,width){
  if(ctx.measureText(text).width<=width)return text;
  let t=text;while(t.length>1&&ctx.measureText(t+'…').width>width)t=t.slice(0,-1);
  return t+'…';
}
// Instagram Stories format: 1080×1920 (9:16). Content stays between ~220px and ~1700px,
// clear of the areas Instagram covers with the profile header and the reply bar.
async function matchReportBlob(x,options={}){
  if(document.fonts){await Promise.all([ensureCaveat(),document.fonts.load('700 124px Oswald')]).catch(()=>{});await document.fonts.ready;}
  const {team}=reportLines(x),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  const palette=options.palette||await reportPalette(team);
  const {accent,background,text}=palette;
  const W=1080,H=1920;canvas.width=W;canvas.height=H;
  const font=(size,bold=false)=>`${bold?'700':'500'} ${size}px Oswald, sans-serif`;
  const played=!!x.played,gf=+x.gf||0,ga=+x.ga||0;
  const outcome=played?(gf>ga?{label:'VITTORIA',color:'#2fbf71'}:gf<ga?{label:'SCONFITTA',color:'#e5484d'}:{label:'PAREGGIO',color:'#f5c518'}):null;
  const logos=await Promise.all([reportLogo(team.logo),reportLogo(x.oppLogo)]);

  const style=options.style||'poster';
  ctx.fillStyle=background;ctx.fillRect(0,0,W,H);
  let seed=42;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  if(style==='gradient'){
    const g=ctx.createRadialGradient(W/2,820,80,W/2,820,1250);g.addColorStop(0,accent);g.addColorStop(.55,background);g.addColorStop(1,background);
    ctx.globalAlpha=.4;ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;
    const v=ctx.createLinearGradient(0,0,0,H);v.addColorStop(0,'rgba(0,0,0,.35)');v.addColorStop(.3,'rgba(0,0,0,0)');v.addColorStop(.75,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.45)');
    ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
  }else if(style==='pitch'){
    // Alternating mowed stripes plus pitch markings seen from above.
    ctx.fillStyle=text;for(let i=0;i<12;i+=2){ctx.globalAlpha=.035;ctx.fillRect(0,i*H/12,W,H/12)}
    ctx.strokeStyle=text;ctx.lineWidth=5;ctx.globalAlpha=.13;
    ctx.strokeRect(60,60,W-120,H-120);ctx.beginPath();ctx.moveTo(60,H/2);ctx.lineTo(W-60,H/2);ctx.stroke();
    ctx.beginPath();ctx.arc(W/2,H/2,190,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(W/2,H/2,9,0,Math.PI*2);ctx.fillStyle=text;ctx.fill();
    ctx.strokeRect(W/2-330,60,660,290);ctx.strokeRect(W/2-150,60,300,110);ctx.strokeRect(W/2-330,H-350,660,290);ctx.strokeRect(W/2-150,H-170,300,110);
    ctx.beginPath();ctx.arc(W/2,350,110,.2*Math.PI,.8*Math.PI);ctx.stroke();ctx.beginPath();ctx.arc(W/2,H-350,110,1.2*Math.PI,1.8*Math.PI);ctx.stroke();
    ctx.globalAlpha=1;
  }else if(style==='stripes'){
    // Bold diagonal kit stripes in the accent colour.
    ctx.save();ctx.translate(W/2,H/2);ctx.rotate(-.42);ctx.fillStyle=accent;ctx.globalAlpha=.13;
    for(let i=-14;i<14;i+=2)ctx.fillRect(i*95,-H,95,H*2);ctx.restore();ctx.globalAlpha=1;
    const v=ctx.createLinearGradient(0,0,0,H);v.addColorStop(0,background);v.addColorStop(.18,'rgba(0,0,0,0)');v.addColorStop(.82,'rgba(0,0,0,0)');v.addColorStop(1,background);
    ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
  }else if(style==='halftone'){
    // Dot grid that fades from the top-right corner, like a printed matchday programme.
    ctx.fillStyle=accent;
    for(let gy=0;gy<H;gy+=36)for(let gx=0;gx<W;gx+=36){const d=Math.hypot(W-gx,gy)/Math.hypot(W,H),r=Math.max(0,9*(1-d*1.6));if(r>.6){ctx.globalAlpha=.35;ctx.beginPath();ctx.arc(gx,gy,r,0,Math.PI*2);ctx.fill()}}
    for(let gy=0;gy<H;gy+=36)for(let gx=0;gx<W;gx+=36){const d=Math.hypot(gx,H-gy)/Math.hypot(W,H),r=Math.max(0,9*(1-d*1.8));if(r>.6){ctx.globalAlpha=.25;ctx.beginPath();ctx.arc(gx,gy,r,0,Math.PI*2);ctx.fill()}}
    ctx.globalAlpha=1;
  }
  // Team crest as a large, faint watermark behind the content.
  if(logos[0]&&style!=='pitch'){const size=980,ratio=Math.min(size/logos[0].width,size/logos[0].height);ctx.globalAlpha=.05;ctx.drawImage(logos[0],W/2-logos[0].width*ratio/2,1230-logos[0].height*ratio/2,logos[0].width*ratio,logos[0].height*ratio);ctx.globalAlpha=1}
  ctx.fillStyle=text;ctx.globalAlpha=.035;
  for(let i=0;i<30000;i++){const a=random()*W,b=random()*H;ctx.fillRect(a,b,random()*3+1,1)}ctx.globalAlpha=1;
  if(style==='poster'){
    // Diagonal marks echo a printed football poster.
    const slash=(px,py,w,h)=>{ctx.fillStyle=accent;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+w,py);ctx.lineTo(px+w+h,py+h);ctx.lineTo(px+h,py+h);ctx.closePath();ctx.fill()};
    slash(-100,180,75,300);slash(-160,180,42,300);slash(925,330,90,170);slash(925,455,90,170);
    slash(-120,1560,70,260);slash(960,1380,60,220);
    ctx.strokeStyle=accent;ctx.lineWidth=4;ctx.globalAlpha=.6;ctx.beginPath();ctx.moveTo(18,145);ctx.lineTo(178,630);ctx.moveTo(32,112);ctx.lineTo(210,550);ctx.stroke();ctx.globalAlpha=1;
    const cross=(a,b,size)=>{ctx.save();ctx.translate(a,b);ctx.rotate(.65);ctx.fillStyle=accent;ctx.fillRect(-size/2,-4,size,8);ctx.fillRect(-4,-size/2,8,size);ctx.restore()};
    cross(104,700,34);if(!options.full){cross(976,1160,40);cross(930,1205,22);cross(120,1420,28)}
  }

  // The full variant shrinks the title so the player stats fit inside the same 9:16 frame.
  const L=options.full
    ?{header:230,title:400,titleSize:150,script:455,scriptSize:100,curve:490,pill:515,pillH:60,pillSize:34,board:610,info:1560,row:34,names:260,gap:40}
    :{header:250,title:490,titleSize:230,script:560,scriptSize:148,curve:600,pill:650,pillH:70,pillSize:40,board:780,info:1560,row:40,names:290,gap:50};
  ctx.textAlign='center';ctx.fillStyle=text;ctx.font=font(26);ctx.globalAlpha=.8;
  ctx.fillText((played?'RISULTATO FINALE':'PROSSIMA PARTITA')+' / ROSA360',W/2,L.header);ctx.globalAlpha=1;
  ctx.font=font(L.titleSize,true);ctx.fillText('MATCH',W/2,L.title,820);
  ctx.save();ctx.translate(W/2,L.script);ctx.rotate(-.055);ctx.font=`700 italic ${L.scriptSize}px Caveat, cursive`;ctx.lineWidth=7;ctx.strokeStyle=background;ctx.strokeText(played?'Result':'Day',0,0,830);ctx.fillStyle=accent;ctx.fillText(played?'Result':'Day',0,0,830);ctx.restore();
  ctx.strokeStyle=text;ctx.lineWidth=9;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(275,L.curve);ctx.quadraticCurveTo(550,L.curve-28,815,L.curve);ctx.stroke();

  if(outcome){
    ctx.font=font(L.pillSize,true);const w=ctx.measureText(outcome.label).width+80;
    ctx.fillStyle=outcome.color;reportRoundRect(ctx,W/2-w/2,L.pill,w,L.pillH,L.pillH/2);ctx.fill();
    ctx.fillStyle='#101216';ctx.fillText(outcome.label,W/2,L.pill+L.pillH/2+L.pillSize*.36);
  }

  const boardTop=L.board;
  logos.forEach((img,i)=>{
    const cx=i?902:178;ctx.fillStyle='#f5f4ed';ctx.fillRect(cx-83,boardTop+28,166,166);
    if(img){const ratio=Math.min(146/img.width,146/img.height);ctx.drawImage(img,cx-img.width*ratio/2,boardTop+111-img.height*ratio/2,img.width*ratio,img.height*ratio)}
    else{ctx.fillStyle='#19211d';ctx.font=font(48,true);ctx.fillText(((i?x.opp:team.name)||'S').slice(0,2).toUpperCase(),cx,boardTop+131)}
  });
  [390,690].forEach((cx,i)=>{
    const winner=played&&(i?ga>gf:gf>ga);
    ctx.fillStyle=winner?accent:text;ctx.fillRect(cx-78,boardTop,156,222);ctx.fillStyle=background;ctx.font=font(124,true);
    ctx.fillText(played?String(i?x.ga:x.gf):'–',cx,boardTop+170,142);
  });
  ctx.fillStyle=text;ctx.font=font(60,true);ctx.fillText('VS',W/2,boardTop+140);

  ctx.font=font(36,true);
  const names=[wrapReport(ctx,(team.name||'Squadra').toUpperCase(),420).slice(0,2),wrapReport(ctx,(x.opp||'Avversari').toUpperCase(),420).slice(0,2)];
  const namesTop=boardTop+L.names;
  names.forEach((name,i)=>name.forEach((line,j)=>ctx.fillText(line,i?810:270,namesTop+j*46)));
  let y=namesTop+Math.max(...names.map(n=>n.length))*46+L.gap;
  const infoTop=L.info;

  // Only our scorers: opponents' goals aren't tracked by name.
  if(played&&gf>0){
    ctx.fillStyle=accent;ctx.fillRect(W/2-60,y-22,120,4);
    ctx.fillStyle=text;ctx.font=font(22);ctx.globalAlpha=.7;ctx.fillText('MARCATORI '+(team.name||'').toUpperCase(),W/2,y+20,900);ctx.globalAlpha=1;
    ctx.font=font(34,true);
    const list=reportScorers(x);
    const shown=list.length?(list.length>3?[...list.slice(0,2),'+'+(list.length-2)+' ALTRI']:list):['Marcatori non registrati'];
    shown.forEach((line,j)=>ctx.fillText(reportFit(ctx,line.toUpperCase(),900),W/2,y+66+j*46));
    y+=66+shown.length*46+(options.full?14:30);
  }

  if(options.full){
    const {players,staff}=reportPlayerStats(x);
    const bottom=infoTop-50,rowH=L.row;
    if(players.length&&y+90<bottom){
      ctx.fillStyle=text;ctx.font=font(22);ctx.globalAlpha=.7;ctx.fillText('PRESENTI · '+players.length+' GIOCATORI',W/2,y+10);ctx.globalAlpha=1;
      y+=50;
      const maxRows=Math.max(1,Math.floor((bottom-y-(staff.length?40:0))/rowH));
      const capacity=maxRows*2,overflow=players.length>capacity;
      const cells=overflow?players.slice(0,capacity-1):players;
      const perCol=Math.ceil(cells.length/2);
      cells.forEach((p,k)=>{
        const col=k<perCol?0:1,row=col?k-perCol:k,left=col?570:110,ry=y+row*rowH;
        ctx.textAlign='left';ctx.fillStyle=text;ctx.font=font(26,true);ctx.fillText(reportFit(ctx,p.nick,210),left,ry+28);
        ctx.textAlign='right';ctx.globalAlpha=.75;ctx.font=font(22);ctx.fillText(reportFit(ctx,p.stats,180),left+400,ry+28);ctx.globalAlpha=1;
      });
      if(overflow){ctx.textAlign='right';ctx.fillStyle=accent;ctx.font=font(24,true);ctx.fillText('+'+(players.length-cells.length)+' ALTRI',970,y+(maxRows-1)*rowH+28)}
      y+=Math.max(perCol,overflow?maxRows:0)*rowH+10;ctx.textAlign='center';
      if(staff.length&&y+30<bottom){ctx.fillStyle=text;ctx.globalAlpha=.7;ctx.font=font(22);ctx.fillText(reportFit(ctx,'DIRIGENTI: '+staff.join(', ').toUpperCase(),900),W/2,y+24);ctx.globalAlpha=1}
    }
  }

  // A rough paper edge separates the fixture details from the scoreboard.
  ctx.fillStyle=text;ctx.beginPath();ctx.moveTo(0,infoTop-27);
  for(let a=0;a<=W;a+=18)ctx.lineTo(a,infoTop-27+random()*15);ctx.lineTo(W,infoTop-12);ctx.lineTo(0,infoTop-12);ctx.closePath();ctx.fill();
  ctx.textAlign='center';ctx.fillStyle=accent;ctx.font=font(30,true);
  ctx.fillText(reportFit(ctx,matchComp(x).toUpperCase(),900),W/2,infoTop+48);
  ctx.fillStyle=text;ctx.font=font(28);
  const info=[[dt(x.date).f,x.time?'ORE '+x.time:''].filter(Boolean).join(' · '),matchPlace(x)||'Luogo non indicato'];
  info.forEach((line,j)=>ctx.fillText(reportFit(ctx,line.toUpperCase(),900),W/2,infoTop+96+j*44));
  ctx.fillStyle=accent;ctx.fillRect(W/2-75,infoTop+170,150,5);

  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Immagine non disponibile')),'image/png'));
}
// ===== Formazione: storia 1080×1920 con maglie numerate =====
const FORMATION_LAYOUTS=[['campo','Campo'],['lavagna','Lavagna'],['notte','Notturna'],['tattica','Tattica'],['stadio','Stadio'],['meta','Mezzo campo'],['colori','A colori']];
function formationBench(x){const ids=new Set(formationData(x).players.filter(Boolean).map(String)),present=new Set((x.present||[]).map(String));return matchRoster(x).filter(m=>m.role==='giocatore'&&present.has(String(m.id))&&!ids.has(String(m.id)))}
function formationPositions(scheme){return ({
  "3-1":[[.5,.83],[.18,.47],[.5,.53],[.82,.47],[.5,.16]],
  "2-2":[[.5,.83],[.27,.54],[.73,.54],[.27,.2],[.73,.2]],
  "1-2-1":[[.5,.84],[.5,.58],[.18,.38],[.82,.38],[.5,.14]],
  "4-0":[[.5,.83],[.13,.44],[.38,.36],[.62,.36],[.87,.44]]
})[scheme]||genPositions(scheme)}
// moduli dal calcio a 7 in su: portiere in basso, linee distribuite fino all'attacco, linee larghe leggermente arcuate
function genPositions(scheme){const ln=String(scheme).split('-').map(Number);if(!ln.every(n=>n>0))return formationPositions("3-1");
  const out=[[.5,.87]],L=ln.length,top=.13,bot=ln.reduce((a,b)=>a+b,1)>=11?.68:.64;
  ln.forEach((n,i)=>{const y=L===1?.4:bot-(bot-top)*i/(L-1),gap=n>1?Math.min(.8/(n-1),.34):0;
    for(let j=0;j<n;j++){const o=j-(n-1)/2;out.push([.5+o*gap,y+(n>3?Math.abs(o)*.025:0)])}});
  return out}
// grandezza delle maglie: più giocatori, maglie più piccole
function fxScale(n){return ({5:1,7:.8,8:.74,11:.6})[n]||1}
// colore a strisce del terreno: erba per il calcio, acqua per la pallanuoto (dark = versione notturna)
function turf(i,dark){return SPORT==='pallanuoto'?(dark?(i%2?'#0b3550':'#0d3d5c'):(i%2?'#1673a6':'#1a7fb5')):dark?(i%2?'#0f3d27':'#134a30'):(i%2?'#1c6340':'#21704a')}
// vasca della pallanuoto in coordinate 0–1: bordo, metà, linee dei 2 e dei 5 metri, porte; restituisce le linee da disegnare
function poolPaths(m){const L=[[[m,m],[1-m,m],[1-m,1-m],[m,1-m],[m,m]],[[m,.5],[1-m,.5]]],g=.15;
  for(const d of [2/30,5/30]){L.push([[m,m+d],[1-m,m+d]]);L.push([[m,1-m-d],[1-m,1-m-d]])}
  L.push([[.5-g/2,m],[.5-g/2,m-.018],[.5+g/2,m-.018],[.5+g/2,m]]);L.push([[.5-g/2,1-m],[.5-g/2,1-m+.018],[.5+g/2,1-m+.018],[.5+g/2,1-m]]);return L}
// linee del campo: calcetto per il calcio a 5, campo da calcio con aree di rigore per gli altri formati, vasca per la pallanuoto
function pitchLines(ctx,px,py,pw,ph,color,width,n){
  if(SPORT==='pallanuoto'){const m=24/Math.min(pw,ph);ctx.strokeStyle=color;ctx.lineWidth=width;for(const p of poolPaths(m)){ctx.beginPath();p.forEach(([u,v],i)=>{const a=px+u*pw,b=py+v*ph;i?ctx.lineTo(a,b):ctx.moveTo(a,b)});ctx.stroke()}return}
  if(!n||n===5)return futsalLines(ctx,px,py,pw,ph,color,width);
  const cx=px+pw/2,ins=24,iw=pw-ins*2,big=n===11,bw=iw*(big?.6:.52),bd=ph*(big?.15:.14),gw=iw*.28,gd=ph*.055;
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.strokeRect(px+ins,py+ins,iw,ph-ins*2);
  ctx.beginPath();ctx.moveTo(px+ins,py+ph/2);ctx.lineTo(px+pw-ins,py+ph/2);ctx.stroke();ctx.beginPath();ctx.arc(cx,py+ph/2,big?95:85,0,Math.PI*2);ctx.stroke();
  ctx.strokeRect(cx-bw/2,py+ins,bw,bd);ctx.strokeRect(cx-bw/2,py+ph-ins-bd,bw,bd);
  if(big){ctx.strokeRect(cx-gw/2,py+ins,gw,gd);ctx.strokeRect(cx-gw/2,py+ph-ins-gd,gw,gd);
    ctx.beginPath();ctx.arc(cx,py+ins+bd*.72,70,Math.PI*.2,Math.PI*.8);ctx.stroke();ctx.beginPath();ctx.arc(cx,py+ph-ins-bd*.72,70,Math.PI*1.2,Math.PI*1.8);ctx.stroke()}
  ctx.fillStyle=color;for(const y of [py+ph/2,py+ins+bd*.72,py+ph-ins-bd*.72]){ctx.beginPath();ctx.arc(cx,y,7,0,Math.PI*2);ctx.fill()}
  ctx.strokeRect(cx-55,py+ins-20,110,20);ctx.strokeRect(cx-55,py+ph-ins,110,20);
}
function fitFormationName(ctx,name,maxWidth,maxSize=29,minSize=17){let size=maxSize;while(size>minSize){ctx.font=`700 ${size}px Oswald, sans-serif`;if(ctx.measureText(name).width<=maxWidth)return size;size--}return minSize}
function fxRgb(h){h=String(h||'#000000').replace('#','');if(h.length===3)h=[...h].map(c=>c+c).join('');const n=parseInt(h,16)||0;return [n>>16&255,n>>8&255,n&255]}
function fxMix(h,t,a){const p=fxRgb(h),q=fxRgb(t);return 'rgb('+p.map((v,i)=>Math.round(v+(q[i]-v)*a)).join(',')+')'}
function fxContrast(h){const [r,g,b]=fxRgb(h);return (r*299+g*587+b*114)/1000>150?'#111111':'#ffffff'}
function formationRoleName(label){return ({P:'Portiere',D:'Difesa',C:SPORT==='pallanuoto'?'Centroboa':'Centrocampo',A:'Attacco',G:'Universale'})[String(label||'')[0]]||''}
function jerseyPath(ctx,cx,top,w){
  const h=w*.96,p=[[-.15,0],[-.36,.05],[-.5,.27],[-.39,.4],[-.3,.32],[-.3,.98],[.3,.98],[.3,.32],[.39,.4],[.5,.27],[.36,.05],[.15,0]];
  ctx.beginPath();p.forEach(([a,b],i)=>i?ctx.lineTo(cx+a*w,top+b*h):ctx.moveTo(cx+a*w,top+b*h));ctx.quadraticCurveTo(cx,top+h*.16,cx-.15*w,top);ctx.closePath();return h;
}
// Maglia vettoriale: colore pieno, ombreggiatura, colletto e polsini nel colore del numero.
function drawJersey(ctx,cx,top,w,o){
  ctx.save();ctx.shadowColor='rgba(0,0,0,.4)';ctx.shadowBlur=w*.14;ctx.shadowOffsetY=w*.05;const h=jerseyPath(ctx,cx,top,w);ctx.fillStyle=o.shirt;ctx.fill();ctx.restore();
  ctx.save();jerseyPath(ctx,cx,top,w);ctx.clip();
  const g=ctx.createLinearGradient(cx-w/2,top,cx+w/2,top+h);g.addColorStop(0,'rgba(255,255,255,.24)');g.addColorStop(.45,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,0,.28)');ctx.fillStyle=g;ctx.fillRect(cx-w/2,top,w,h);
  ctx.fillStyle='rgba(0,0,0,.13)';ctx.fillRect(cx-.3*w,top+.32*h,w*.06,h);ctx.fillRect(cx+.24*w,top+.32*h,w*.06,h);
  ctx.strokeStyle=o.num;ctx.lineWidth=w*.07;ctx.beginPath();ctx.moveTo(cx-.5*w,top+.27*h);ctx.lineTo(cx-.39*w,top+.4*h);ctx.moveTo(cx+.5*w,top+.27*h);ctx.lineTo(cx+.39*w,top+.4*h);ctx.stroke();
  ctx.restore();
  ctx.beginPath();ctx.moveTo(cx-.15*w,top);ctx.quadraticCurveTo(cx,top+h*.16,cx+.15*w,top);ctx.strokeStyle=o.num;ctx.lineWidth=w*.04;ctx.lineCap='round';ctx.stroke();ctx.lineCap='butt';
  jerseyPath(ctx,cx,top,w);ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=Math.max(2,w*.012);ctx.stroke();
  const n=String(o.number??'').trim();
  if(n){ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`700 ${Math.round(w*(n.length>1?.4:.46))}px Oswald, sans-serif`;ctx.lineJoin='round';ctx.lineWidth=w*.03;ctx.strokeStyle=fxMix(o.shirt,'#000000',.45);ctx.strokeText(n,cx,top+h*.63);ctx.fillStyle=o.num;ctx.fillText(n,cx,top+h*.63);ctx.textBaseline='alphabetic'}
  if(o.captain){const r=w*.1,bx=cx+.36*w,by=top+.12*h;ctx.fillStyle=o.badge;ctx.beginPath();ctx.arc(bx,by,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='rgba(0,0,0,.3)';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle=fxContrast(o.badge);ctx.textAlign='center';ctx.font=`700 ${Math.round(r*1.3)}px Oswald, sans-serif`;ctx.fillText('C',bx,by+r*.45)}
  return h;
}
// Maglia + soprannome sotto. Restituisce la y del bordo inferiore.
function jerseyCard(ctx,m,cx,top,w,P,o={}){
  const keeper=o.keeper??m.pos==='P',shirt=keeper?P.keeper:P.shirt,num=keeper?fxContrast(P.keeper):P.number;
  const h=drawJersey(ctx,cx,top,w,{shirt,num,number:m.num,captain:m.captain,badge:P.accent});
  const label=(m.nick||m.name||'').toUpperCase(),size=fitFormationName(ctx,label,o.maxW||w*1.2,o.size||Math.round(w*.17),14);
  ctx.font=`700 ${size}px Oswald, sans-serif`;const ph=Math.round(size*1.55),pw=Math.max(ctx.measureText(label).width+size*1.2,ph*1.8),py=top+h+w*.07;
  if(o.plate!==false){ctx.fillStyle=o.plate||'rgba(8,10,12,.86)';reportRoundRect(ctx,cx-pw/2,py,pw,ph,ph/2);ctx.fill()}
  ctx.fillStyle=o.ink||P.text;ctx.textAlign='center';ctx.fillText(label,cx,py+ph*.71);
  let bottom=py+ph;
  if(o.role){ctx.globalAlpha=.7;ctx.font=`500 ${Math.round(size*.72)}px Oswald, sans-serif`;ctx.fillStyle=o.roleInk||P.text;ctx.fillText(o.role.toUpperCase(),cx,bottom+size*.95);ctx.globalAlpha=1;bottom+=size*1.2}
  return bottom;
}
function formationHeader(ctx,x,team,P,logos,top,ink,kicker=true,kickerText='FORMAZIONE UFFICIALE'){
  const W=1080,font=(n,b=true)=>`${b?'700':'500'} ${n}px Oswald, sans-serif`;ctx.textAlign='center';
  if(kicker){ctx.fillStyle=P.accent;ctx.font=font(30);if('letterSpacing' in ctx)ctx.letterSpacing='8px';ctx.fillText(kickerText,W/2,top);if('letterSpacing' in ctx)ctx.letterSpacing='0px'}
  const name=(team.name||'SQUADRA').toUpperCase();ctx.fillStyle=ink;ctx.font=font(fitFormationName(ctx,name,logos.some(Boolean)?620:900,96,48));ctx.fillText(name,W/2,top+100);
  ctx.fillStyle=kicker?P.accent:ink;const opp='VS '+(x.opp||'AVVERSARIO').toUpperCase();ctx.font=font(fitFormationName(ctx,opp,800,58,32));ctx.fillText(opp,W/2,top+172);
  ctx.fillStyle=ink;ctx.globalAlpha=.82;ctx.font=font(27,false);ctx.fillText(reportFit(ctx,[dt(x.date).f,x.time?'ORE '+x.time:'',matchPlace(x)].filter(Boolean).join('   ·   ').toUpperCase(),920),W/2,top+226);ctx.globalAlpha=1;
  for(const [img,cx] of [[logos[0],120],[logos[1],960]])if(img){const r=Math.min(120/img.width,120/img.height);ctx.drawImage(img,cx-img.width*r/2,top+70-img.height*r/2,img.width*r,img.height*r)}
}
function futsalLines(ctx,px,py,pw,ph,color,width){
  const cx=px+pw/2,ins=24;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.strokeRect(px+ins,py+ins,pw-ins*2,ph-ins*2);
  ctx.beginPath();ctx.moveTo(px+ins,py+ph/2);ctx.lineTo(px+pw-ins,py+ph/2);ctx.stroke();ctx.beginPath();ctx.arc(cx,py+ph/2,100,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.arc(cx,py+ins,175,0,Math.PI);ctx.stroke();ctx.beginPath();ctx.arc(cx,py+ph-ins,175,Math.PI,Math.PI*2);ctx.stroke();
  ctx.fillStyle=color;for(const y of [py+ph/2,py+ins+120,py+ph-ins-120]){ctx.beginPath();ctx.arc(cx,y,7,0,Math.PI*2);ctx.fill()}
  ctx.strokeRect(cx-60,py+ins-22,120,22);ctx.strokeRect(cx-60,py+ph-ins,120,22);
}
function drawStarters(ctx,x,P,area,w,o){
  const f=formationData(x),labels=fxLab(f.scheme,x)||FORMATIONS['3-1'],pos=formationPositions(f.scheme),k=fxScale(f.size);w=w*k;
  f.players.forEach((id,i)=>{const m=id&&mbr(x,id);if(!m||!pos[i])return;const cx=area.x+area.w*pos[i][0],cy=area.y+area.h*pos[i][1];if(o.token)return tokenCard(ctx,m,cx,cy-w*.15,w*(k<1?.42:.36),P,labels[i]==='P',{size:Math.round(w*(k<1?.24:.2)),maxW:Math.min(w*1.5,area.w/(Math.max(...f.scheme.split('-').map(Number))+.3))});jerseyCard(ctx,m,cx,cy-w*.62,w,P,{...o,keeper:labels[i]==='P',...(k<1?{maxW:Math.min(w*1.6,area.w/(Math.max(...f.scheme.split('-').map(Number))+.3)),size:Math.round(w*.2)}:{})})});
}
// pedina della Tattica: cerchio col numero e soprannome sotto
function tokenCard(ctx,m,cx,cy,r,P,keeper,o={}){const c=keeper?P.keeper:P.accent;ctx.save();ctx.shadowColor='rgba(0,0,0,.45)';ctx.shadowBlur=r*.4;ctx.shadowOffsetY=r*.15;ctx.fillStyle=c;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();ctx.restore();
  ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=Math.max(3,r*.09);ctx.beginPath();ctx.arc(cx,cy,r-ctx.lineWidth/2,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle=fxContrast(c);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`700 ${Math.round(r*(String(m.num||'').length>1?.95:1.1))}px Oswald, sans-serif`;ctx.fillText(m.num||'•',cx,cy+r*.05);ctx.textBaseline='alphabetic';
  if(m.captain){ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(cx+r*.75,cy-r*.75,r*.3,0,Math.PI*2);ctx.fill();ctx.fillStyle='#111';ctx.font=`700 ${Math.round(r*.38)}px Oswald, sans-serif`;ctx.fillText('C',cx+r*.75,cy-r*.62)}
  const label=(m.nick||m.name||'').toUpperCase(),size=fitFormationName(ctx,label,o.maxW||r*3.4,o.size||Math.round(r*.5),14);ctx.font=`700 ${size}px Oswald, sans-serif`;ctx.fillStyle=o.ink||P.text;ctx.fillText(label,cx,cy+r+size*1.15);return cy+r+size*1.4}
// linee del campo in coordinate 0–1, disegnate su un'area o con una funzione map(u,v)->[x,y] (prospettiva)
function pitchPaths(ctx,A,n,o){const map=o.map||((u,v)=>[A.x+u*A.w,A.y+v*A.h]),asp=o.asp||(A.w/A.h),m=.025,L=[];
  if(SPORT==='pallanuoto'){ctx.strokeStyle=o.color;ctx.lineWidth=o.width;ctx.lineJoin='round';for(const p of poolPaths(m)){ctx.beginPath();p.forEach(([u,v],i)=>{const [a,b]=map(u,v);i?ctx.lineTo(a,b):ctx.moveTo(a,b)});ctx.stroke()}return}
  const rect=(u0,v0,u1,v1)=>L.push([[u0,v0],[u1,v0],[u1,v1],[u0,v1],[u0,v0]]),arc=(cu,cv,r,a0,a1)=>{const p=[];for(let i=0;i<=40;i++){const a=a0+(a1-a0)*i/40;p.push([cu+r*Math.cos(a),cv+r*Math.sin(a)*asp])}L.push(p)};
  rect(m,m,1-m,1-m);L.push([[m,.5],[1-m,.5]]);arc(.5,.5,n===5?.11:.1,0,Math.PI*2);
  if(n===5){arc(.5,m,.19,0,Math.PI);arc(.5,1-m,.19,Math.PI,Math.PI*2)}
  else{const bw=n===11?.6:.52,bd=n===11?.15:.14;rect(.5-bw/2,m,.5+bw/2,m+bd);rect(.5-bw/2,1-m-bd,.5+bw/2,1-m);
    if(n===11){rect(.36,m,.64,m+.055);rect(.36,1-m-.055,.64,1-m);arc(.5,m+bd*.72,.075,Math.PI*.2,Math.PI*.8);arc(.5,1-m-bd*.72,.075,Math.PI*1.2,Math.PI*1.8)}}
  ctx.strokeStyle=o.color;ctx.lineWidth=o.width;ctx.lineJoin='round';for(const p of L){ctx.beginPath();p.forEach(([u,v],i)=>{const [a,b]=map(u,v);i?ctx.lineTo(a,b):ctx.moveTo(a,b)});ctx.stroke()}
  ctx.fillStyle=o.color;for(const v of n===5?[.5,m+.12,1-m-.12]:[.5,m+(n===11?.15:.14)*.72,1-m-(n===11?.15:.14)*.72]){const [a,b]=map(.5,v);ctx.beginPath();ctx.arc(a,b,o.width*1.6,0,Math.PI*2);ctx.fill()}}
function drawBench(ctx,bench,P,top,o={}){
  if(!bench.length)return top;const W=1080,ink=o.ink||P.text;
  ctx.textAlign='center';ctx.fillStyle=ink;ctx.font='700 34px Oswald, sans-serif';if('letterSpacing' in ctx)ctx.letterSpacing='6px';ctx.fillText(o.title||'PANCHINA',W/2,top);if('letterSpacing' in ctx)ctx.letterSpacing='0px';
  ctx.fillStyle=P.accent;ctx.fillRect(W/2-60,top+16,120,5);
  const per=6,shown=bench.slice(0,o.max||12),rows=Math.ceil(shown.length/per);let y=top+52,bottom=y;
  for(let r=0;r<rows;r++){const row=shown.slice(r*per,r*per+per),gap=150,x0=W/2-(row.length-1)*gap/2;row.forEach((m,i)=>{bottom=o.token?tokenCard(ctx,m,x0+i*gap,y+40,38,P,m.pos==='P',{ink,size:22,maxW:140}):jerseyCard(ctx,m,x0+i*gap,y,92,P,{plate:false,ink,size:22,maxW:140})});y+=158}
  if(bench.length>shown.length){ctx.fillStyle=ink;ctx.font='500 24px Oswald, sans-serif';ctx.fillText('+'+(bench.length-shown.length)+' ALTRI',W/2,bottom+34);bottom+=40}
  return bottom;
}
function formationFooter(ctx,color,y=1838,text='Forza ragazzi'){const W=1080;ctx.textAlign='center';ctx.fillStyle=color;ctx.font='700 italic 78px Caveat, cursive';ctx.fillText(text,W/2,y);ctx.strokeStyle=color;ctx.lineWidth=6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(380,y+16);ctx.quadraticCurveTo(540,y+34,700,y+16);ctx.stroke();ctx.lineCap='butt'}
async function formationStoryBlob(x,options={}){
  if(document.fonts){await Promise.all([document.fonts.load('700 150px Oswald'),document.fonts.load('500 30px Oswald'),ensureCaveat()]).catch(()=>{});await document.fonts.ready;}
  const {team}=reportLines(x),W=1080,H=1920,canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');canvas.width=W;canvas.height=H;
  const P=options.palette||formationDefaults(team,await reportPalette(team)),layout=options.layout||'campo',bench=formationBench(x),logos=await Promise.all([reportLogo(team.logo),reportLogo(x.oppLogo)]);
  const bg=P.background;ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  if(layout==='campo'){
    const glow=ctx.createRadialGradient(W/2,0,60,W/2,0,1100);glow.addColorStop(0,P.accent);glow.addColorStop(1,'rgba(0,0,0,0)');ctx.globalAlpha=.35;ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;
    formationHeader(ctx,x,team,P,logos,140,P.text);
    const px=80,py=420,pw=920,ph=980;ctx.save();reportRoundRect(ctx,px,py,pw,ph,30);ctx.clip();for(let i=0;i<10;i++){ctx.fillStyle=turf(i);ctx.fillRect(px,py+i*ph/10,pw,ph/10+1)}
    const v=ctx.createRadialGradient(W/2,py+ph/2,200,W/2,py+ph/2,720);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.35)');ctx.fillStyle=v;ctx.fillRect(px,py,pw,ph);
    pitchLines(ctx,px,py,pw,ph,'rgba(255,255,255,.75)',5,formationData(x).size);ctx.restore();
    drawStarters(ctx,x,P,{x:px,y:py,w:pw,h:ph},172,{});
    drawBench(ctx,bench,P,1470);formationFooter(ctx,P.accent);
  }else if(layout==='lavagna'){
    ctx.fillStyle=P.text;ctx.globalAlpha=.07;for(let gx=30;gx<W;gx+=44)for(let gy=30;gy<H;gy+=44){ctx.beginPath();ctx.arc(gx,gy,2,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
    formationHeader(ctx,x,team,P,logos,140,P.text);
    const px=60,py=420,pw=960,ph=1000,f=formationData(x);
    ctx.save();ctx.globalAlpha=.1;ctx.fillStyle=P.accent;ctx.textAlign='center';const fs=fitFormationName(ctx,f.scheme,940,420,160);ctx.font='700 '+fs+'px Oswald, sans-serif';ctx.fillText(f.scheme,W/2,py+ph/2+fs*.36);ctx.restore();
    ctx.save();ctx.setLineDash([18,14]);pitchLines(ctx,px,py,pw,ph,fxMix(P.text,bg,.7),4,f.size);ctx.restore();
    drawStarters(ctx,x,P,{x:px,y:py,w:pw,h:ph},176,{plate:P.accent,ink:fxContrast(P.accent)});
    drawBench(ctx,bench,P,1490);formationFooter(ctx,P.accent);
  }else if(layout==='notte'){
    // Notturna: stadio di sera, fari dagli angoli e campo che si accende al centro
    const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#05070d');sky.addColorStop(1,fxMix(bg,'#000000',.4));ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    for(const sx of [0,W]){const g=ctx.createRadialGradient(sx,40,10,sx,40,1500);g.addColorStop(0,'rgba(255,255,240,.42)');g.addColorStop(.35,'rgba(255,255,240,.08)');g.addColorStop(1,'rgba(255,255,240,0)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(sx,40);ctx.lineTo(W/2+(sx?-120:120),H);ctx.lineTo(sx?-200:W+200,H);ctx.closePath();ctx.fill();
      ctx.fillStyle='#fffbe8';for(let i=0;i<3;i++)for(let j=0;j<2;j++){ctx.beginPath();ctx.arc(sx?W-40-i*26:40+i*26,34+j*24,8,0,Math.PI*2);ctx.fill()}}
    formationHeader(ctx,x,team,P,logos,160,P.text);
    const A={x:70,y:430,w:940,h:1000},f=formationData(x);
    ctx.save();reportRoundRect(ctx,A.x,A.y,A.w,A.h,26);ctx.clip();for(let i=0;i<12;i++){ctx.fillStyle=turf(i,1);ctx.fillRect(A.x,A.y+i*A.h/12,A.w,A.h/12+1)}
    const lit=ctx.createRadialGradient(W/2,A.y+A.h*.45,80,W/2,A.y+A.h*.45,700);lit.addColorStop(0,'rgba(190,255,200,.22)');lit.addColorStop(1,'rgba(0,0,0,.55)');ctx.fillStyle=lit;ctx.fillRect(A.x,A.y,A.w,A.h);
    pitchPaths(ctx,A,f.size,{color:'rgba(235,255,240,.7)',width:4});ctx.restore();
    ctx.save();ctx.shadowColor=P.accent;ctx.shadowBlur=40;drawStarters(ctx,x,P,A,170,{plate:'rgba(0,0,0,.7)'});ctx.restore();
    drawBench(ctx,bench,P,1500);formationFooter(ctx,P.accent);
  }else if(layout==='tattica'){
    // Tattica: lavagna magnetica con pedine numerate al posto delle maglie
    ctx.fillStyle=fxMix(bg,'#1b2a3a',.55);ctx.fillRect(0,0,W,H);
    ctx.strokeStyle=fxMix(P.text,bg,.9);ctx.lineWidth=1;for(let gx=0;gx<W;gx+=60){ctx.beginPath();ctx.moveTo(gx,0);ctx.lineTo(gx,H);ctx.stroke()}for(let gy=0;gy<H;gy+=60){ctx.beginPath();ctx.moveTo(0,gy);ctx.lineTo(W,gy);ctx.stroke()}
    formationHeader(ctx,x,team,P,logos,140,P.text);
    const A={x:70,y:420,w:940,h:1020},f=formationData(x),ink=fxContrast(P.accent);
    ctx.strokeStyle=fxMix(P.text,bg,.3);ctx.lineWidth=8;reportRoundRect(ctx,A.x-12,A.y-12,A.w+24,A.h+24,30);ctx.stroke();
    pitchPaths(ctx,A,f.size,{color:fxMix(P.text,bg,.35),width:4});
    ctx.save();ctx.globalAlpha=.85;ctx.fillStyle=P.accent;ctx.font='700 34px Oswald, sans-serif';ctx.textAlign='left';ctx.fillText(f.scheme,A.x+20,A.y+A.h-26);ctx.restore();
    drawStarters(ctx,x,P,A,170,{token:true});
    drawBench(ctx,bench,P,1510,{token:true});formationFooter(ctx,P.accent);
  }else if(layout==='stadio'){
    // Stadio: campo in prospettiva, come visto dalla tribuna; i giocatori in fondo sono più piccoli
    const glow=ctx.createRadialGradient(W/2,H*.45,60,W/2,H*.45,1100);glow.addColorStop(0,fxMix(P.accent,bg,.55));glow.addColorStop(1,bg);ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
    formationHeader(ctx,x,team,P,logos,140,P.text);
    const f=formationData(x),top=470,bot=1430,tw=700,bw=1040,cx=W/2,pr=(u,v)=>{const w=tw+(bw-tw)*v;return [cx+(u-.5)*w,top+(bot-top)*(v*.82+v*v*.18)]};
    ctx.save();ctx.beginPath();[[0,0],[1,0],[1,1],[0,1]].forEach(([u,v],i)=>{const [a,b]=pr(u,v);i?ctx.lineTo(a,b):ctx.moveTo(a,b)});ctx.closePath();ctx.clip();
    for(let i=0;i<12;i++){const [,y0]=pr(.5,i/12),[,y1]=pr(.5,(i+1)/12);ctx.fillStyle=turf(i);ctx.fillRect(0,y0,W,y1-y0+1)}
    const sh=ctx.createLinearGradient(0,top,0,bot);sh.addColorStop(0,'rgba(0,0,0,.35)');sh.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=sh;ctx.fillRect(0,top,W,bot-top);ctx.restore();
    pitchPaths(ctx,{x:0,y:0,w:1,h:1},f.size,{color:'rgba(255,255,255,.8)',width:4,map:pr,asp:.75});
    const labels=fxLab(f.scheme,x),pos=formationPositions(f.scheme),k=fxScale(f.size);
    f.players.map((id,i)=>[id&&mbr(x,id),i]).filter(a=>a[0]&&pos[a[1]]).sort((a,b)=>pos[a[1]][1]-pos[b[1]][1]).forEach(([m,i])=>{const [u,v]=pos[i],[px2,py2]=pr(u,v),d=.74+.26*v,w=180*k*d;
      jerseyCard(ctx,m,px2,py2-w*.95,w,P,{keeper:labels[i]==='P',size:Math.round(w*.21),maxW:w*1.8})});
    drawBench(ctx,bench,P,1500);formationFooter(ctx,P.accent);
  }else if(layout==='meta'){
    // Mezzo campo: solo la nostra metà, ingrandita, con l'area di rigore in basso e il cerchio di centrocampo in alto
    const glow=ctx.createRadialGradient(W/2,H,60,W/2,H,1300);glow.addColorStop(0,fxMix(P.accent,bg,.5));glow.addColorStop(1,bg);ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
    formationHeader(ctx,x,team,P,logos,140,P.text);
    const A={x:40,y:420,w:1000,h:1040},f=formationData(x);
    ctx.save();reportRoundRect(ctx,A.x,A.y,A.w,A.h,0);ctx.clip();for(let i=0;i<8;i++){ctx.fillStyle=turf(i);ctx.fillRect(A.x+i*A.w/8,A.y,A.w/8+1,A.h)}
    const fade=ctx.createLinearGradient(0,A.y,0,A.y+220);fade.addColorStop(0,bg);fade.addColorStop(1,'rgba(0,0,0,0)');
    pitchPaths(ctx,{x:A.x,y:A.y-A.h,w:A.w,h:A.h*2},f.size,{color:'rgba(255,255,255,.75)',width:5});ctx.fillStyle=fade;ctx.fillRect(A.x,A.y,A.w,220);ctx.restore();
    drawStarters(ctx,x,P,{x:A.x+20,y:A.y+30,w:A.w-40,h:A.h-40},184,{});
    drawBench(ctx,bench,P,1530);formationFooter(ctx,P.accent);
  }else{
    // A colori: campo nei colori della squadra, righe bianche
    ctx.fillStyle=fxMix(P.accent,'#000000',.55);ctx.fillRect(0,0,W,H);
    formationHeader(ctx,x,team,P,logos,140,'#ffffff');
    const A={x:70,y:420,w:940,h:1000},f=formationData(x),c1=fxMix(P.accent,'#000000',.15),c2=fxMix(P.accent,'#000000',.28);
    ctx.save();ctx.shadowColor='rgba(0,0,0,.5)';ctx.shadowBlur=40;ctx.shadowOffsetY=16;ctx.fillStyle=c1;reportRoundRect(ctx,A.x,A.y,A.w,A.h,30);ctx.fill();ctx.restore();
    ctx.save();reportRoundRect(ctx,A.x,A.y,A.w,A.h,30);ctx.clip();for(let i=0;i<10;i++){ctx.save();ctx.translate(W/2,A.y+A.h/2);ctx.rotate(-Math.PI/4);ctx.fillStyle=i%2?c1:c2;ctx.fillRect(-900+i*180,-900,180,1800);ctx.restore()}
    pitchPaths(ctx,A,f.size,{color:'rgba(255,255,255,.8)',width:5});ctx.restore();
    drawStarters(ctx,x,{...P,shirt:'#ffffff',number:fxMix(P.accent,'#000000',.3)},A,172,{plate:'rgba(255,255,255,.95)',ink:fxMix(P.accent,'#000000',.5)});
    drawBench(ctx,bench,{...P,text:'#ffffff'},1490);formationFooter(ctx,'#ffffff');
  }
  return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Immagine non disponibile')),'image/png'));
}
function formationDefaults(team,base){const shirt=/^#[0-9a-f]{6}$/i.test(team.color||'')?team.color:base.accent,dark=fxContrast(shirt)==='#ffffff';return {...base,shirt,number:fxContrast(shirt),keeper:dark?'#f2c230':'#1d2026'}}
const FORMATION_COLORS=[['accent','Accento'],['background','Sfondo'],['text','Testo'],['shirt','Maglia'],['number','Numero'],['keeper','Portiere']];
async function previewFormation(id){
  const saved=S.matches.find(m=>m.id===id);if(!saved)return;const x={...saved,...matchDetail(saved)};
  document.getElementById('formation-dialog')?.remove();
  const picker=([k,l])=>`<label>${l}<input id="formation-${k}" type="color"></label>`;
  const dialog=document.createElement('dialog');dialog.id='formation-dialog';dialog.innerHTML=`<h2 style="margin:0">Condividi formazione</h2><p class="mu">Storia 9:16 con maglia, numero e soprannome dei titolari.</p><div class="seg" id="formation-layouts">${FORMATION_LAYOUTS.map(([k,n])=>`<button type="button" data-l="${k}">${n}</button>`).join('')}</div><fieldset class="report-colors"><legend>Colori dell’immagine</legend>${FORMATION_COLORS.slice(0,3).map(picker).join('')}</fieldset><fieldset class="report-colors"><legend>Colori delle maglie</legend>${FORMATION_COLORS.slice(3).map(picker).join('')}</fieldset><button id="formation-reset" class="s">Ripristina lo stile del profilo</button><p id="formation-status">Generazione immagine…</p><div id="formation-image"></div><div class="row"><button id="formation-share" class="p" disabled>Condividi immagine</button><button id="formation-download" disabled>Scarica PNG</button><button id="formation-close">Chiudi</button></div>`;
  document.body.append(dialog);const q=s=>dialog.querySelector(s);q('#formation-close').onclick=()=>dialog.close();dialog.showModal();let url,file,version=0;
  dialog.addEventListener('close',()=>{version++;if(url)URL.revokeObjectURL(url);dialog.remove()},{once:true});
  const team=S.teams.find(t=>t.id===x.tid)||{},defaults=formationDefaults(team,await reportPalette(team));
  const pref=teamShareStyle(team,'formation');
  let layout=FORMATION_LAYOUTS.some(([k])=>k===pref.layout)?pref.layout:'campo';
  const setColors=c=>{for(const [k] of FORMATION_COLORS)q('#formation-'+k).value=/^#[0-9a-f]{6}$/i.test(c[k]||'')?c[k]:defaults[k]};setColors(pref.palette||defaults);
  const markLayout=()=>dialog.querySelectorAll('#formation-layouts button').forEach(b=>b.classList.toggle('on',b.dataset.l===layout));markLayout();
  const filename='formazione-'+x.date+'-'+String(x.opp||'').replace(/[^a-zA-Z0-9à-ÿ_-]/g,'-')+'.png';
  const download=()=>{if(!url)return;const a=document.createElement('a');a.href=url;a.download=filename;a.click()};q('#formation-download').onclick=download;
  const renderImage=async()=>{const v=++version;try{
    const palette=Object.fromEntries(FORMATION_COLORS.map(([k])=>[k,q('#formation-'+k).value]));
    const blob=await formationStoryBlob(x,{palette,layout});if(v!==version||!dialog.open)return;const old=url;url=URL.createObjectURL(blob);if(old)URL.revokeObjectURL(old);file=new File([blob],filename,{type:'image/png'});
    const img=new Image();img.src=url;img.alt='Formazione contro '+(x.opp||'avversario');img.style.cssText='display:block;height:min(60vh,640px);width:auto;max-width:100%;margin:0 auto;border-radius:12px';q('#formation-image').replaceChildren(img);
    const share=!!navigator.canShare?.({files:[file]});q('#formation-status').textContent=share?'Immagine pronta: puoi condividerla e scegliere Instagram.':'Immagine pronta. Scarica il PNG per pubblicarlo nelle storie.';q('#formation-share').disabled=false;q('#formation-download').disabled=false;q('#formation-share').textContent=share?'Condividi immagine':'Salva immagine';
    q('#formation-share').onclick=async()=>{if(!share)return download();try{await navigator.share({files:[file],title:'Formazione - '+(x.opp||'')})}catch(e){if(e.name!=='AbortError')q('#formation-status').textContent='Condivisione non riuscita. Usa Scarica PNG.'}}}catch{if(v===version)q('#formation-status').textContent='Impossibile generare l’immagine.'}};
  dialog.querySelectorAll('#formation-layouts button').forEach(b=>b.onclick=()=>{layout=b.dataset.l;markLayout();renderImage()});
  FORMATION_COLORS.forEach(([k])=>q('#formation-'+k).addEventListener('input',renderImage));q('#formation-reset').onclick=()=>{setColors(pref.palette||defaults);renderImage()};await renderImage();
}
// ===== Risultato: storia 1080×1920 con maglie, nello stile della formazione =====
const RESULT_LAYOUTS=[['campo','Campo'],['lavagna','Lavagna'],['spogliatoio','Spogliatoio'],['poster','Poster'],['tabellone','Tabellone'],['giornale','Giornale'],['minimal','Essenziale']];
function resultData(x){
  const st=x.stats||{},mem=id=>{const m=mbr(x,id);return m&&m.tid===x.tid&&m.role==='giocatore'?m:undefined};
  const all=Object.keys(st).map(id=>({m:mem(id),g:+st[id].g||0,a:+st[id].a||0,y:+st[id].y||0,r:+st[id].r||0})).filter(e=>e.m);
  const present=(x.present||[]).map(mem).filter(Boolean),b=typeof mvp==='function'?mvp(x):null;
  if(isInh(x)){const sd=x.side||{};all.forEach(e=>{const s=sd[e.m.id];if(s)e.m={...e.m,nick:e.m.nick+' ('+SDN[s]+')'}})}
  return {inh:isInh(x),cards:{y:all.filter(e=>e.y>0).map(e=>e.m.nick+(e.y>1?' ×'+e.y:'')),r:all.filter(e=>e.r>0).map(e=>e.m.nick+(e.r>1?' ×'+e.r:''))},gf:+x.gf||0,ga:+x.ga||0,played:!!x.played,present,
    scorers:all.filter(e=>e.g>0).sort((p,q)=>q.g-p.g||q.a-p.a),assists:all.filter(e=>e.a>0&&!e.g).sort((p,q)=>q.a-p.a),
    keeper:present.filter(m=>(+(st[m.id]||{}).gs||0)+(+(st[m.id]||{}).ps||0)>0).sort((p,q)=>(+st[q.id].gs||0)+(+st[q.id].ps||0)-(+st[p.id].gs||0)-(+st[p.id].ps||0))[0]||present.find(m=>m.pos==='P')||null,mvp:b&&b.m&&b.m.role==='giocatore'?b.m:null};
}
function resultOutcome(R){if(R.inh&&R.played)return R.gf===R.ga?{label:'PAREGGIO',color:'#f5c518',foot:'Bella partitella'}:{label:R.gf>R.ga?'VINCONO I CHIARI':'VINCONO GLI SCURI',color:'#2fbf71',foot:'Bella partitella'};return !R.played?{label:'DA GIOCARE',color:'#8b95a3',foot:'Forza ragazzi'}:R.gf>R.ga?{label:'VITTORIA',color:'#2fbf71',foot:'Che squadra!'}:R.gf<R.ga?{label:'SCONFITTA',color:'#e5484d',foot:'Ci rifaremo'}:{label:'PAREGGIO',color:'#f5c518',foot:'Si va avanti'}}
function resultFigures(R){
  const f=[];if(!R.played)return f;const star=!!R.mvp&&!!R.keeper&&R.mvp.id===R.keeper.id;
  if(R.keeper)f.push({m:R.keeper,keeper:true,star,role:(star?'MVP · ':'')+(R.ga===0?'PORTA INVIOLATA':R.ga+(R.ga===1?' GOL SUBITO':' GOL SUBITI'))});
  if(R.mvp&&!star)f.push({m:R.mvp,star:true,role:'MVP'});
  return f;
}
const scorerItems=(R,max)=>R.scorers.slice(0,max).map(e=>({m:e.m,g:e.g,role:e.g+' GOL'+(e.a?' · '+e.a+' ASSIST':'')}));
function drawBall(ctx,cx,cy,r){
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='rgba(0,0,0,.45)';ctx.lineWidth=Math.max(2,r*.12);ctx.stroke();
  ctx.fillStyle='#111';ctx.beginPath();for(let i=0;i<5;i++){const a=-Math.PI/2+i*2*Math.PI/5;ctx[i?'lineTo':'moveTo'](cx+Math.cos(a)*r*.48,cy+Math.sin(a)*r*.48)}ctx.closePath();ctx.fill();
}
function drawStar(ctx,cx,cy,r){ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,d=i%2?r*.45:r;ctx[i?'lineTo':'moveTo'](cx+Math.cos(a)*d,cy+Math.sin(a)*d)}ctx.closePath()}
// Maglia con soprannome e ruolo + pallone (gol) o stella (MVP) sulla manica sinistra.
function rJersey(ctx,it,cx,top,w,P,o={}){
  const bottom=jerseyCard(ctx,it.m,cx,top,w,P,{...o,keeper:it.keeper,role:it.role}),r=w*.13,bx=cx-.36*w,by=top+.115*w;
  if(it.g){drawBall(ctx,bx,by,r);if(it.g>1){ctx.fillStyle=P.accent;ctx.beginPath();ctx.arc(bx+r*.9,by+r*.9,r*.68,0,Math.PI*2);ctx.fill();ctx.fillStyle=fxContrast(P.accent);ctx.font=`700 ${Math.round(r*.95)}px Oswald, sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it.g,bx+r*.9,by+r*.95);ctx.textBaseline='alphabetic'}}
  if(it.star){ctx.fillStyle='#ffd54a';drawStar(ctx,bx,by,r*1.25);ctx.fill();ctx.strokeStyle='rgba(0,0,0,.4)';ctx.lineWidth=3;ctx.stroke()}
  return bottom;
}
// Dispone le maglie su una o due file centrate; restituisce il bordo inferiore.
function placeResult(ctx,items,P,area,o={}){
  const n=items.length,cx0=area.x+area.w/2;ctx.textAlign='center';
  if(!n){ctx.fillStyle=P.text;ctx.globalAlpha=.6;ctx.font='500 30px Oswald, sans-serif';ctx.fillText(o.empty||'',cx0,area.y+50);ctx.globalAlpha=1;return area.y+80}
  const per=n<=(o.maxRow||3)?n:Math.ceil(n/2),w=o.w||(per<=2?230:per===3?205:175),gap=Math.min(area.w/per,w*1.55);let y=area.y,bottom=y;
  for(let i=0;i<n;i+=per){const row=items.slice(i,i+per),x0=cx0-(row.length-1)*gap/2;
    row.forEach((it,k)=>{bottom=Math.max(bottom,rJersey(ctx,it,x0+k*gap,y,w,P,{plate:o.plate,ink:o.ink,size:Math.round(w*.16),maxW:gap*.92}))});y=bottom+(o.rowGap||26)}
  if(o.more>0){ctx.textAlign='center';ctx.fillStyle=P.text;ctx.font='500 26px Oswald, sans-serif';ctx.fillText('+'+o.more+' ALTRI',cx0,bottom+36);bottom+=44}
  return bottom;
}
function resultLabel(ctx,text,y,color){ctx.textAlign='center';ctx.fillStyle=color;ctx.globalAlpha=.85;ctx.font='700 26px Oswald, sans-serif';if('letterSpacing' in ctx)ctx.letterSpacing='6px';ctx.fillText(text,540,y);if('letterSpacing' in ctx)ctx.letterSpacing='0px';ctx.globalAlpha=1}
function drawScore(ctx,R,P,cx,base,size,ink,dash){
  ctx.textBaseline='alphabetic';ctx.font=`700 ${size}px Oswald, sans-serif`;ctx.fillStyle=ink;
  ctx.textAlign='right';ctx.fillText(R.played?R.gf:'–',cx-size*.24,base);ctx.textAlign='left';ctx.fillText(R.played?R.ga:'–',cx+size*.24,base);
  ctx.fillStyle=dash||P.accent;ctx.fillRect(cx-size*.12,base-size*.36,size*.24,size*.07);ctx.textAlign='center';
}
function drawPill(ctx,O,cx,cy,size){ctx.font=`700 ${size}px Oswald, sans-serif`;ctx.textAlign='center';const w=ctx.measureText(O.label).width+size*2.2,h=size*1.9;ctx.fillStyle=O.color;reportRoundRect(ctx,cx-w/2,cy-h/2,w,h,h/2);ctx.fill();ctx.fillStyle='#101216';ctx.fillText(O.label,cx,cy+size*.36)}
function resultReport(ctx,x,R,P,top,limit,o={}){
  const L=170,Rt=910,nick=id=>(mbr(x,id)||{}).nick||'?',known=id=>!!mbr(x,id),
    evx=x.events||[],stx=x.stats||{},goalRows=[],cardRows=[],saveRows=[];
  const MIN=o.minutes!==false&&!lvNoMin(evx),up=t=>String(t||'').toUpperCase();
  if(MIN){
    // Con i minuti: una riga per evento, in ordine di partita. Eventi senza cronaca: una riga con il numero.
    R.scorers.forEach(e=>{const id=String(e.m.id);let c=0;
      evx.forEach((v,i)=>{if(v.k==='g'&&String(v.p)===id&&c<e.g){c++;goalRows.push({k:'g',name:up(e.m.nick||e.m.name),bt:v.m?v.m+"'":'•',i,as:v.a?up(nick(v.a)):''})}});
      if(e.g>c)goalRows.push({k:'g',name:up(e.m.nick||e.m.name),bt:String(e.g-c),i:1e6,as:''})});
    evx.forEach((v,i)=>{
      if((v.k==='y'||v.k==='r')&&known(v.p))cardRows.push({k:v.k,name:up(nick(v.p)),bt:v.m?v.m+"'":'•',i});
      else if(v.k==='ps')saveRows.push({k:'ps',name:known(v.gk)?up(nick(v.gk)):'PORTIERE',bt:v.m?v.m+"'":'•',i});
    });
    // Eventi inseriti a mano (solo statistiche, senza cronaca): restano visibili, senza minuto.
    Object.keys(stx).forEach(id=>{if(!known(id))return;
      for(const k of ['y','r']){const have=evx.filter(v=>v.k===k&&String(v.p)===String(id)).length;for(let c=have;c<(+stx[id][k]||0);c++)cardRows.push({k,name:up(nick(id)),bt:'•',i:1e6})}
      const hs=evx.filter(v=>v.k==='ps'&&String(v.gk)===String(id)).length;for(let c=hs;c<(+stx[id].ps||0);c++)saveRows.push({k:'ps',name:up(nick(id)),bt:'•',i:1e6})});
    [goalRows,cardRows,saveRows].forEach(a=>a.sort((p,q)=>p.i-q.i));
  }else{
    // Senza minuti: una riga per giocatore, con il numero di gol / cartellini / parate e gli assist.
    R.scorers.forEach(e=>{const id=String(e.m.id),as=evx.filter(v=>v.k==='g'&&String(v.p)===id&&v.a).map(v=>up(nick(v.a)));
      goalRows.push({k:'g',name:up(e.m.nick||e.m.name),bt:String(e.g),as:as.join(', ')})});
    const cnt=n=>n>1?'×'+n:'';
    for(const k of ['y','r'])Object.keys(stx).forEach(id=>{const n=+stx[id][k]||0;if(n>0&&known(id))cardRows.push({k,name:up(nick(id)),bt:cnt(n)})});
    Object.keys(stx).forEach(id=>{const n=+stx[id].ps||0;if(n>0&&known(id))saveRows.push({k:'ps',name:up(nick(id)),bt:cnt(n)})});
  }
  const secs=[{t:'MARCATORI',rows:goalRows,hid:0},{t:spw('cards',x).toUpperCase(),rows:cardRows,hid:0},{t:'RIGORI PARATI',rows:saveRows,hid:0}].filter((q,n)=>n===0||q.rows.length);
  const rh=r=>r.k==='g'?(r.as?94:64):54;
  // Altezza totale per un certo numero di colonne e scala.
  const secH=(q,cols,sc,first)=>{
    let h=first?34:72;
    if(!q.rows.length)h+=80;
    else if(cols===1)h+=q.rows.reduce((a,r)=>a+rh(r)*sc,0);
    else for(let i=0;i<q.rows.length;i+=2)h+=Math.max(rh(q.rows[i]),q.rows[i+1]?rh(q.rows[i+1]):0)*sc;
    return h+(q.hid?44:0)};
  const total=(cols,sc)=>secs.reduce((a,q,n)=>a+secH(q,cols,sc,n===0),0),avail=limit-top;
  // Prima si prova a stare in una colonna, poi si rimpicciolisce, poi due colonne: tutti gli eventi restano visibili.
  const tries=[[1,1],[1,.9],[1,.8],[1,.7],[2,.9],[2,.8],[2,.7],[2,.6],[2,.5]];
  let pick=tries.find(([c,sc])=>total(c,sc)<=avail);
  if(!pick){pick=tries[tries.length-1];
    // Ultima risorsa (centinaia di eventi): si nasconde l'ultimo evento della sezione più lunga con "+N ALTRI".
    while(total(pick[0],pick[1])>avail){const q=secs.reduce((a,b)=>(b.rows.length>a.rows.length?b:a),secs[0]);if(q.rows.length<=1)break;q.rows.pop();q.hid++}}
  const [cols,sc]=pick,gap=30,cw=cols===1?Rt-L:(Rt-L-gap)/2,f=(w,px)=>`${w} ${(px*sc).toFixed(1)}px Oswald, sans-serif`;
  const fa=(wt,px)=>`${wt} ${px.toFixed(1)}px Oswald, sans-serif`;
  // Nome sempre per intero: prima si rimpicciolisce un po', poi va su due righe (se ha spazi), in ultimo si riduce ancora.
  const fitName=(text,px,w,wt,twoOk)=>{
    const meas=(p,t=text)=>{ctx.font=fa(wt,p);return ctx.measureText(t).width};
    if(meas(px)<=w)return {px,lines:[text]};
    if(meas(px*.8)<=w)return {px:px*.8,lines:[text]};
    if(twoOk&&/\s/.test(text.trim())){const p2=px*.62,ls=wrapReport(ctx,text,w);
      if(ls.length<=2&&text.split(/\s+/).every(wd=>meas(p2,wd)<=w)&&ls.every(l=>meas(p2,l)<=w))return {px:p2,lines:ls}}
    let p=px*.8;while(p>px*.4&&meas(p)>w)p*=.95;ctx.font=fa(wt,p);return {px:p,lines:[reportFit(ctx,text,w)]}};
  const drawRow=(r,cx,y,h)=>{
    ctx.textAlign='left';
    const bt=r.bt||'',big=r.k==='g';
    ctx.font=f('700',big?32:28);const bw=bt?Math.max((big?56:52)*sc,ctx.measureText(bt).width+(big?28:26)*sc):0,bh=(big?52:44)*sc;
    const nx=cx+(big?68:52)*sc,maxW=cw-(nx-cx)-bw-(bt?14*sc:0);
    if(big){drawBall(ctx,cx+26*sc,y+30*sc,22*sc)}
    else if(r.k==='ps'){ctx.fillStyle='#2fbf71';reportRoundRect(ctx,cx,y+6*sc,38*sc,38*sc,19*sc);ctx.fill();ctx.fillStyle='#101216';ctx.font=f('700',24);ctx.textAlign='center';ctx.fillText('P',cx+19*sc,y+33*sc)}
    else{ctx.fillStyle=r.k==='y'?'#f5c518':'#e5484d';reportRoundRect(ctx,cx+5*sc,y+6*sc,28*sc,38*sc,5*sc);ctx.fill()}
    ctx.textAlign='left';ctx.fillStyle=P.text;
    const bp=(big?42:30)*sc,nf=fitName(r.name,bp,maxW,big?'700':'500',true),two=nf.lines.length>1;
    ctx.font=fa(big?'700':'500',nf.px);
    if(two){const sp=nf.px*1.06,c=(big?30:25)*sc,b1=c-sp/2+nf.px*.35;nf.lines.forEach((l,k)=>ctx.fillText(l,nx,y+b1+k*sp))}
    else ctx.fillText(nf.lines[0],nx,y+(big?43:36)*sc);
    if(big&&r.as){const aw=cw-(nx-cx)-14*sc,af=fitName('ASSIST: '+r.as,24*sc,aw,'500',false);ctx.globalAlpha=.7;ctx.font=fa('500',af.px);ctx.fillText(af.lines[0],nx,y+(two?76:70)*sc);ctx.globalAlpha=1}
    if(bt){ctx.font=f('700',big?32:28);ctx.fillStyle=P.accent;reportRoundRect(ctx,cx+cw-bw,y+(big?4:3)*sc,bw,bh,bh/2);ctx.fill();
      ctx.fillStyle=fxContrast(P.accent);ctx.textAlign='center';ctx.fillText(bt,cx+cw-bw/2,y+(big?41:34)*sc)}
    if(big){ctx.fillStyle=P.text;ctx.globalAlpha=.15;ctx.fillRect(cx,y+h*sc-6*sc,cw,2);ctx.globalAlpha=1}};
  let y=top;
  secs.forEach((q,n)=>{
    if(n===0){resultLabel(ctx,q.t,y,P.text);y+=34}else{y+=28;resultLabel(ctx,q.t,y+22,P.text);y+=44}
    if(!q.rows.length){ctx.textAlign='center';ctx.fillStyle=P.text;ctx.globalAlpha=.6;ctx.font='500 30px Oswald, sans-serif';ctx.fillText(o.empty||'',540,y+40);ctx.globalAlpha=1;y+=80}
    else for(let i=0;i<q.rows.length;i+=cols){
      const pair=q.rows.slice(i,i+cols),h=Math.max(...pair.map(rh));
      pair.forEach((r,k)=>drawRow(r,L+k*(cw+gap),y,h));y+=h*sc}
    if(q.hid){ctx.textAlign='center';ctx.fillStyle=P.text;ctx.globalAlpha=.8;ctx.font='500 26px Oswald, sans-serif';ctx.fillText('+'+q.hid+' ALTRI',540,y+30);ctx.globalAlpha=1;y+=44}});
  return y;
}
function resultPresent(ctx,R,P,top){
  const names=R.present.map(m=>m.nick).join(' · ');if(!names)return top;
  resultLabel(ctx,'PRESENTI · '+R.present.length,top,P.text);ctx.font='500 28px Oswald, sans-serif';ctx.fillStyle=P.text;ctx.globalAlpha=.8;ctx.textAlign='center';
  const ls=wrapReport(ctx,names,900).slice(0,3);ls.forEach((l,i)=>ctx.fillText(l,540,top+44+i*40));ctx.globalAlpha=1;return top+44+ls.length*40;
}
async function resultStoryBlob(x,options={}){if(isInh(x))x={...x,opp:'Scuri',oppLogo:''};
  if(document.fonts){await Promise.all([document.fonts.load('700 150px Oswald'),document.fonts.load('500 30px Oswald'),ensureCaveat()]).catch(()=>{});await document.fonts.ready;}
  const team=(t=>isInh(x)?{...t,name:'Chiari',logo:''}:t)(reportLines(x).team),W=1080,H=1920,canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');canvas.width=W;canvas.height=H;
  const P=options.palette||formationDefaults(team,await reportPalette(team)),layout=options.layout||'campo',R=resultData(x),O=resultOutcome(R),bg=P.background;
  const logos=await Promise.all([reportLogo(team.logo),reportLogo(x.oppLogo)]),kick=kindLbl(x).toUpperCase().slice(0,28);
  const empty=R.played?(R.gf>0?'MARCATORI NON REGISTRATI':'NESSUN GOL A REFERTO'):'PARTITA DA GIOCARE',pres=top=>options.full?resultPresent(ctx,R,P,top):top;
  ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  if(layout==='campo'||layout==='lavagna'){
    const chalk=layout==='lavagna',px=chalk?60:80,py=420,pw=chalk?960:920,ph=chalk?1000:980,cy=py+ph/2;
    if(chalk){ctx.fillStyle=P.text;ctx.globalAlpha=.07;for(let gx=30;gx<W;gx+=44)for(let gy=30;gy<H;gy+=44){ctx.beginPath();ctx.arc(gx,gy,2,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1}
    else{const glow=ctx.createRadialGradient(W/2,0,60,W/2,0,1100);glow.addColorStop(0,P.accent);glow.addColorStop(1,'rgba(0,0,0,0)');ctx.globalAlpha=.35;ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1}
    formationHeader(ctx,x,team,P,logos,140,P.text,true,kick);
    if(!chalk){ctx.save();reportRoundRect(ctx,px,py,pw,ph,30);ctx.clip();for(let i=0;i<10;i++){ctx.fillStyle=turf(i);ctx.fillRect(px,py+i*ph/10,pw,ph/10+1)}
      const v=ctx.createRadialGradient(W/2,cy,200,W/2,cy,720);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.35)');ctx.fillStyle=v;ctx.fillRect(px,py,pw,ph);pitchLines(ctx,px,py,pw,ph,'rgba(255,255,255,.75)',5,isInh(x)?5:matchSize(x));ctx.restore()}
    else{ctx.save();ctx.setLineDash([18,14]);pitchLines(ctx,px,py,pw,ph,fxMix(P.text,bg,.7),4,isInh(x)?5:matchSize(x));ctx.restore()}
    const pt=chalk?py+325:py+290;ctx.save();ctx.globalAlpha=chalk?.88:1;ctx.fillStyle=chalk?bg:'rgba(8,10,12,.55)';reportRoundRect(ctx,120,pt,840,py+ph-30-pt,28);ctx.fill();ctx.restore();
    if(chalk){drawScore(ctx,R,P,W/2,py+230,240,P.text);drawPill(ctx,O,W/2,py+290,32)}
    else{ctx.fillStyle='rgba(8,10,12,.8)';reportRoundRect(ctx,170,py+25,740,210,34);ctx.fill();ctx.strokeStyle=P.accent;ctx.lineWidth=4;ctx.stroke();drawScore(ctx,R,P,W/2,py+190,170,P.text);drawPill(ctx,O,W/2,py+235,30)}
    resultReport(ctx,x,R,P,pt+46,py+ph-50,{empty,minutes:options.minutes});pres(1480);formationFooter(ctx,P.accent,1838,O.foot);
  }else if(layout==='spogliatoio'){
    for(let i=0;i<W;i+=180){ctx.fillStyle=i/180%2?'rgba(255,255,255,.035)':'rgba(0,0,0,.12)';ctx.fillRect(i,0,180,H);ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(i,0,3,H)}
    const shade=ctx.createLinearGradient(0,0,0,H);shade.addColorStop(0,'rgba(0,0,0,.35)');shade.addColorStop(.4,'rgba(0,0,0,0)');shade.addColorStop(1,'rgba(0,0,0,.4)');ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
    formationHeader(ctx,x,team,P,logos,140,P.text,true,kick);
    const ink=fxContrast(P.accent);ctx.fillStyle=P.accent;reportRoundRect(ctx,190,410,700,220,30);ctx.fill();ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=5;ctx.stroke();
    drawScore(ctx,R,P,W/2,570,170,ink,ink);drawPill(ctx,O,W/2,632,30);
    resultReport(ctx,x,R,P,730,1500,{empty,minutes:options.minutes});pres(1540);formationFooter(ctx,P.accent,1838,O.foot);
  }else if(layout==='tabellone'){
    // Tabellone luminoso: cifre ambra su pannello scuro, come il segnapunti del palazzetto
    ctx.fillStyle='#07090c';ctx.fillRect(0,0,W,H);const amber='#ffb020',PL={...P,text:'#f2f4f7',background:'#07090c'};
    ctx.fillStyle='rgba(255,176,32,.07)';for(let gx=20;gx<W;gx+=28)for(let gy=20;gy<H;gy+=28){ctx.beginPath();ctx.arc(gx,gy,2.4,0,Math.PI*2);ctx.fill()}
    ctx.textAlign='center';ctx.fillStyle=amber;ctx.font='700 34px Oswald, sans-serif';if('letterSpacing' in ctx)ctx.letterSpacing='10px';ctx.fillText(kick,W/2,150);if('letterSpacing' in ctx)ctx.letterSpacing='0px';
    ctx.fillStyle='#f2f4f7';ctx.globalAlpha=.8;ctx.font='500 28px Oswald, sans-serif';ctx.fillText(reportFit(ctx,[dt(x.date).f,matchPlace(x)].filter(Boolean).join('   ·   ').toUpperCase(),900),W/2,200);ctx.globalAlpha=1;
    ctx.fillStyle='#111419';reportRoundRect(ctx,60,260,960,640,36);ctx.fill();ctx.strokeStyle='#2a2f38';ctx.lineWidth=10;ctx.stroke();
    const side=(name,img,cx)=>{if(img){const r=Math.min(110/img.width,110/img.height);ctx.drawImage(img,cx-img.width*r/2,330-img.height*r/2,img.width*r,img.height*r)}
      ctx.fillStyle='#f2f4f7';ctx.font=`700 ${fitFormationName(ctx,name.toUpperCase(),380,46,26)}px Oswald, sans-serif`;ctx.textAlign='center';ctx.fillText(name.toUpperCase(),cx,img?440:400)};
    side(team.name||'NOI',logos[0],290);side(x.opp||'OSPITI',logos[1],790);
    for(const [v,cx] of [[R.played?R.gf:'–',290],[R.played?R.ga:'–',790]]){ctx.fillStyle='#050608';reportRoundRect(ctx,cx-170,480,340,300,22);ctx.fill();
      ctx.save();ctx.shadowColor=amber;ctx.shadowBlur=40;ctx.fillStyle=amber;ctx.font='700 250px Oswald, sans-serif';ctx.textAlign='center';ctx.fillText(v,cx,730);ctx.restore()}
    ctx.fillStyle=amber;ctx.beginPath();ctx.arc(W/2,590,12,0,Math.PI*2);ctx.arc(W/2,670,12,0,Math.PI*2);ctx.fill();
    drawPill(ctx,O,W/2,845,30);
    resultReport(ctx,x,R,PL,980,1700,{empty,minutes:options.minutes});if(options.full)resultPresent(ctx,R,PL,1730);
    ctx.fillStyle=amber;ctx.font='700 30px Oswald, sans-serif';ctx.textAlign='center';if('letterSpacing' in ctx)ctx.letterSpacing='10px';ctx.fillText(R.played?'FINALE':'PROSSIMA PARTITA',W/2,1860);if('letterSpacing' in ctx)ctx.letterSpacing='0px';
  }else if(layout==='giornale'){
    // Prima pagina di giornale: carta chiara, titolone con l'esito, risultato e tabellino
    const paper='#f3efe6',ink='#151515',PG={...P,text:ink,background:paper};ctx.fillStyle=paper;ctx.fillRect(0,0,W,H);
    ctx.fillStyle='rgba(0,0,0,.035)';for(let i=0;i<2600;i++){ctx.fillRect((i*733)%W,(i*389)%H,2,2)}
    ctx.textAlign='center';ctx.fillStyle=ink;ctx.font='700 30px Oswald, sans-serif';if('letterSpacing' in ctx)ctx.letterSpacing='12px';ctx.fillText('EDIZIONE STRAORDINARIA',W/2,110);if('letterSpacing' in ctx)ctx.letterSpacing='0px';
    const mast=(isInh(x)?'Partitella':team.name||'La nostra squadra').toUpperCase();ctx.font=`700 ${fitFormationName(ctx,mast,960,92,44)}px Oswald, sans-serif`;ctx.fillText(mast,W/2,215);
    ctx.fillRect(60,245,960,8);ctx.fillRect(60,262,960,3);
    ctx.font='500 28px Oswald, sans-serif';ctx.fillText(reportFit(ctx,[dt(x.date).f,kick,matchPlace(x)].filter(Boolean).join('   ·   ').toUpperCase(),940),W/2,305);ctx.fillRect(60,325,960,3);
    const head=R.played?(R.gf>R.ga?'VITTORIA!':R.gf<R.ga?'SCONFITTA':'PAREGGIO'):'SI GIOCA!';ctx.fillStyle=R.played&&R.gf>R.ga?P.accent:ink;
    ctx.font=`700 ${fitFormationName(ctx,head,960,230,120)}px Oswald, sans-serif`;ctx.fillText(head,W/2,560);
    ctx.fillStyle=ink;const line=(team.name||'Noi')+'  '+(R.played?R.gf+' – '+R.ga:'vs')+'  '+(x.opp||'');ctx.font=`700 ${fitFormationName(ctx,line,960,76,40)}px Oswald, sans-serif`;ctx.fillText(line,W/2,680);
    ctx.font='italic 500 34px Georgia, serif';ctx.globalAlpha=.8;ctx.fillText(reportFit(ctx,R.scorers.length?'Decidono '+R.scorers.slice(0,3).map(e=>e.m.nick).join(', ')+(R.scorers.length>3?' e altri':''):O.foot,940),W/2,745);ctx.globalAlpha=1;
    ctx.fillRect(60,790,960,3);
    resultReport(ctx,x,R,PG,850,1650,{empty,minutes:options.minutes});if(options.full)resultPresent(ctx,R,PG,1680);
    ctx.fillRect(60,1790,960,3);ctx.font='italic 500 34px Georgia, serif';ctx.fillText(O.foot,W/2,1850);
  }else if(layout==='minimal'){
    // Essenziale: solo il risultato enorme, i nomi delle squadre e i marcatori
    ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);ctx.textAlign='center';
    ctx.fillStyle=P.accent;ctx.font='700 30px Oswald, sans-serif';if('letterSpacing' in ctx)ctx.letterSpacing='10px';ctx.fillText(kick,W/2,200);if('letterSpacing' in ctx)ctx.letterSpacing='0px';
    ctx.fillStyle=P.text;ctx.globalAlpha=.7;ctx.font='500 28px Oswald, sans-serif';ctx.fillText(dt(x.date).f.toUpperCase(),W/2,250);ctx.globalAlpha=1;
    ctx.font='700 420px Oswald, sans-serif';ctx.fillStyle=P.text;ctx.textAlign='right';ctx.fillText(R.played?R.gf:'–',W/2-60,720);ctx.textAlign='left';ctx.fillText(R.played?R.ga:'–',W/2+60,720);
    ctx.fillStyle=P.accent;ctx.fillRect(W/2-22,520,44,14);
    ctx.fillStyle=P.text;ctx.textAlign='center';for(const [nm,cx] of [[team.name||'Noi',W/2-230],[x.opp||'',W/2+230]]){ctx.font=`700 ${fitFormationName(ctx,nm.toUpperCase(),420,44,24)}px Oswald, sans-serif`;ctx.fillText(nm.toUpperCase(),cx,800)}
    ctx.fillStyle=O.color;ctx.font='700 40px Oswald, sans-serif';if('letterSpacing' in ctx)ctx.letterSpacing='12px';ctx.fillText(O.label,W/2,890);if('letterSpacing' in ctx)ctx.letterSpacing='0px';
    ctx.fillStyle=P.text;ctx.globalAlpha=.2;ctx.fillRect(W/2-200,940,400,3);ctx.globalAlpha=1;
    resultReport(ctx,x,R,P,1010,1720,{empty,minutes:options.minutes});if(options.full)resultPresent(ctx,R,P,1740);
  }else{
    const ink=fxContrast(P.accent);ctx.fillStyle=P.accent;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(W,0);ctx.lineTo(W,560);ctx.lineTo(0,720);ctx.closePath();ctx.fill();
    ctx.save();ctx.globalAlpha=.12;ctx.fillStyle=ink;ctx.font='700 300px Oswald, sans-serif';ctx.textAlign='left';ctx.fillText('FULL',-20,330);ctx.fillText('TIME',560,640);ctx.restore();
    ctx.fillStyle=bg;ctx.beginPath();ctx.moveTo(0,736);ctx.lineTo(W,576);ctx.lineTo(W,592);ctx.lineTo(0,752);ctx.closePath();ctx.globalAlpha=.6;ctx.fill();ctx.globalAlpha=1;
    ctx.save();ctx.translate(W/2,150);ctx.rotate(-.05);ctx.fillStyle=ink;ctx.textAlign='center';ctx.font='700 italic 110px Caveat, cursive';ctx.fillText(R.played?'Result':'Matchday',0,0);ctx.restore();
    formationHeader(ctx,x,team,P,logos,210,ink,false,kick);
    drawScore(ctx,R,P,W/2,870,220,P.text,P.accent);drawPill(ctx,O,W/2,940,32);
    const b=resultReport(ctx,x,R,P,1030,1760,{empty,minutes:options.minutes});if(options.full&&b+40<1660)resultPresent(ctx,R,P,b+40);formationFooter(ctx,P.accent,1850,O.foot);
  }
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Immagine non disponibile')),'image/png'));
}
async function previewMatch(id){
  document.getElementById('report-dialog')?.close();
  const picker=([k,l])=>`<label>${l}<input id="report-${k}" type="color"></label>`,dialog=document.createElement('dialog');dialog.id='report-dialog';
  dialog.innerHTML=`<h2 style="margin:0">Condividi risultato</h2><p class="mu">Storia 9:16 con risultato, elenco marcatori e cartellini, nello stesso stile della formazione.</p><div class="seg" id="report-layouts">${RESULT_LAYOUTS.map(([k,n])=>`<button type="button" data-l="${k}">${n}</button>`).join('')}</div><fieldset class="report-colors"><legend>Colori dell’immagine</legend>${FORMATION_COLORS.slice(0,3).map(picker).join('')}</fieldset><fieldset class="report-colors" style="display:none"><legend>Colori delle maglie</legend>${FORMATION_COLORS.slice(3).map(picker).join('')}</fieldset><button id="report-reset" class="s">Ripristina lo stile del profilo</button><label class="report-full"><input id="report-min" type="checkbox"> Mostra i minuti di gol e cartellini</label><p class="mu" style="margin:-6px 0 8px">Se lo togli, i gol e i cartellini dello stesso giocatore sono raggruppati in una riga sola: utile nelle partite con tanti eventi.</p><label class="report-full"><input id="report-full" type="checkbox"> Mostra anche l’elenco dei presenti</label><p id="report-status" role="status">Generazione immagine…</p><div id="report-image" aria-busy="true"></div><div class="row"><button id="report-share" class="p" disabled>Condividi immagine</button><button id="report-download" disabled>Scarica PNG</button><button id="report-close">Chiudi</button></div>`;
  document.body.append(dialog);const q=s=>dialog.querySelector(s);q('#report-close').onclick=()=>dialog.close();dialog.showModal();
  let url,file,version=0;dialog.addEventListener('close',()=>{version++;if(url)URL.revokeObjectURL(url);dialog.remove()},{once:true});
  try{
    const saved=S.matches.find(m=>m.id===id),x=editOn()?{id,...collectMatch(id),location:v('el'),time:v('eh'),field:v('ec')}:{...saved,...matchDetail(saved)};
    const team=S.teams.find(t=>t.id===x.tid)||{},defaults=formationDefaults(team,await reportPalette(team));if(!dialog.open)return;
    const pref=teamShareStyle(team,'result');
    let layout=RESULT_LAYOUTS.some(([k])=>k===pref.layout)?pref.layout:'campo';
    const setColors=c=>{for(const [k] of FORMATION_COLORS)q('#report-'+k).value=/^#[0-9a-f]{6}$/i.test(c[k]||'')?c[k]:defaults[k]};setColors(pref.palette||defaults);q('#report-full').checked=!!pref.full;let minPref=true;try{minPref=localStorage.getItem('reportMinutes')!=='0'}catch(e){}q('#report-min').checked=minPref;
    const markLayout=()=>dialog.querySelectorAll('#report-layouts button').forEach(b=>b.classList.toggle('on',b.dataset.l===layout));markLayout();
    const filename='risultato-'+x.date+'-'+String(x.opp||'').replace(/[^a-zA-Z0-9à-ÿ_-]/g,'-')+'.png';
    const download=()=>{if(!url)return;const a=document.createElement('a');a.href=url;a.download=filename;a.click()};q('#report-download').onclick=download;
    const renderImage=async()=>{
      const current=++version;q('#report-share').disabled=q('#report-download').disabled=true;q('#report-image').setAttribute('aria-busy','true');q('#report-status').textContent='Aggiornamento immagine…';
      try{
        const palette=Object.fromEntries(FORMATION_COLORS.map(([k])=>[k,q('#report-'+k).value])),full=q('#report-full').checked,minutes=q('#report-min').checked;
        
        const blob=await resultStoryBlob(x,{palette,layout,full,minutes});if(!dialog.open||current!==version)return;
        const previous=url;url=URL.createObjectURL(blob);file=new File([blob],filename,{type:'image/png'});
        const img=new Image();img.src=url;img.alt='Risultato '+(team.name||'Squadra')+' – '+(x.opp||'')+' in formato storia';img.style.cssText='display:block;height:min(60vh,640px);width:auto;max-width:100%;margin:0 auto;border-radius:12px';
        q('#report-image').replaceChildren(img);if(previous)URL.revokeObjectURL(previous);
        const canShare=!!navigator.canShare?.({files:[file]});q('#report-status').textContent=canShare?'Immagine pronta: scegli Instagram e poi Storia.':'Immagine pronta. Scarica il PNG e caricalo nella tua storia.';
        q('#report-share').textContent=canShare?'Condividi immagine':'Salva immagine';q('#report-share').disabled=q('#report-download').disabled=false;
        q('#report-share').onclick=async()=>{if(!canShare)return download();try{await navigator.share({files:[file],title:'Risultato partita'})}catch(e){if(e.name!=='AbortError')q('#report-status').textContent='Condivisione non riuscita. Usa Scarica PNG.'}};
      }catch{if(dialog.open&&current===version)q('#report-status').textContent='Impossibile generare l’immagine. Modifica i colori o riprova.'}
      finally{if(dialog.open&&current===version)q('#report-image').setAttribute('aria-busy','false')}
    };
    dialog.querySelectorAll('#report-layouts button').forEach(b=>b.onclick=()=>{layout=b.dataset.l;markLayout();renderImage()});
    FORMATION_COLORS.forEach(([k])=>q('#report-'+k).addEventListener('input',renderImage));q('#report-full').onchange=renderImage;q('#report-min').onchange=()=>{try{localStorage.setItem('reportMinutes',q('#report-min').checked?'1':'0')}catch(e){}renderImage()};q('#report-reset').onclick=()=>{setColors(pref.palette||defaults);renderImage()};
    await renderImage();
  }catch{if(dialog.open)q('#report-status').textContent='Impossibile generare l’immagine. Chiudi e riprova.'}
}

// ===== Gol in diretta =====
let LIVE={mid:null,p:null,assist:false,pick:null,sc:undefined,popAt:0},LV={};
const lvEff=x=>{const o=LV[x.id];return o&&o.n>0?{...x,...o.d}:x};
const lvStat=(d,p)=>d.stats[p]||(d.stats[p]={g:0,a:0,og:0,y:0,r:0,gs:0});
const lvDec=(s,k)=>{if(s)s[k]=Math.max(0,(+s[k]||0)-1)};
// Chi può stare in porta: tutti i presenti, prima i portieri (senza portiere ci va un giocatore di movimento o un ospite).
function lvKeepers(cur){return livePlayers(cur).sort((a,b)=>(b.pos==='P')-(a.pos==='P')).map(m=>m.id)}
const rq=()=>{if(rq.t)return;rq.t=requestAnimationFrame(()=>{rq.t=0;render()})};
const lvBusy=()=>Object.values(LV).some(o=>o&&o.n>0);
function lvApply(id,fn){
  const base=S.matches.find(m=>m.id===id);if(!base)return;const bb=badgeKeys(base.tid);
  const o=LV[id]||(LV[id]={n:0,d:null,busy:false,pend:null,taps:0}),cur=lvEff(base);
  const d={gf:+cur.gf||0,ga:+cur.ga||0,played:!!cur.played,stats:JSON.parse(JSON.stringify(cur.stats||{})),events:[...(cur.events||[])]};
  if(cur.pens!==undefined)d.pens=cur.pens?JSON.parse(JSON.stringify(cur.pens)):null;   // rigori (vedi rigori.js)
  if(o.d&&o.d.clock)d.clock=o.d.clock;
  if(cur.ht!==undefined)d.ht=cur.ht?{...cur.ht}:null;   // fine primo tempo (vedi liveHalf)
  if(cur.pe!==undefined)d.pe=Array.isArray(cur.pe)?cur.pe.map(o=>({...o})):null;   // pallanuoto: fine dei tempi 1–3
  fn(d,cur);
  // traguardi dei dirigenti: chi segue la diretta, chi gestisce i rigori
  {const me=typeof myMember==='function'&&myMember();if(me&&me.role==='dirigente'){if(!cur.lb)d.lb=me.id;if(d.pens&&!cur.pb)d.pb=me.id}}
  o.d=d;o.n++;o.pend=Object.assign({},o.pend,d);o.taps++;lvKeep(id,o);
  rq();setTimeout(()=>badgeCheer(bb,badgeKeys(base.tid)),0); // il controllo traguardi dopo il disegno, così il tocco risponde subito
  lvPump(id)}
// Coda sul telefono: ciò che non è ancora arrivato al database resta salvato qui (anche se l'app si chiude) e riparte da solo.
const LVQ='lvCoda';
const lvNetErr=e=>{const m=String((e&&(e.message||e.details))||e||'');return navigator.onLine===false||/fetch|network|load failed|timed? ?out|abort|jwt/i.test(m)||/^PGRST00[0-3]$/.test((e&&e.code)||'')};
const lvPending=id=>{const o=LV[id];return !!(o&&o.sv)};
function lvSave(){try{const q={};Object.keys(LV).forEach(id=>{if(LV[id].sv)q[id]=LV[id].sv});
  if(Object.keys(q).length)localStorage.setItem(LVQ,JSON.stringify({uid:S.uid,q}));else localStorage.removeItem(LVQ)}catch(e){}}
function lvKeep(id,o){o.sv=Object.assign({},o.sv,o.pend);o.wait=o.wait||0;lvSave()}
// Dopo ogni aggiornamento dal database: riprende la coda rimasta sul telefono e tiene a schermo il cronometro non ancora inviato.
let lvLoaded=false;
function lvRestore(){
  if(S.fan)return;
  Object.keys(LV).forEach(id=>{const o=LV[id],m=S.matches.find(x=>x.id===id);if(o.sv&&o.sv.clock&&m)m.clock=o.sv.clock});
  if(lvLoaded)return;lvLoaded=true;
  let s=null;try{s=JSON.parse(localStorage.getItem(LVQ)||'null')}catch(e){}
  if(!s||s.uid!==S.uid||!s.q)return;
  Object.keys(s.q).forEach(id=>{if(LV[id]||!/^[\w.:@+~-]{1,120}$/.test(id))return;const sv=s.q[id],m=S.matches.find(x=>x.id===id);
    LV[id]={n:1,d:{...sv},busy:false,pend:{...sv},taps:1,sv,wait:0,at:0};if(m&&sv.clock)m.clock=sv.clock});
  rq();lvRetry(true)}
function lvRetry(now){Object.keys(LV).forEach(id=>{const o=LV[id];if(o.pend&&!o.busy&&(now||Date.now()>=(o.at||0)))lvPump(id)})}
setInterval(()=>{if(!document.hidden)lvRetry()},2000);
addEventListener('online',()=>lvRetry(true));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)lvRetry(true)});
// Un solo salvataggio alla volta: se nel frattempo arrivano altri tocchi, parte un unico salvataggio con lo stato aggiornato.
function lvPump(id){
  const o=LV[id];if(!o||o.busy||!o.pend||S.fan)return;   // nella ricerca tifoso il database è in sola lettura: la coda aspetta il ritorno
  const d=o.pend,k=o.taps;let again=false;o.pend=null;o.taps=0;o.busy=true;
  Promise.resolve().then(()=>S.db.doc('matches/'+id).update(d)).then(()=>{const m=S.matches.find(m=>m.id===id);if(m){const {clock,...rest}=d;Object.assign(m,rest)}
      if(o.wait&&!o.pend)toast('Eventi della diretta inviati',true);o.wait=0;if(!o.pend)o.sv=null})
    .catch(e=>{
      if(lvNetErr(e)){again=true;o.pend=Object.assign({},d,o.pend);o.taps+=k;
        if(!o.wait)toast('Rete assente: gli eventi restano sul telefono e partono da soli appena torna.');
        o.wait++;o.at=Date.now()+Math.min(10000,2000*Math.pow(2,o.wait-1))}
      else{if(!o.pend)o.sv=null;S.err='Evento non salvato'+(e&&(e.code||e.message)?' ('+(e.code||e.message)+')':'')+': controlla la connessione.'}})
    .finally(()=>{o.busy=false;if(!again)o.n=Math.max(0,o.n-k);lvSave();
      if(!again&&o.pend)lvPump(id);else{if(o.n===0)o.d=null;rq()}})}
// Cronometro: l'effetto è immediato sullo schermo (con l'ora del tocco); il salvataggio segue in coda con gli altri eventi.
function lvClockSet(id,c){
  const x=S.matches.find(m=>m.id===id);if(!x)return;
  const o=LV[id]||(LV[id]={n:0,d:null,busy:false,pend:null,taps:0});
  x.clock=c;o.n++;o.taps++;o.pend=Object.assign(o.pend||{},{clock:c});o.d=Object.assign(o.d||{},{clock:c});lvKeep(id,o);rq();lvPump(id)}
function liveSel(p){LIVE.p=LIVE.p===p?null:p;LIVE.assist=false;LIVE.pick=null;rq()}
function liveGoal(id){const p=LIVE.p;if(!p)return;try{navigator.vibrate&&navigator.vibrate(45)}catch(e){}try{confetti()}catch(e){}lvApply(id,d=>{lvStat(d,p).g++;d.gf++;d.events.push({k:'g',p,t:lvNow(),...lvM(id)})});LIVE.assist=true;rq()}
function liveAssist(id,a){
  if(a)lvApply(id,d=>{const e=d.events[d.events.length-1];if(e&&e.k==='g'&&!e.a){e.a=a;lvStat(d,a).a++}});
  LIVE.p=null;LIVE.assist=false;rq()}
// Gol in un tocco: "Gol nostro" apre la griglia dei presenti, il tocco sul giocatore registra subito il gol.
function liveGoalPick(){LIVE.p=null;LIVE.assist=false;LIVE.pick='gol';rq()}
function liveGoalBy(id,p){LIVE.pick=null;LIVE.p=p;liveGoal(id)}
function liveGoalAnon(id){LIVE.pick=null;LIVE.p=null;LIVE.assist=false;try{navigator.vibrate&&navigator.vibrate(45)}catch(e){}try{confetti()}catch(e){}
  lvApply(id,d=>{d.gf++;d.events.push({k:'g',p:null,t:lvNow(),...lvM(id)})});toast('Gol registrato: il marcatore lo puoi indicare dopo in Statistiche.',true)}
function liveWho(){LIVE.p=null;LIVE.assist=false;LIVE.pick='who';rq()}
function livePickP(p){LIVE.pick=null;LIVE.p=p;LIVE.assist=false;rq()}
function liveOpp(id){LIVE.p=null;LIVE.assist=false;LIVE.pick='opp';rq()}
function liveOwn(id){if(!LIVE.p)return;LIVE.pick='og';rq()}
function liveGk(id,gk){const k=LIVE.pick,p=LIVE.p;LIVE.pick=null;
  if(k==='opp')lvApply(id,d=>{d.ga++;if(gk)lvStat(d,gk).gs++;d.events.push({k:'opp',gk:gk||null,t:lvNow(),...lvM(id)})});
  else if(k==='og'&&p)lvApply(id,d=>{lvStat(d,p).og++;d.ga++;if(gk)lvStat(d,gk).gs++;d.events.push({k:'og',p,gk:gk||null,t:lvNow(),...lvM(id)})});
  else if(k==='ps')lvApply(id,d=>{if(gk){const s=lvStat(d,gk);s.ps=(+s.ps||0)+1}d.events.push({k:'ps',gk:gk||null,t:lvNow(),...lvM(id)})});
  LIVE.p=null;rq()}
function liveSave(id){LIVE.p=null;LIVE.assist=false;LIVE.pick='ps';rq()}
function liveGkCancel(){LIVE.pick=null;LIVE.p=null;LIVE.assist=false;rq()}
function liveCard(id,k){const p=LIVE.p;if(!p)return;lvApply(id,d=>{lvStat(d,p)[k]++;d.events.push({k,p,t:lvNow(),...lvM(id)})});LIVE.p=null;rq()}
function liveUndo(id){lvApply(id,d=>{const e=d.events.pop();if(!e)return;
  if(e.k==='g'){lvDec(d.stats[e.p],'g');d.gf=Math.max(0,d.gf-1);if(e.a)lvDec(d.stats[e.a],'a')}
  else if(e.k==='opp'){d.ga=Math.max(0,d.ga-1);if(e.gk)lvDec(d.stats[e.gk],'gs')}
  else if(e.k==='og'){lvDec(d.stats[e.p],'og');d.ga=Math.max(0,d.ga-1);if(e.gk)lvDec(d.stats[e.gk],'gs')}
  else if(e.k==='ps'){if(e.gk)lvDec(d.stats[e.gk],'ps')}
  else lvDec(d.stats[e.p],e.k)});LIVE.p=null;LIVE.assist=false;rq()}
function liveEnd(id){ask({title:'Fine partita?',msg:'La partita viene segnata come giocata con il risultato attuale.',ok:'Fine partita',fn:()=>{lvApply(id,d=>{d.played=true});liveClockStop(id);S.fp=id;S.fpSel=null;setTimeout(render,0)}})}
// Fine di un tempo: ferma il cronometro e segna la pausa. Calcio: ht:{t,b,m} (primo tempo 0–25, secondo 25–50).
// Pallanuoto: 4 tempi, le pause sono in pe:[{t,b,m}] (con tempi da 8': 0–8, 8–16, 16–24, 24–32).
// Ogni tempo riparte sempre dal suo minuto (25:00, 8:00, 16:00…), anche se il precedente è finito prima o dopo.
const lvEnds=x=>isPN(x)?(Array.isArray(x.pe)?x.pe:[]):(x.ht?[x.ht]:[]);
function liveHalf(id){const x0=S.matches.find(m=>m.id===id),hm=halfMin(x0),pn=isPN(x0),k=lvEnds(x0).length+1;
  ask({title:pn?`Fine ${k}° tempo?`:'Fine primo tempo?',msg:`Il cronometro si ferma e si porta a ${hm*k}:00. Con “Inizio ${k+1}° tempo” riparte da ${hm*k}:00 fino a ${hm*(k+1)}:00.`,ok:`Fine ${k}° tempo`,fn:()=>{
  const x=S.matches.find(m=>m.id===id);if(!x)return;const H=halfMin(x)*60000*k;lvClockSet(id,{base:H,since:null});
  lvApply(id,d=>{const e={t:lvNow(),b:H,m:H/60000};if(pn)d.pe=[...(d.pe||[]).slice(0,k-1),e];else d.ht=e});toast(pn?`Fine ${k}° tempo`:'Fine primo tempo',true)}})}
// durata di un tempo: halfMin(x) minuti (25, 45 nel calcio a 11, 8 nella pallanuoto, o quanto indicato nel torneo)
function liveHalfUndo(id){const x0=S.matches.find(m=>m.id===id),pn=isPN(x0),k=Math.max(1,lvEnds(x0).length),w=pn?k+'° tempo':'primo tempo';
  ask({title:`Annullare la fine del ${w}?`,msg:`La partita torna al ${w}. Gli eventi in cronaca restano.`,ok:`Annulla fine ${k}° tempo`,fn:()=>lvApply(id,d=>{if(pn)d.pe=(d.pe||[]).slice(0,-1);else d.ht=null})})}
// In che tempo siamo: {p: numero del tempo, int: true se siamo nella pausa dopo il tempo p}.
function lvPer(x){const E=lvEnds(x),k=E.length;if(!k)return {p:1,int:false};return (x.clock&&x.clock.since)||lvElapsed(x)>(+E[k-1].b||0)+999?{p:k+1,int:false}:{p:k,int:true}}
// Calcio: 1 = primo tempo, 'int' = intervallo, 2 = secondo tempo (nella pallanuoto 1–4).
const lvHalf=x=>{const q=lvPer(x);return q.int?'int':q.p};
function liveLog(x){
  const nm=id=>esc(mbr(x,id)?.nick||'?'),ev=x.events||[],nomin=lvNoMin(ev);
  if(!ev.length&&!lvEnds(x).length)return '';
  // Cronaca a due colonne: a sinistra la nostra squadra, a destra l'avversario (gol avversari e autogol), minuto al centro.
  const T=S.teams.find(t=>t.id===x.tid)||{},mine=e=>e.k!=='opp'&&e.k!=='og';
  // Riga con icona + testo che può andare a capo: i nomi lunghi si leggono per intero invece di essere tagliati.
  const ln=(i,t,c)=>'<div class="lvn'+(c?' '+c:'')+'">'+i+'<span>'+t+'</span></div>';
  const txt=e=>e.k==='g'?ln(ic('ball'),'<b>'+(e.p?nm(e.p):'Gol')+'</b>')+(e.a?ln(ic('assist'),nm(e.a),'as'):'')
    :e.k==='opp'?ln(ic('ball'),'<b>Gol</b>')
    :e.k==='og'?ln(ic('og'),'<b>Autogol</b>')+ln('',nm(e.p),'as')
    :e.k==='ps'?ln(ic('glove'),'<b>Rigore parato</b>')+(e.gk?ln('',nm(e.gk),'as'):'')
    :ln(e.k==='y'?ic('card','y'):ic('card','r'),'<b>'+nm(e.p)+'</b>')+(isPN(x)?ln('',spw(e.k,x),'as'):'');
  // chi ha i poteri (matita accesa) può toccare un evento per correggerlo, anche a partita finita
  const ed=typeof editOn==='function'&&editOn();
  const row=(e,i)=>'<li class="lve'+(ed?' lved" role="button" tabindex="0" aria-label="Correggi evento" onclick="evEdit(\''+x.id+'\','+i+')':'')+'"><div class="lvc l">'+(mine(e)?txt(e):'')+'</div><span class="lvm">'+(e.m&&!nomin?e.m+"'":'•')+'</span><div class="lvc r">'+(mine(e)?'':txt(e))+'</div>'+(ed?'<span class="lvpen">'+ic('pen')+'</span>':'')+'</li>';
  // Cronaca divisa per tempi (dal più recente): "2° tempo" sopra, "1° tempo" sotto con il risultato all'intervallo.
  // Partite passate senza il tasto "Fine 1° tempo": si dividono col minuto (fino al 25' primo tempo, dal 26' secondo).
  // Pallanuoto: 4 tempi, ognuno col suo parziale.
  const E=lvEnds(x),k=E.length,np=nPer(x),hm=halfMin(x),pn=isPN(x),old=!k&&x.played&&!nomin&&ev.some(e=>e.m);let items;
  const per=e=>{if(old)return Math.min(np,Math.max(1,Math.ceil((+e.m||1)/hm)));if(!e.t)return 1;let i=0;while(i<k&&e.t>E[i].t)i++;return i+1};
  if(!k&&!old)items=ev.map(row).reverse();
  else{const P=old?np:Math.min(np,k+1),G=[],sc=[];for(let i=1;i<=P;i++){G[i]=[];sc[i]=[0,0]}
    ev.forEach((e,i)=>{const p=Math.min(P,per(e));if(e.k==='g')sc[p][0]++;else if(e.k==='opp'||e.k==='og')sc[p][1]++;G[p].push(row(e,i))});
    const hd=(t,s)=>'<li class="lvht"><span>'+t+'</span>'+(s?'<b>'+s+'</b>':'')+'</li>';items=[];
    for(let i=P;i>=1;i--)items.push(hd(i+'° tempo',(pn?(i<=k||x.played||old):i===1)?sc[i][0]+' – '+sc[i][1]:''),...G[i].reverse())}
  return (ed?'<p class="mu lvhint">Tocca un evento per correggerlo o eliminarlo.</p>':'')+'<div class="lvt"><div class="lvc l">'+esc(T.name||'Noi')+'</div><span class="lvm"></span><div class="lvc r">'+esc(x.opp||'Avversari')+'</div></div><ol class="lvlog">'+items.join('')+'</ol>'}
function liveCardHtml(x){
  const ps=livePlayers(x),id=x.id;
  if(!ps.length)return '<div class="card"><b class="hd">Gol in diretta</b><p class="mu">Segna prima le presenze (scheda Info) e premi Salva: poi potrai registrare i gol con un tocco.</p></div>';
  const cl=x.clock||{},sc=x.gf+'-'+x.ga;if(LIVE.sc!==undefined&&LIVE.sc!==sc)LIVE.popAt=lvNow();LIVE.sc=sc;
  const reset=!x.played&&(cl.since||+cl.base)?`<button class="s" onclick="liveClockReset('${id}')">Azzera cronometro</button>`:'';
  const q=lvPer(x),half=x.played?'':!q.int?(q.p<nPer(x)?`<button class="lvhtb" onclick="liveHalf('${id}')">Fine ${q.p}° tempo</button>`:'')
    :`<button class="lvhtb p" onclick="liveClock('${id}')">Inizio ${q.p+1}° tempo</button><button class="s" onclick="liveHalfUndo('${id}')">Annulla fine ${q.p}° tempo</button>`;
  const acts=x.played?'':`<div class="lvact lvbig"><button class="p" onclick="liveGoalPick()">${ic('plus')} Gol nostro</button><button onclick="liveOpp('${id}')">${ic('plus')} Gol ${esc(x.opp||'avversario')}</button></div>
  <div class="lvact lvsm"><button onclick="liveWho()">${ic('card','y')} ${spw('card',x)}</button><button onclick="liveSave('${id}')">${ic('glove')} Rigore parato</button><button class="lvundo" onclick="liveUndo('${id}')" ${(x.events||[]).length?'':'disabled'}>${ic('undo')} Annulla</button></div>`;
  const wait=lvPending(x.id)&&LV[x.id].wait?'<p class="lvwait">In attesa di rete: gli eventi sono salvati sul telefono e partono da soli.</p>':'';
  const log=liveLog(x);
  return `${acts}${wait}<div class="card live lvcr"><b class="hd">Cronaca</b>${log||'<p class="mu" style="margin:8px 0 0">Ancora nessun evento. Ogni tocco si salva subito, non serve premere Salva.</p>'}</div>${x.played?'':`<div class="lvend">${half}${reset}<button class="lvfine" onclick="liveEnd('${id}')">Fine partita</button></div>`}`}
const livePlayers=x=>(x.present||[]).map(i=>mbr(x,i)).filter(m=>m&&m.role==='giocatore');
// Pannello delle azioni: sta fisso sopra la barra e ha sempre la stessa altezza, così nessun pulsante si sposta mentre si tocca.
function liveDockHtml(x,tab){
  const ps=livePlayers(x),id=x.id;if(!ps.length)return '';
  const av=m=>`<span class="av">${m.photo?`<img loading="lazy" decoding="async" src="${safeSrc(m.photo)}" alt="">`:esc((m.nick||'?').slice(0,2).toUpperCase())}</span>`;
  const grid=(list,fn,extra)=>`<div class="lvg">${list.map(m=>`<button onclick="${fn(m)}">${av(m)}<span class="n">${esc(m.nick)}</span></button>`).join('')}${extra||''}</div>`;
  const sel=LIVE.p&&ps.find(m=>m.id===LIVE.p);let title,row,cancel=false;
  if(LIVE.pick==='gol'){title='Chi ha segnato?';cancel=true;
    row=grid(ps,m=>`liveGoalBy('${id}','${m.id}')`)+`<button class="lvwide" onclick="liveGoalAnon('${id}')">Non so chi · lo indico dopo</button>`}
  else if(LIVE.pick==='who'){title='A chi?';cancel=true;row=grid(ps,m=>`livePickP('${m.id}')`)}
  else if(LIVE.pick){const ks=lvKeepers(x);cancel=true;title=LIVE.pick==='og'?'Autogol: chi era in porta?':LIVE.pick==='ps'?'Rigore parato: chi era in porta?':'Gol avversario: chi era in porta?';
    row=grid(ks.map(i=>mbr(x,i)).filter(Boolean),m=>`liveGk('${id}','${m.id}')`)+`<button class="lvwide" onclick="liveGk('${id}',null)">Nessuno / non so</button>`}
  else if(sel&&LIVE.assist){title=`Gol di ${esc(sel.nick)}! Assist?`;
    row=grid(ps.filter(m=>m.id!==sel.id),m=>`liveAssist('${id}','${m.id}')`)+`<button class="lvwide p" onclick="liveAssist('${id}',null)">Nessun assist</button>`}
  else if(sel){title=esc(sel.nick);cancel=true;
    row=`<div class="lvact"><button class="lvico" onclick="liveCard('${id}','y')" aria-label="${spw('y',x)}">${ic('card','y')} ${spw('y',x)}</button><button class="lvico" onclick="liveCard('${id}','r')" aria-label="${spw('r',x)}">${ic('card','r')} ${spw('r',x)}</button><button onclick="liveOwn('${id}')">${ic('og')} Autogol</button></div>`}
  else return '';
  const close=sel&&LIVE.assist?`liveAssist('${id}',null)`:'liveGkCancel()';
  return `<div class="lvsheet" id="lvdock"${tab==='live'?'':' hidden'}><button class="lvbk" onclick="${close}" aria-label="Chiudi"></button><div class="lvdock" role="dialog" aria-label="${title.replace(/<[^>]+>/g,'')}"><i class="lvgrab"></i><div class="lvdh"><b>${title}</b>${cancel?`<button class="s" onclick="liveGkCancel()">Chiudi</button>`:`<button class="s" onclick="liveUndo('${id}')" ${(x.events||[]).length?'':'disabled'}>${ic('undo')} Annulla</button>`}</div>${row}</div></div>`}
// Cronometro nell'intestazione: per chi gestisce è anche il tasto Avvia/Pausa, gli altri lo vedono quando è partito.
function liveClockHead(x,mgr){
  if(x.played)return '';const cl=x.clock||{},on=!!cl.since,used=on||+cl.base>0;if(!mgr&&!used)return '';
  const t=`<span id="lvclock" data-id="${x.id}">${lvFmt(lvElapsed(x))}</span>`;
  const q=lvPer(x),ph=q.int?'Intervallo':(q.p>1||used)?q.p+'° T':'';
  return mgr?`<button class="mclk" onclick="liveClock('${x.id}')" aria-label="${on?'Metti in pausa il cronometro':q.int?'Inizia il '+(q.p+1)+'° tempo':'Avvia il cronometro'}">${t}<i>${on?'Pausa':q.int?(q.p+1)+'° tempo':used?'Riprendi':'Avvia'}</i></button>`:`<div class="mclk">${t}${ph?`<i>${ph}</i>`:''}</div>`}

// Cronometro: salvato nella partita (clock:{base,since}), così lo vedono tutti e il minuto finisce nella cronaca.
// Ora del server: ogni telefono corregge il proprio orologio, così il cronometro è uguale per tutti.
let LVOFF=0,LVAT=0;const lvNow=()=>Date.now()+LVOFF;
async function lvSync(){try{let best=null;for(let i=0;i<3;i++){const t0=Date.now(),r=await sb.rpc('server_time'),t1=Date.now(),s=Number(r&&r.data);
  if(!r||r.error||!isFinite(s)||s<1e12)return;const rtt=t1-t0;if(!best||rtt<best.rtt)best={rtt,off:s+rtt/2-t1}}
  if(best){LVOFF=Math.abs(best.off)<120?0:Math.round(best.off);LVAT=Date.now()}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&LVAT&&Date.now()-LVAT>600000)lvSync()});
const lvElapsed=x=>{const c=x&&x.clock;return c?(+c.base||0)+(c.since?lvNow()-c.since:0):0};
const lvFmt=ms=>{const t=Math.floor(ms/1000);return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
const lvM=id=>{const x=S.matches.find(m=>m.id===id),c=x&&x.clock;return c&&(c.since||+c.base>0)?{m:Math.floor(lvElapsed(x)/60000)+1}:{}};
// Diretta fatta senza cronometro: tutti gli eventi risultano all'1'. In quel caso i minuti non si mostrano.
const lvNoMin=ev=>(ev||[]).length>0&&ev.every(e=>!e.m||+e.m<=1);
function liveClock(id){const x=S.matches.find(m=>m.id===id),c=(x&&x.clock)||{base:0,since:null},now=lvNow();
  lvClockSet(id,c.since?{base:(+c.base||0)+now-c.since,since:null}:{base:+c.base||0,since:now})}
function liveClockStop(id){const x=S.matches.find(m=>m.id===id);if(x&&x.clock&&x.clock.since)lvClockSet(id,{base:lvElapsed(x),since:null})}
function liveClockReset(id){ask({title:'Azzerare il cronometro?',msg:'Riparte da 00:00. I minuti già scritti nella cronaca restano.',ok:'Azzera',danger:1,fn:()=>lvClockSet(id,{base:0,since:null})})}
(function tick(){let d=500;const e=document.getElementById('lvclock');if(!document.hidden&&e&&S.matches){const x=S.matches.find(m=>m.id===e.dataset.id),el=lvElapsed(x);e.textContent=lvFmt(el);if(x&&x.clock&&x.clock.since)d=1000-(el%1000)+20}setTimeout(tick,d)})();

// ===== Selettore colore con cursore, uguale su iOS e Android =====
// Il <input type="color"> lo disegna il sistema (iOS e Android lo mostrano in modo diverso): qui lo sostituiamo con uno nostro.
(function(){
  const st=document.createElement('style');st.textContent='.cpk{margin:10px 0;padding:12px;border:1px solid var(--bd);border-radius:14px;background:var(--bg)}.cpk-sv,.cpk-h{position:relative;touch-action:none;border-radius:10px;cursor:pointer}.cpk-sv{height:170px}.cpk-h{height:26px;margin-top:12px;background:linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)}.cpk i{position:absolute;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1.5px #0007,0 2px 6px #0006;pointer-events:none}.cpk-h i{top:50%}.cpk-row{display:flex;gap:8px;margin-top:12px}.cpk-hex{flex:1;font-family:monospace}.cpk-sw,.cpk-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.cpk-c{width:38px;height:38px;border-radius:50%;padding:0;border:2px solid var(--bd)}.cpk-cv{display:none;width:100%;margin-top:12px;border-radius:10px}';document.head.append(st);
  const hsv2hex=(h,s,v)=>{const f=n=>{const k=(n+h/60)%6;return v-v*s*Math.max(0,Math.min(k,4-k,1))};return '#'+[f(5),f(3),f(1)].map(c=>Math.round(c*255).toString(16).padStart(2,'0')).join('')};
  const hex2hsv=hex=>{const n=parseInt(hex.slice(1),16),r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;if(d){h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360}return [h,mx?d/mx:0,mx]};
  // Colori principali del logo della squadra, da toccare per sceglierli.
  function logoColors(src){return new Promise(res=>{const im=new Image();im.crossOrigin='anonymous';im.onerror=()=>res([]);im.onload=()=>{try{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.drawImage(im,0,0,64,64);const d=g.getImageData(0,0,64,64).data,m={};
    for(let i=0;i<d.length;i+=4){if(d[i+3]<200)continue;const k=(d[i]>>4)+','+(d[i+1]>>4)+','+(d[i+2]>>4),o=m[k]||(m[k]={n:0,r:0,g:0,b:0});o.n++;o.r+=d[i];o.g+=d[i+1];o.b+=d[i+2]}
    const arr=Object.values(m).sort((a,b)=>b.n-a.n).map(o=>[o.r/o.n,o.g/o.n,o.b/o.n]),out=[];for(const c of arr){if(out.every(q=>Math.hypot(q[0]-c[0],q[1]-c[1],q[2]-c[2])>60))out.push(c);if(out.length>=7)break}
    res(out.map(c=>'#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')))}catch{res([])}};im.src=src})}
  let closeActive=null;
  function openPicker(input){
    if(closeActive)closeActive();const host=input.closest('fieldset')||input.parentElement,start=input.value;
    let [h,s,v]=hex2hsv(/^#[0-9a-f]{6}$/i.test(input.value)?input.value:'#f5c518');
    const el=document.createElement('div');el.className='cpk';
    el.innerHTML='<div class="cpk-sv"><i></i></div><div class="cpk-h"><i></i></div><div class="cpk-sw"></div><div class="cpk-btns"><button type="button" class="s cpk-img">Preleva da immagine</button></div><canvas class="cpk-cv"></canvas><input type="file" accept="image/*" style="display:none"><div class="cpk-row"><input class="cpk-hex" maxlength="7" aria-label="Codice colore"><button type="button" class="p s cpk-done">Fatto</button></div>';
    host.after(el);
    const outside=e=>{if(!el.contains(e.target)&&!(e.target.closest&&e.target.closest('input[type=color]')))close()};
    const close=()=>{document.removeEventListener('click',outside,true);el.remove();closeActive=null;if(input.value!==start)input.dispatchEvent(new Event('change',{bubbles:true}))};
    closeActive=close;setTimeout(()=>document.addEventListener('click',outside,true),0);
    const sv=el.querySelector('.cpk-sv'),hu=el.querySelector('.cpk-h'),hex=el.querySelector('.cpk-hex');
    const paint=(emit=true)=>{const c=hsv2hex(h,s,v);sv.style.background='linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,hsl('+h+' 100% 50%))';sv.firstChild.style.cssText='left:'+s*100+'%;top:'+(1-v)*100+'%;background:'+c;hu.firstChild.style.left=h/360*100+'%';hu.firstChild.style.background='hsl('+h+' 100% 50%)';hex.value=c;if(emit){input.value=c;input.dispatchEvent(new Event('input',{bubbles:true}))}};
    const drag=(box,fn)=>box.addEventListener('pointerdown',e=>{box.setPointerCapture(e.pointerId);const mv=e=>{const r=box.getBoundingClientRect();fn(Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),Math.min(1,Math.max(0,(e.clientY-r.top)/r.height)));paint()};mv(e);box.onpointermove=mv;box.onpointerup=box.onpointercancel=()=>{box.onpointermove=null}});
    drag(sv,(x,y)=>{s=x;v=1-y});drag(hu,x=>{h=x*359.99});
    hex.oninput=()=>{if(/^#[0-9a-f]{6}$/i.test(hex.value)){[h,s,v]=hex2hsv(hex.value);paint()}};
    const setHex=c=>{[h,s,v]=hex2hsv(c);paint()};
    el.querySelector('.cpk-done').onclick=close;
    const logo=(window.S&&S.teams||[]).find(t=>t.id===S.tid)?.logo;
    if(logo)logoColors(logo).then(cols=>{const box=el.querySelector('.cpk-sw');cols.forEach(c=>{const b=document.createElement('button');b.type='button';b.className='cpk-c';b.style.background=c;b.setAttribute('aria-label',c);b.onclick=()=>setHex(c);box.append(b)})});
    // Prelievo da una foto o da uno screenshot: si sceglie l'immagine e si tocca il punto di cui si vuole il colore.
    const file=el.querySelector('input[type=file]'),cv=el.querySelector('.cpk-cv');el.querySelector('.cpk-img').onclick=()=>file.click();
    file.onchange=()=>{const f=file.files[0];if(!f)return;const im=new Image(),u=URL.createObjectURL(f);im.onload=()=>{const w=Math.min(im.width,600);cv.width=w;cv.height=Math.round(im.height*w/im.width);cv.getContext('2d',{willReadFrequently:true}).drawImage(im,0,0,cv.width,cv.height);cv.style.display='block';URL.revokeObjectURL(u)};im.src=u};
    const pick=e=>{const r=cv.getBoundingClientRect(),x=Math.min(cv.width-1,Math.max(0,Math.floor((e.clientX-r.left)/r.width*cv.width))),y=Math.min(cv.height-1,Math.max(0,Math.floor((e.clientY-r.top)/r.height*cv.height))),d=cv.getContext('2d').getImageData(x,y,1,1).data;setHex('#'+[d[0],d[1],d[2]].map(n=>n.toString(16).padStart(2,'0')).join(''))};
    cv.style.touchAction='none';cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pick(e);cv.onpointermove=pick};cv.onpointerup=cv.onpointercancel=()=>{cv.onpointermove=null};
    if(window.EyeDropper){const b=document.createElement('button');b.type='button';b.className='s';b.textContent='Contagocce';b.onclick=()=>new EyeDropper().open().then(r=>setHex(r.sRGBHex)).catch(()=>{});el.querySelector('.cpk-btns').append(b)}
    paint(false);
  }
  document.addEventListener('click',e=>{const i=e.target.closest&&e.target.closest('input[type=color]');if(i){e.preventDefault();openPicker(i)}},true);
})();

// ===== Stile delle immagini salvato nel profilo della squadra =====
// Due gruppi separati: risultato (accento, sfondo, testo) e formazione (anche maglia, numero, portiere).
function teamShareStyle(team,kind){const t=(team&&team.shareStyle)||{},res=kind==='result',p=(res?t.resultPalette:t.formationPalette),pal=p&&Object.keys(p).length?p:(t.palette&&Object.keys(t.palette).length?t.palette:null);return {layout:res?t.resultLayout:t.formationLayout,palette:pal}}
function shareDefaults(team){const a=/^#[0-9a-f]{6}$/i.test((team&&team.color)||'')?team.color:'#f5c518';return formationDefaults(team||{},{accent:a,background:'#101216',text:'#f5f4ed'})}
function setShareStyle(patch){const t=S.teams.find(x=>x.id===S.tid)||{},cur=t.shareStyle||{},m=k=>({...(cur[k]||cur.palette||{}),...(patch[k]||{})});S.db.doc('teams/'+S.tid).update({shareStyle:{...cur,...patch,palette:{},resultPalette:m('resultPalette'),formationPalette:m('formationPalette')}})}
function resetShareColors(k){const t=S.teams.find(x=>x.id===S.tid)||{},cur=t.shareStyle||{},o=k==='resultPalette'?'formationPalette':'resultPalette';S.db.doc('teams/'+S.tid).update({shareStyle:{...cur,palette:{},[o]:cur[o]||cur.palette||{},[k]:{}}})}
function shareStyleCard(t){
  const s=t.shareStyle||{},def=shareDefaults(t),seg=(key,cur)=>'<div class="seg">'+(key==='formationLayout'?FORMATION_LAYOUTS:RESULT_LAYOUTS).map(([k,n])=>`<button type="button" class="${(cur||'campo')===k?'on':''}" onclick="setShareStyle({${key}:'${k}'})">${n}</button>`).join('')+'</div>';
  const colors=(pk,keys)=>{const pal={...def,...(s[pk]&&Object.keys(s[pk]).length?s[pk]:(s.palette||{}))};return `<fieldset class="report-colors" style="flex-wrap:wrap"><legend>Colori</legend>${keys.map(([k,l])=>`<label style="flex:1 1 30%">${l}<input type="color" value="${pal[k]}" onchange="setShareStyle({${pk}:{${k}:this.value}})"></label>`).join('')}</fieldset><button class="s" onclick="resetShareColors('${pk}')">Usa i colori della squadra</button>`};
  return `<div class="card"><b>Immagine del risultato</b><p class="mu">Stile e colori usati in automatico per “Condividi risultato” di tutte le partite. Nella singola immagine puoi comunque fare ritocchi, che valgono solo per quella.</p><label>Stile</label>${seg('resultLayout',s.resultLayout)}${colors('resultPalette',FORMATION_COLORS.slice(0,3))}</div>
  <div class="card"><b>Immagine della formazione</b><p class="mu">Stile e colori usati in automatico per “Condividi formazione”, maglie comprese.</p><label>Stile</label>${seg('formationLayout',s.formationLayout)}${colors('formationPalette',FORMATION_COLORS)}</div>`;
}

// Schermo sempre acceso mentre è aperta la scheda "In diretta".
let _wl=null,_wlBusy=false;
async function wakeSync(){
  if(_wlBusy)return;_wlBusy=true;
  try{const p=document.querySelector('.mp[data-k="live"]'),want=!document.hidden&&!!p&&p.style.display!=='none'&&!!p.querySelector('.card.live');
    if(want&&!_wl&&navigator.wakeLock){_wl=await navigator.wakeLock.request('screen');_wl.addEventListener('release',()=>{_wl=null})}
    else if(!want&&_wl){const w=_wl;_wl=null;await w.release()}}catch(e){_wl=null}
  _wlBusy=false}
setInterval(wakeSync,2500);document.addEventListener('visibilitychange',wakeSync);


// ===== Scheda "Fine partita" =====
// Chi ha i poteri: si apre da sola dopo "Fine partita" nella diretta (MVP da scegliere, salva e condividi).
// Giocatori e tifosi: compare una volta aprendo una partita appena finita (oggi o ieri); la X la chiude per sempre su quel telefono.
(function(){
const st=document.createElement('style');st.textContent=`
#fpw{position:fixed;inset:0;z-index:60;background:var(--bg);display:flex;flex-direction:column;overflow:hidden;animation:fpin .22s ease-out}
@keyframes fpin{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
#fpw[hidden]{display:none}
.fph{padding:calc(14px + env(safe-area-inset-top)) 16px 22px;background:linear-gradient(180deg,color-mix(in srgb,var(--acf) 62%,#000) 0%,color-mix(in srgb,var(--acf) 26%,#000) 72%,var(--bg) 100%);color:#fff;display:flex;flex-direction:column;align-items:center;gap:12px;flex:none}
.fpt{width:100%;display:flex;align-items:center;justify-content:space-between}.fpt>span{font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;opacity:.85;text-align:center;flex:1}
.fpx{width:44px;height:44px;min-height:44px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.12);color:#fff;font-size:24px;line-height:1}
.fpv{display:flex;align-items:center;gap:10px;width:100%}.fpv>div{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:6px}.fpv>div b{font-size:14px;text-align:center;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.fpl{width:58px;height:58px;border-radius:16px;background:#fff;object-fit:contain;display:grid;place-items:center;font:700 19px var(--num);color:#333}
.fps{font:600 64px/1 var(--num);white-space:nowrap}
.fpe{font-size:13px;font-weight:800;letter-spacing:.14em;padding:6px 16px;border-radius:999px;color:#10220f;background:#7be08f}.fpe.p{background:#ff9b8a;color:#2b0d08}.fpe.n{background:#fcd34d;color:#2b2105}
.fpb{flex:1;overflow:auto;padding:4px 16px 16px;display:flex;flex-direction:column;gap:12px}
.fpb .card{margin:0}
.fpk{font-size:11px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--mu)}
.fpr{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid var(--bd)}.fpk+.fpr,.card>div:first-child+.fpr{border-top:0}
.fpr .mn{width:32px;font:600 15px var(--num);color:var(--mu)}.fpr>.ic{color:var(--acf);flex:none}.fpr b{flex:1;min-width:0}.fpr b small{font-weight:500;color:var(--mu)}.fpr .rs{font-size:12px;font-weight:700;color:var(--mu)}
.fpm{display:flex;gap:8px}.fpm button{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px 6px;border-radius:16px;border:1.5px solid var(--bd);background:var(--bg);color:var(--tx);min-height:0}
.fpm button.on{border-color:var(--acf);background:color-mix(in srgb,var(--acf) 14%,transparent)}.fpm b{font-size:13px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fpm small{font-size:11px;color:var(--mu);font-weight:600}
.fpa{width:44px;height:44px;border-radius:50%;overflow:hidden;display:grid;place-items:center;background:color-mix(in srgb,var(--acf) 18%,transparent);color:var(--acf);font:700 15px var(--num);flex:none}.fpa img{width:100%;height:100%;object-fit:cover}
.fpy{display:flex;align-items:center;gap:12px}.fpy>div{flex:1;min-width:0}.fpy b{font-size:17px}
.fpf{flex:none;padding:12px 16px calc(16px + env(safe-area-inset-bottom));border-top:1px solid var(--bd);display:flex;flex-direction:column;gap:8px;background:var(--bg)}.fpf .two{display:flex;gap:8px}.fpf .two button{flex:1}
.fpf .p{min-height:52px;font-size:16px}`;document.head.append(st);

const seen=()=>{try{return JSON.parse(localStorage.getItem('fps')||'[]')}catch(e){return[]}};
const markSeen=id=>{try{const a=seen().filter(x=>x!==id);a.push(id);localStorage.setItem('fps',JSON.stringify(a.slice(-60)))}catch(e){}};
const day=o=>o.getFullYear()+'-'+String(o.getMonth()+1).padStart(2,'0')+'-'+String(o.getDate()).padStart(2,'0');
const ini=n=>esc(String(n||'?').replace(/[^A-Za-z0-9À-ÿ ]/g,'').split(/\s+/).filter(Boolean).map(w=>w[0]).join('').slice(0,2).toUpperCase()||'?');
const avt=m=>`<span class="fpa">${m&&safeSrc(m.photo)?`<img src="${safeSrc(m.photo)}" alt="">`:ini(m&&m.nick)}</span>`;
const N=(s,k)=>+((s||{})[k])||0;
const line=s=>[N(s,'g')&&N(s,'g')+' gol',N(s,'a')&&N(s,'a')+' assist',N(s,'ps')&&N(s,'ps')+' rig. parati',N(s,'gs')&&N(s,'gs')+' subiti'].filter(Boolean).join(' · ')||'presente';
function cands(x){const out=[];(x.present||[]).forEach(id=>{const m=mbr(x,id),s=(x.stats||{})[id];if(!m||m.role==='dirigente')return;let r=rate(s||{});if(m.pos==='P'&&!N(s,'gs'))r+=1;out.push({m,s:s||{},r})});return out.sort((a,b)=>b.r-a.r).slice(0,3)}
function goals(x){const ev=x.events||[];let a=0,b=0;const rows=[];
  const nomin=lvNoMin(ev);ev.forEach(e=>{if(e.k==='g'){a++;rows.push({m:nomin?null:e.m,p:e.p,as:e.a,sc:a+'–'+b})}else if(e.k==='opp'||e.k==='og')b++});
  if(!rows.length)Object.entries(x.stats||{}).filter(([,s])=>N(s,'g')>0).sort((p,q)=>N(q[1],'g')-N(p[1],'g')).forEach(([id,s])=>rows.push({p:id,n:N(s,'g')}));
  return rows}
function html(x,mgr){const T=S.teams.find(t=>t.id===x.tid)||{},a=+x.gf||0,b=+x.ga||0,pz=typeof pensRes==='function'&&pensRes(x),es=a>b?['','VITTORIA']:a<b?['p','SCONFITTA']:pz==='v'?['','VITTORIA AI RIGORI']:pz==='p'?['p','SCONFITTA AI RIGORI']:['n','PAREGGIO'];
  const lg=(src,name)=>safeSrc(src)?`<img class="fpl" src="${safeSrc(src)}" alt="">`:`<span class="fpl">${ini(name)}</span>`;
  const nk=id=>esc((mbr(x,id)||{}).nick||'?');
  const gr=goals(x),cards=Object.entries(x.stats||{}).filter(([,s])=>N(s,'y')||N(s,'r')).map(([id,s])=>nk(id)+(N(s,'r')?' (rosso)':' (giallo)'));
  const marc=`<div class="card"><div style="display:flex;justify-content:space-between;margin-bottom:4px"><span class="fpk">Marcatori</span><span class="mu" style="font-size:12px">${(x.present||[]).length} presenti</span></div>
    ${gr.length?gr.map(r=>`<div class="fpr">${r.n?'':`<span class="mn">${r.m?r.m+"'":''}</span>`}${ic('ball')}<b>${r.p?nk(r.p):'Gol'}${r.n>1?' ×'+r.n:''}${r.as?` <small>· assist ${nk(r.as)}</small>`:''}</b>${r.sc?`<span class="rs">${r.sc}</span>`:''}</div>`).join(''):'<p class="mu" style="margin:6px 0">Nessun gol registrato.</p>'}
    ${cards.length?`<p class="mu" style="margin:8px 0 2px;font-size:12px">Cartellini: ${cards.join(', ')}</p>`:''}</div>`;
  let mid,foot;
  if(mgr){const cs=cands(x),sel=S.fpSel||x.mvp||(cs[0]&&cs[0].m.id);
    mid=cs.length?`<div class="card"><div class="fpk" style="margin-bottom:10px">Migliore in campo</div><div class="fpm">${cs.map(c=>`<button class="${c.m.id===sel?'on':''}" onclick="S.fpSel='${c.m.id}';render()">${avt(c.m)}<b>${esc(c.m.nick)}</b><small>${line(c.s)}</small></button>`).join('')}</div><p class="mu" style="margin:10px 0 0;font-size:12px;white-space:normal">Proposti dall'app in base alle statistiche. Tocca per scegliere.</p></div>`:'';
    foot=`<button class="p" onclick="fpSave('${x.id}',true)">${ic('share')} Salva e condividi il risultato</button><div class="two"><button onclick="fpFix('${x.id}')">${ic('pen')} Correggi</button><button onclick="fpSave('${x.id}',false)">Solo salva</button></div>`;
    return [mid+marc,foot,es,T,lg,a,b]}
  const mv=typeof mvp==='function'?mvp(x):null,me=typeof myMember==='function'?myMember():null,ms=me&&(x.present||[]).includes(me.id)?(x.stats||{})[me.id]||{}:null;
  const tot=me&&me.role==='giocatore'&&typeof stats==='function'?stats(me):null;
  mid=(mv&&mv.m?`<div class="card fpy">${avt(mv.m)}<div><div class="fpk">MVP</div><b>${esc(mv.m.nick)}</b><div class="mu" style="font-size:12px">${line((x.stats||{})[mv.m.id])}</div></div><span style="font-size:26px">🏆</span></div>`:'')
    +(ms&&me.role==='giocatore'?`<div class="card"><div class="fpk">La tua partita</div><b style="font-size:16px">${line(ms)}</b>${tot?`<div class="mu" style="font-size:12px">Stagione: ${tot.g} gol e ${tot.a} assist in ${tot.p} ${tot.p===1?'presenza':'presenze'}</div>`:''}</div>`:'');
  foot=`<div class="two"><button class="p" onclick="fpShare('${x.id}')">${ic('share')} Condividi</button><button onclick="fpClose()">Vai alla partita</button></div>`;
  return [mid+marc,foot,es,T,lg,a,b]}
function which(){if(S.fp)return{id:S.fp,mgr:true};
  if(!S.mid||S.pd||(typeof editOn==='function'&&editOn()))return null;
  const x=S.matches.find(m=>m.id===S.mid);if(!x||!x.played||!x.date)return null;
  const n=new Date(),y=new Date(n.getTime()-864e5);if(x.date!==day(n)&&x.date!==day(y))return null;
  if(seen().includes(x.id))return null;return{id:x.id,mgr:false}}
function sync(){let w=document.getElementById('fpw');const q=which(),x=q&&S.matches.find(m=>m.id===q.id);
  if(!x){if(w){w.hidden=true;w.innerHTML='';w.dataset.h=''}return}
  const [body,foot,es,T,lg,a,b]=html(x,q.mgr);const ph=[x.tourn,typeof matchPhase==='function'?matchPhase(x):''].filter(Boolean).join(' · ');
  const h=`<div class="fph"><div class="fpt"><span style="flex:none;width:44px"></span><span>Fine partita${ph?' · '+esc(ph):''}</span><button class="fpx" onclick="fpClose()" aria-label="Chiudi">×</button></div>
  <div class="fpv"><div>${isInh(x)?shirt('a','fpl'):lg(T.logo,T.name)}<b>${esc(isInh(x)?SDN.a:T.name||'Noi')}</b></div><span class="fps">${a} – ${b}</span><div>${isInh(x)?shirt('b','fpl'):lg(x.oppLogo,x.opp)}<b>${esc(isInh(x)?SDN.b:x.opp||'')}</b></div></div><span class="fpe ${es[0]}">${es[1]}</span>${(p=>p?`<div class="fpk" style="margin-top:6px;color:inherit;opacity:.9">Rigori ${p.h} – ${p.a}</div>`:'')(typeof pensOf==='function'&&pensOf(x))}</div>
  <div class="fpb">${body}</div><div class="fpf">${foot}</div>`;
  if(!w){w=document.createElement('div');w.id='fpw';w.setAttribute('role','dialog');w.setAttribute('aria-label','Fine partita');document.body.append(w)}
  if(w.dataset.h!==h){const sc=(w.querySelector('.fpb')||{}).scrollTop||0;w.innerHTML=h;w.dataset.h=h;const nb=w.querySelector('.fpb');if(nb)nb.scrollTop=sc}w.hidden=false}
window.fpClose=function(){const q=which();if(q)markSeen(q.id);S.fp=null;S.fpSel=null;setTimeout(render,0)};
window.fpShare=function(id){markSeen(id);S.fp=null;const e=S.edit;S.edit=false;render();try{previewMatch(id)}finally{S.edit=e}};
window.fpSave=async function(id,share){const x=S.matches.find(m=>m.id===id);if(!x)return;const c=cands(x),sel=S.fpSel||x.mvp||(c[0]&&c[0].m.id);
  if(sel&&sel!==x.mvp){try{await S.db.doc('matches/'+id).update({mvp:sel});x.mvp=sel}catch(e){toast('MVP non salvato: riprova.');return}}
  toast('Partita salvata',true);if(share)fpShare(id);else{markSeen(id);S.fp=null;S.fpSel=null;render()}};
window.fpFix=function(id){markSeen(id);S.fp=null;S.fpSel=null;if(typeof setEdit==='function')setEdit(true);S.mid=id;S.mt='stats';render()};
const inst=()=>{const r=window.render;if(typeof r!=='function'||r.fp)return;const w=function(){const o=r.apply(this,arguments);try{sync()}catch(e){}return o};w.fp=1;window.render=w;try{render=w}catch(e){}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',inst);else inst();
})();

// ===== Correggere la cronaca =====
// Toglie (sg=-1) o rimette (sg=+1) gli effetti di un evento su risultato e statistiche.
const lvFx=(d,e,sg)=>{const up=(p,k)=>{if(!p)return;if(sg>0){const s=lvStat(d,p);s[k]=(+s[k]||0)+1}else lvDec(d.stats[p],k)};
  if(e.k==='g'){up(e.p,'g');up(e.a,'a');d.gf=Math.max(0,d.gf+sg)}
  else if(e.k==='opp'){d.ga=Math.max(0,d.ga+sg);up(e.gk,'gs')}
  else if(e.k==='og'){up(e.p,'og');d.ga=Math.max(0,d.ga+sg);up(e.gk,'gs')}
  else if(e.k==='ps')up(e.gk,'ps');
  else if(e.k==='y'||e.k==='r')up(e.p,e.k)};
function evEdit(id,i){
  const b=S.matches.find(m=>m.id===id);if(!b)return;const x=lvEff(b),e=(x.events||[])[i];if(!e)return;
  const ps=livePlayers(x).sort((a,c)=>String(a.nick||'').localeCompare(String(c.nick||'')));
  const sel=(fid,lab,cur,none)=>`<label for="${fid}">${lab}</label><select id="${fid}">${none?`<option value="">${none}</option>`:''}${ps.map(m=>`<option value="${m.id}"${m.id===cur?' selected':''}>${esc(m.nick)}${m.pos==='P'?' (portiere)':''}</option>`).join('')}</select>`;
  const T={g:'Gol nostro',opp:'Gol '+(x.opp||'avversario'),og:'Autogol',ps:'Rigore parato',y:spw('card',x),r:spw('card',x)}[e.k]||'Evento';
  let f='';
  if(e.k==='g')f=sel('ev-p','Marcatore',e.p,'Non indicato')+sel('ev-a','Assist',e.a,'Nessun assist');
  else if(e.k==='og')f=sel('ev-p','Autogol di',e.p)+sel('ev-gk','Portiere in porta',e.gk,'Non indicato');
  else if(e.k==='opp'||e.k==='ps')f=sel('ev-gk','Portiere in porta',e.gk,'Non indicato');
  else if(e.k==='y'||e.k==='r')f=sel('ev-p','Giocatore',e.p)+`<label for="ev-k">${isPN(x)?'Tipo':'Colore'}</label><select id="ev-k"><option value="y"${e.k==='y'?' selected':''}>${spw('y',x)}</option><option value="r"${e.k==='r'?' selected':''}>${spw('r',x)}</option></select>`;
  sheet(`<h2 style="margin-top:0">Correggi: ${esc(T)}</h2>${f}<label for="ev-m">Minuto</label><input id="ev-m" type="number" inputmode="numeric" min="1" max="200" placeholder="Non indicato" value="${e.m?esc(e.m):''}">
  <p class="mu" style="white-space:normal;font-size:13px">Risultato e statistiche si aggiornano da soli.</p>
  <div class="row" style="margin-top:14px"><button class="p" onclick="evSave('${id}',${i})">Salva</button><button onclick="closeSheet()">Annulla</button></div>
  <button class="d" style="width:100%;margin-top:10px" onclick="evDel('${id}',${i})">Elimina evento</button>`)}
function evSave(id,i){const g=k=>{const el=document.getElementById(k);return el?el.value:undefined};
  const p=g('ev-p'),a=g('ev-a'),gk=g('ev-gk'),k=g('ev-k'),m=parseInt(g('ev-m'),10);
  lvApply(id,d=>{const old=d.events[i];if(!old)return;lvFx(d,old,-1);const ne={...old};
    if(p!==undefined)ne.p=p||null;if(a!==undefined){if(a&&a!==ne.p)ne.a=a;else delete ne.a}if(gk!==undefined)ne.gk=gk||null;if(k)ne.k=k;
    if(m>0)ne.m=m;else delete ne.m;
    d.events[i]=ne;lvFx(d,ne,1)});
  closeSheet();toast('Evento corretto',true)}
function evDel(id,i){closeSheet();ask({title:'Eliminare questo evento?',msg:'Si tolgono anche il gol o il cartellino dal risultato e dalle statistiche.',ok:'Elimina',danger:1,fn:()=>{
  lvApply(id,d=>{const old=d.events[i];if(!old)return;lvFx(d,old,-1);d.events.splice(i,1)});toast('Evento eliminato',true)}})}
(function(){const st=document.createElement('style');st.textContent=`.lve.lved{cursor:pointer;position:relative;padding-right:26px;border-radius:10px}.lve.lved:active{background:color-mix(in srgb,var(--acf) 10%,transparent)}.lvpen{position:absolute;right:4px;top:50%;transform:translateY(-50%);color:var(--mu)}.lvpen .ic{width:14px;height:14px}.lvhint{margin:4px 0 8px;font-size:13px;white-space:normal}.lvlog li.lvht{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:4px 0;padding:8px 12px;border:0;border-radius:10px;background:color-mix(in srgb,var(--tx) 8%,transparent);font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--mu)}.lvlog li.lvht b{color:var(--tx);font:700 15px/1 var(--num);font-variant-numeric:tabular-nums}.lvhtb{width:100%;min-height:48px;border-radius:16px;font-weight:800}`;document.head.append(st)})();
