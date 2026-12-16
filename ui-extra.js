// ===== Stile e funzioni extra: pannelli dal basso, ricerca rosa, andamento, offline, installazione =====
(function(){const st=document.createElement('style');st.textContent=`.splash{display:grid;place-items:center;gap:10px;min-height:70vh;text-align:center}.splash img{border-radius:24px;animation:spl 1.4s ease-in-out infinite}@keyframes spl{50%{transform:scale(1.07);opacity:.75}}
#offline{position:fixed;top:0;left:0;right:0;z-index:90;padding:calc(6px + env(safe-area-inset-top,0px)) 12px 6px;background:#b3261e;color:#fff;text-align:center;font-size:13px;font-weight:600}
.fmrow{display:flex;gap:6px;overflow-x:auto;margin-top:8px;padding-bottom:4px}.fmx{flex:1 0 68px;min-width:68px;border-radius:12px;padding:8px 5px;text-align:center;color:#0b1220}.fmx b{display:block;font-size:17px}.fmx span{display:block;margin-top:2px;font-size:10.5px;line-height:1.15;font-weight:600;opacity:.85;white-space:normal;overflow-wrap:break-word;word-break:normal;hyphens:none}.fmx.v{background:#34d399}.fmx.n{background:#fbbf24}.fmx.p{background:#f87171}
.a2hs{position:fixed;left:12px;right:12px;bottom:calc(var(--navh,64px) + env(safe-area-inset-bottom,0px) + 12px);max-width:560px;margin:0 auto;z-index:55;display:flex;align-items:center;gap:8px;background:var(--sf);color:var(--tx);border:1px solid var(--bd);border-radius:16px;padding:10px 12px;box-shadow:0 8px 24px rgba(0,0,0,.3)}.a2hs span{flex:1;font-weight:600;font-size:14px}body:has(#a2hs) .view .pg{padding-bottom:calc(env(safe-area-inset-bottom,0px) + 104px)}
.lvclk{display:flex;align-items:center;gap:8px;margin:8px 0}.lvclk b{font-size:26px;font-variant-numeric:tabular-nums;margin-right:auto}.stps{padding-left:20px;line-height:1.7}`;document.head.append(st)})();

// Pannello dal basso (resta fuori da #app, quindi non sparisce quando l'app si ridisegna).
function sheet(html){closeSheet();const w=document.createElement('div');w.className='pmw';w.id='sheet';w.style.zIndex=70;w.innerHTML='<div class="pm" role="dialog" aria-modal="true">'+html+'</div>';w.onclick=e=>{if(e.target===w)closeSheet()};document.body.append(w);return w}
function closeSheet(){document.getElementById('sheet')?.remove()}
function sheetErr(m){const e=document.getElementById('sheet-err');if(e)e.textContent=m}
function ask(o){window._askFn=o.fn;sheet(`<h2 style="margin-top:0">${o.title}</h2>${o.msg?`<p class="mu">${o.msg}</p>`:''}<div class="row" style="margin-top:14px"><button class="${o.danger?'d':'p'}" onclick="const f=window._askFn;closeSheet();f&&f()">${o.ok||'Conferma'}</button>${o.only?'':'<button onclick="closeSheet()">Annulla</button>'}</div>`);if(o.only)document.getElementById('sheet').onclick=null}

// Modifica carta in un pannello: la rosa resta dov'era.
function openEdit(id){const m=S.members.find(x=>x.id===id);if(!m)return;S.pd=null;photoData=null;render();sheet(editCard(m))}

// "Diventa giocatore": ruolo e numero nel pannello, senza finestre di sistema.
let _bp={};
function becomePlayer(id,keep){const m=S.members.find(x=>x.id===id);if(!m)return;_bp={id,keep:!!keep,pos:POS[m.pos]?m.pos:(POS[S.profile?.pos]?S.profile.pos:'C')};
  sheet(`<h2 style="margin-top:0">${keep?'Gioca anche':'Diventa giocatore'}</h2>${keep?'<p class="mu" style="white-space:normal">Resta dirigente con tutti i poteri e in più gioca: compare tra i convocati, risponde Ci sono / Non ci sono e ha le sue statistiche.</p>':'<p class="mu" style="white-space:normal">Diventa un giocatore senza poteri. Per tenerli usa “Gioca anche”.</p>'}<label>Ruolo in campo</label><div class="seg" id="bp-pos">${Object.entries(POS).map(([k,n])=>`<button type="button" data-k="${k}" class="${k===_bp.pos?'on':''}" onclick="_bp.pos='${k}';document.querySelectorAll('#bp-pos button').forEach(b=>b.classList.toggle('on',b.dataset.k==='${k}'))">${n}</button>`).join('')}</div><label>Numero di maglia</label><input id="bp-num" type="number" inputmode="numeric" min="0" max="99" value="${esc(m.num||S.profile?.num||'')}"><div class="err" id="sheet-err"></div><div class="row" style="margin-top:12px"><button class="p" onclick="becomePlayerSave()">Conferma</button><button onclick="closeSheet()">Annulla</button></div>`)}
function becomePlayerSave(){const n=$('bp-num').value.trim();if(!n)return sheetErr('Indica il numero di maglia.');const m=S.members.find(x=>x.id===_bp.id),t=S.teams.find(x=>x.id===m.tid);
  S.db.doc('members/'+_bp.id).update({role:'giocatore',pos:_bp.pos,num:n,admin:!!(_bp.keep||(t&&t.owner===m.uid))});closeSheet()}

// Ricerca nella rosa (filtra senza ridisegnare, così la tastiera resta aperta).
const rosaQ=m=>((m.nick||'')+' '+(m.name||'')).toLowerCase();
function rosaSearch(v){S.rq=v;const q=v.trim().toLowerCase();document.querySelectorAll('[data-q]').forEach(e=>e.style.display=q&&!e.dataset.q.includes(q)?'none':'');let any=false;
  document.querySelectorAll('h2.rh').forEach(h=>{const n=h.nextElementSibling,on=!!n&&[...n.querySelectorAll('[data-q]')].some(e=>e.style.display!=='none');h.style.display=n.style.display=on?'':'none';any=any||on});
  const z=document.getElementById('rnone2');if(z)z.style.display=q&&!any?'':'none'}

// Andamento dell'overall del giocatore partita dopo partita (stessa formula di ovr()).
function ovrSeries(m){const w=W[m.pos]||[0,0],t={p:0,g:0,a:0,og:0,y:0,r:0,gs:0,ps:0},out=[];
  S.matches.filter(x=>x.tid===m.tid&&x.played&&inSeason(x)&&offMatch(x)&&(x.present||[]).includes(m.id)).sort((a,b)=>a.date<b.date?-1:1).forEach(x=>{const s=(x.stats||{})[m.id]||{};t.p++;for(const k of['g','a','og','y','r','gs','ps'])t[k]+=+s[k]||0;
    let o=55+t.g*w[0]+t.a*w[1]+t.p*.6-t.og*3-t.y*.5-t.r*2;if(m.pos==='P')o+=t.p-t.gs*.7+t.ps*2;out.push({o:Math.max(40,Math.min(99,Math.round(o)))})});return out}
function ovrChart(m){const s=ovrSeries(m);if(s.length<2)return '';const w=300,h=84,p=10,lo=Math.min(...s.map(e=>e.o)),hi=Math.max(...s.map(e=>e.o)),rg=Math.max(4,hi-lo),X=i=>p+i*(w-2*p)/(s.length-1),Y=o=>h-p-(o-lo)/rg*(h-2*p);
  return `<h2>Andamento overall</h2><div class="card" style="padding:10px"><svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Overall dopo ogni partita, da ${s[0].o} a ${s[s.length-1].o}"><polyline points="${s.map((e,i)=>X(i).toFixed(1)+','+Y(e.o).toFixed(1)).join(' ')}" fill="none" stroke="var(--acf)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${s.map((e,i)=>`<circle cx="${X(i).toFixed(1)}" cy="${Y(e.o).toFixed(1)}" r="3.5" fill="var(--acf)"/>`).join('')}</svg><div class="row" style="justify-content:space-between;align-items:center"><span class="mu">${s[0].o}</span><span class="mu">${s.length} partite</span><b>${s[s.length-1].o}</b></div></div>`}

// Avviso "Sei offline".
(function(){const sync=()=>{let b=document.getElementById('offline');if(navigator.onLine){b&&b.remove();return}if(!b){b=document.createElement('div');b.id='offline';b.setAttribute('role','status');b.textContent='Sei offline: le modifiche non verranno salvate finché manca la rete.';document.body.append(b)}};
  addEventListener('offline',sync);addEventListener('online',()=>{sync();if(typeof toast==='function')toast('Di nuovo online',true)});sync()})();

// Invito ad aggiungere l'app alla schermata Home.
(function(){let ev=null,shown=false;const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone,ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();ev=e});
  window.a2hsLater=()=>{document.getElementById('a2hs')?.remove();try{localStorage.setItem('a2hs',Date.now()+30*864e5)}catch(e){}};
  window.a2hsGo=()=>{if(ev){ev.prompt();ev=null;a2hsLater()}else a2hsHow()};
  window.a2hsHow=()=>{const I=['Apri l’app con <b>Safari</b>.','Tocca <b>Condividi</b> (il quadrato con la freccia verso l’alto).','Scorri e tocca <b>Aggiungi alla schermata Home</b>.','Conferma con <b>Aggiungi</b>.'],A=['Apri l’app con <b>Chrome</b>.','Tocca i tre puntini <b>⋮</b> in alto a destra.','Tocca <b>Installa app</b> (o <b>Aggiungi a schermata Home</b>).','Conferma con <b>Installa</b>.'],blk=(t,l)=>`<h3>${t}</h3><ol class="stps">${l.map(s=>`<li>${s}</li>`).join('')}</ol>`;
    sheet(`<h2 style="margin-top:0">Aggiungi l’app alla Home</h2><p class="mu">Si apre a schermo intero, come un’app, e la ritrovi con un tocco.</p>${ios?blk('iPhone / iPad',I)+blk('Android',A):blk('Android',A)+blk('iPhone / iPad',I)}<div class="row" style="margin-top:12px"><button class="p" onclick="closeSheet();a2hsLater()">Ho capito</button></div>`)};
  setInterval(()=>{if(shown||standalone()||!document.querySelector('.bn'))return;let t=0;try{t=+localStorage.getItem('a2hs')||0}catch(e){}if(Date.now()<t)return;shown=true;
    const d=document.createElement('div');d.id='a2hs';d.className='a2hs';d.innerHTML='<span>Aggiungi l’app alla schermata Home</span><button class="s" onclick="a2hsGo()">'+(ev?'Installa':'Come si fa')+'</button><button class="s" onclick="a2hsLater()" aria-label="Chiudi">✕</button>';document.body.append(d)},4000)})();

// ===== Schermate vuote, scheletro, festa al gol =====
(function(){const st=document.createElement('style');st.textContent=`.empty{text-align:center;padding:28px 16px;border:1px dashed var(--bd);border-radius:18px;margin:8px 0}.eic{width:56px;height:56px;margin:0 auto 10px;border-radius:50%;display:grid;place-items:center;background:var(--bd);background:color-mix(in srgb,var(--acf) 18%,var(--bg));color:var(--acf)}.eic .ic{width:28px;height:28px}.empty b{display:block;font-size:17px}.empty p{margin:6px 0 12px}
.sk-b{border-radius:16px;background:var(--bd);animation:skl 1.3s ease-in-out infinite}@keyframes skl{50%{opacity:.45}}@media (prefers-reduced-motion:reduce){.sk-b,.splash img{animation:none}}`;document.head.append(st)})();
const emptyState=(i,t,x,b)=>`<div class="empty"><div class="eic">${ic(i)}</div><b>${t}</b><p class="mu">${x}</p>${b||''}</div>`;
function confetti(){if(confetti.on||matchMedia('(prefers-reduced-motion: reduce)').matches)return;confetti.on=1;const c=document.createElement('canvas'),w=c.width=innerWidth,h=c.height=innerHeight;c.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:95';document.body.append(c);
  const g=c.getContext('2d'),acc=getComputedStyle(document.documentElement).getPropertyValue('--acf').trim()||'#f5c518',cols=[acc,'#ffd54a','#ffffff','#34d399','#60a5fa','#f87171'],t0=performance.now(),
  ps=Array.from({length:(navigator.hardwareConcurrency||4)<=4?28:44},()=>({x:w/2,y:h*.38,vx:(Math.random()-.5)*14,vy:-Math.random()*13-3,s:6+Math.random()*7,r:Math.random()*6,vr:(Math.random()-.5)*.4,c:cols[Math.random()*cols.length|0]}));
  (function f(t){const k=t-t0;g.clearRect(0,0,w,h);ps.forEach(p=>{p.vy+=.45;p.vx*=.992;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;g.globalAlpha=Math.max(0,1-k/1800);g.setTransform(Math.cos(p.r),Math.sin(p.r),-Math.sin(p.r),Math.cos(p.r),p.x,p.y);g.fillStyle=p.c;g.fillRect(-p.s/2,-p.s/3,p.s,p.s*.6)});g.setTransform(1,0,0,1,0,0);if(k<1800)requestAnimationFrame(f);else{c.remove();confetti.on=0}})(t0)}

// ===== Storico contro un avversario =====
function h2hCard(tid,opp,exId,quiet){const k=String(opp||'').trim().toLowerCase();if(!k||isInh(S.matches.find(x=>x.id===exId)))return '';
  const l=S.matches.filter(x=>x.tid===tid&&x.played&&x.id!==exId&&!isInh(x)&&String(x.opp||'').trim().toLowerCase()===k).sort((a,b)=>a.date<b.date?1:-1);
  const lg=(S.matches.find(x=>x.id===exId)||{}).oppLogo||(S.matches.find(x=>x.tid===tid&&x.oppLogo&&String(x.opp||'').trim().toLowerCase()===k)||{}).oppLogo,lsrc=lg&&safeSrc(lg);
  const dot=(c)=>typeof logoDot==='function'?logoDot(lg,opp,c):(lsrc?`<img loading="lazy" decoding="async" class="crest sm" src="${lsrc}" alt="">`:'');
  if(!l.length)return quiet?'':`<div class="card h2n">${dot('big')}<div><b>${esc(opp)}</b><span class="mu">Nessun precedente tra voi</span></div><span class="tag2 on">Prima sfida</span></div>`;
  // stesso aspetto delle partite in Home: data, logo, torneo, risultato colorato; si tocca per aprire la partita
  const r=teamRec(l),row=x=>{const d=dt(x.date),k=x.gf>x.ga?'v':x.gf<x.ga?'p':'n';return `<button class="hm-row" onclick="typeof openMatchFromMatch==='function'?openMatchFromMatch('${x.id}'):(S.mid='${x.id}',S.mt=null,render())"><span class="hm-d"><b>${d.d}</b>${d.m}</span>${dot('')}<span class="hm-t"><b>${esc(x.opp||'')}</b><span>${esc([x.tourn||'Amichevole',typeof matchPhase==='function'?matchPhase(x):''].filter(Boolean).join(' · '))} · ${String(x.date||'').slice(0,4)}</span></span><span class="hm-s ${k}">${esc(x.gf)}–${esc(x.ga)}</span></button>`};
  return `<div class="card h2h"><div class="h2h-hd">${dot('big')}<div><b>Storico contro ${esc(opp)}</b><span class="mu">${r.g} ${r.g===1?'partita':'partite'} · ${r.v}V ${r.n}N ${r.p}P · gol ${r.gf}-${r.ga}</span></div></div>${l.slice(0,5).map(row).join('')}</div>`}
function h2hLive(v){const e=document.getElementById('h2h-live');if(e)e.innerHTML=h2hCard(S.tid,v,null,true)}

// ===== Calendario (.ics): una partita o tutte quelle in programma, con promemoria un'ora prima =====
function addToCalendar(id){const T=S.teams.find(t=>t.id===S.tid)||{},today=new Date().toISOString().slice(0,10),
  ms=id?[S.matches.find(m=>m.id===id)].filter(Boolean):S.matches.filter(m=>m.tid===S.tid&&!m.played&&m.date>=today).sort((a,b)=>a.date<b.date?-1:1);
  if(!ms.length){toast('Nessuna partita in programma da aggiungere.');return}
  const e=s=>String(s||'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n'),p2=n=>String(n).padStart(2,'0'),ymd=d=>d.getFullYear()+p2(d.getMonth()+1)+p2(d.getDate()),stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const ev=ms.map(x=>{const y=+x.date.slice(0,4),mo=+x.date.slice(5,7)-1,dd=+x.date.slice(8,10),md=matchDetail(x),tm=(md.time||'').match(/^(\d{2}):(\d{2})/);let s,en;
    if(tm){const end=new Date(y,mo,dd,+tm[1]+1,+tm[2]+30);s='DTSTART:'+ymd(new Date(y,mo,dd))+'T'+tm[1]+tm[2]+'00';en='DTEND:'+ymd(end)+'T'+p2(end.getHours())+p2(end.getMinutes())+'00'}
    else{s='DTSTART;VALUE=DATE:'+ymd(new Date(y,mo,dd));en='DTEND;VALUE=DATE:'+ymd(new Date(y,mo,dd+1))}
    return ['BEGIN:VEVENT','UID:'+x.id+'@squadra','DTSTAMP:'+stamp,s,en,'SUMMARY:'+e((T.name||'Squadra')+' vs '+x.opp),md.location?'LOCATION:'+e(md.location):'',(x.tourn||x.field)?'DESCRIPTION:'+e([x.tourn,x.field?'Campo '+x.field:''].filter(Boolean).join(' · ')):'','BEGIN:VALARM','TRIGGER:-PT60M','ACTION:DISPLAY','DESCRIPTION:Partita tra un’ora','END:VALARM','END:VEVENT'].filter(Boolean).join('\r\n')}).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Squadra//IT\r\nCALSCALE:GREGORIAN\r\n'+ev+'\r\nEND:VCALENDAR\r\n'],{type:'text/calendar'}));a.download=id?'partita-'+ms[0].date+'.ics':'partite.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}

// ===== Immagini da condividere: classifica, carta, riepilogo stagione =====
const seasonLabel=()=>{const a=activeSeason();return a==='all'?'TUTTE LE STAGIONI':String(a)};
// fmts=true: scelta Storia (1080×1920) / Post (1080×1350, 4:5, non tagliato nei caroselli Instagram); draw legge l'altezza da ctx.canvas.height
async function shareImage(title,name,draw,layouts,key,fmts){
  let lay=layouts?(()=>{try{const v=localStorage.getItem(key);return layouts.some(l=>l[0]===v)?v:layouts[0][0]}catch(e){return layouts[0][0]}})():null,url=null,ver=0,fmt=fmts?(()=>{try{return localStorage.getItem('shareFmt')==='post'?'post':'storia'}catch(e){return 'storia'}})():'storia';
  sheet(`<h2 style="margin-top:0">${title}</h2>${fmts?`<div class="seg" id="si-fmt" style="margin-bottom:8px">${[['storia','Storia 9:16'],['post','Post / carosello 4:5']].map(([k,n])=>`<button type="button" data-f="${k}" class="${k===fmt?"on":""}">${n}</button>`).join("")}</div>`:""}${layouts?`<div class="seg seg-wrap" id="si-lay">${layouts.map(([k,n])=>`<button type="button" data-l="${k}" class="${k===lay?"on":""}">${n}</button>`).join("")}</div>`:""}<p class="mu" id="si-st">Generazione immagine…</p><div id="si-img"></div><div class="row" style="margin-top:12px"><button class="p" id="si-sh" disabled>Condividi immagine</button><button id="si-dl" disabled>Scarica PNG</button><button onclick="closeSheet()">Chiudi</button></div>`);
  const go=async()=>{const v=++ver;try{
    if(document.fonts){await Promise.all([document.fonts.load('700 100px Oswald'),document.fonts.load('500 30px Oswald'),ensureCaveat()]).catch(()=>{});await document.fonts.ready}
    const team=S.teams.find(t=>t.id===S.tid)||{},P={...formationDefaults(team,await reportPalette(team)),...(teamShareStyle(team,'result').palette||{})},logo=await reportLogo(team.logo),H=fmt==='post'?1350:1920,c=document.createElement('canvas');c.width=1080;c.height=H;const ctx=c.getContext('2d');
    ctx.fillStyle=P.background;ctx.fillRect(0,0,1080,H);const g=ctx.createRadialGradient(540,0,60,540,0,1100);g.addColorStop(0,P.accent);g.addColorStop(1,'rgba(0,0,0,0)');ctx.globalAlpha=.35;ctx.fillStyle=g;ctx.fillRect(0,0,1080,H);ctx.globalAlpha=1;
    await draw(ctx,P,team,logo,lay);
    const blob=await new Promise((r,j)=>c.toBlob(b=>b?r(b):j(),'image/png'));if(v!==ver||!document.getElementById('si-img'))return;
    if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(blob);const fn=name+(fmt==='post'?'-post':''),file=new File([blob],fn+'.png',{type:'image/png'}),im=new Image();im.src=url;im.alt=title;im.style.cssText='display:block;height:min(55vh,600px);width:auto;max-width:100%;margin:0 auto;border-radius:12px';$('si-img').replaceChildren(im);
    const can=!!navigator.canShare?.({files:[file]}),u=url,dl=()=>{const a=document.createElement('a');a.href=u;a.download=fn+'.png';a.click()};
    $('si-st').textContent=fmt==='post'?(can?'Immagine pronta: scegli Instagram e poi Post (va bene anche nel carosello).':'Immagine pronta. Scarica il PNG e caricalo nel tuo post o carosello.'):can?'Immagine pronta: scegli Instagram e poi Storia.':'Immagine pronta. Scarica il PNG e caricalo nella tua storia.';$('si-sh').textContent=can?'Condividi immagine':'Salva immagine';
    $('si-sh').onclick=async()=>{if(!can)return dl();try{await navigator.share({files:[file],title})}catch(e){if(e.name!=='AbortError')$('si-st').textContent='Condivisione non riuscita. Usa Scarica PNG.'}};$('si-dl').onclick=dl;$('si-sh').disabled=$('si-dl').disabled=false;
  }catch(e){const s=$('si-st');if(s&&v===ver)s.textContent='Impossibile generare l’immagine. Riprova.'}};
  if(layouts)document.querySelectorAll('#si-lay button').forEach(b=>b.onclick=()=>{lay=b.dataset.l;try{localStorage.setItem(key,lay)}catch(e){}document.querySelectorAll('#si-lay button').forEach(x=>x.classList.toggle('on',x===b));$('si-st').textContent='Generazione immagine…';$('si-sh').disabled=$('si-dl').disabled=true;go()});
  if(fmts)document.querySelectorAll('#si-fmt button').forEach(b=>b.onclick=()=>{fmt=b.dataset.f;try{localStorage.setItem('shareFmt',fmt)}catch(e){}document.querySelectorAll('#si-fmt button').forEach(x=>x.classList.toggle('on',x===b));$('si-st').textContent='Generazione immagine…';$('si-sh').disabled=$('si-dl').disabled=true;go()});
  await go()}
function statHead(ctx,P,team,logo,kicker,y0=130){const W=1080;if(logo){ctx.save();ctx.beginPath();ctx.arc(W/2,y0+60,60,0,Math.PI*2);ctx.clip();ctx.drawImage(logo,W/2-60,y0,120,120);ctx.restore()}
  let sz=80;const nm=(team.name||'').toUpperCase();ctx.textAlign='center';ctx.fillStyle=P.text;do{sz-=4;ctx.font=`700 ${sz}px Oswald, sans-serif`}while(ctx.measureText(nm).width>900&&sz>36);ctx.fillText(nm,W/2,y0+215);
  ctx.fillStyle=P.accent;if('letterSpacing' in ctx)ctx.letterSpacing='8px';let ks=34;do{ctx.font=`700 ${ks}px Oswald, sans-serif`;ks-=2}while(ctx.measureText(kicker).width>960&&ks>22);ctx.fillText(reportFit(ctx,kicker,960),W/2+4,y0+275);if('letterSpacing' in ctx)ctx.letterSpacing='0px'}
function statTile(ctx,P,x,y,w,h,val,label){ctx.fillStyle='rgba(255,255,255,.08)';reportRoundRect(ctx,x,y,w,h,24);ctx.fill();ctx.textAlign='center';ctx.fillStyle=P.accent;ctx.font=`700 ${Math.round(h*.42)}px Oswald, sans-serif`;ctx.fillText(val,x+w/2,y+h*.6);ctx.fillStyle=P.text;ctx.globalAlpha=.75;ctx.font='500 28px Oswald, sans-serif';ctx.fillText(label,x+w/2,y+h*.88);ctx.globalAlpha=1}
async function drawAv(ctx,m,cx,cy,r,P){ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.clip();const im=m.photo?await reportLogo(m.photo):null;
  if(im){const s=Math.max(2*r/im.width,2*r/im.height);ctx.drawImage(im,cx-im.width*s/2,cy-im.height*s/2,im.width*s,im.height*s)}else{ctx.fillStyle=P.accent;ctx.fillRect(cx-r,cy-r,2*r,2*r);ctx.fillStyle=fxContrast(P.accent);ctx.font=`700 ${r}px Oswald, sans-serif`;ctx.textAlign='center';ctx.fillText((m.nick||'?')[0].toUpperCase(),cx,cy+r*.35)}
  ctx.restore();ctx.strokeStyle=P.accent;ctx.lineWidth=5;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke()}
function shareClass(){const t=S.teams.find(x=>x.id===S.tid)||{},cs=['ov','g','a','p'].includes(S.cs)?S.cs:'sq',lab={sq:'STAGIONE',ov:'OVERALL',g:'MARCATORI',a:'ASSIST',p:'PRESENZE'}[cs];
  shareImage('Classifica '+lab.toLowerCase(),'classifica-'+cs,async(ctx,P,team,logo)=>{
    statHead(ctx,P,team,logo,(cs==='sq'?'RIEPILOGO':'CLASSIFICA '+lab)+' · '+seasonLabel());
    if(cs==='sq'){const l=S.matches.filter(x=>x.tid===t.id&&x.played&&inSeason(x)).sort((a,b)=>a.date<b.date?-1:1),r=teamRec(l);
      [[r.g,'GIOCATE'],[r.v,'VITTORIE'],[r.n,'PAREGGI'],[r.p,'SCONFITTE'],[r.gf,'GOL FATTI'],[r.ga,'GOL SUBITI'],[(r.dr>0?'+':'')+r.dr,'DIFF. RETI'],[r.pt,'PUNTI']].forEach((e,i)=>statTile(ctx,P,90+(i%2)*460,620+Math.floor(i/2)*230,440,200,e[0],e[1]));
      ctx.textAlign='center';ctx.fillStyle=P.text;ctx.globalAlpha=.8;ctx.font='700 28px Oswald, sans-serif';ctx.fillText('FORMA',540,1585);ctx.globalAlpha=1;
      l.slice(-5).forEach((x,i,a)=>{const cx=540+(i-(a.length-1)/2)*170;ctx.fillStyle=x.gf>x.ga?'#34d399':x.gf===x.ga?'#fbbf24':'#f87171';reportRoundRect(ctx,cx-72,1615,144,110,22);ctx.fill();ctx.fillStyle='#0b1220';ctx.textAlign='center';ctx.font='700 46px Oswald, sans-serif';ctx.fillText(x.gf+'-'+x.ga,cx,1688)})}
    else{const ms=S.members.filter(m=>m.tid===t.id&&m.role==='giocatore').map(m=>({m,v:cs==='ov'?ovr(m,cscF()):stats(m,cscF())[cs],s:stats(m,cscF())})).filter(a=>a.v>0).sort((a,b)=>b.v-a.v).slice(0,10);
      if(!ms.length){ctx.textAlign='center';ctx.fillStyle=P.text;ctx.font='500 40px Oswald, sans-serif';ctx.fillText('Ancora nessun dato',540,900)}
      for(let i=0;i<ms.length;i++){const y=660+i*108,a=ms[i];ctx.fillStyle=i<3?'rgba(255,255,255,.1)':'rgba(255,255,255,.05)';reportRoundRect(ctx,90,y-48,900,96,26);ctx.fill();ctx.textAlign='center';ctx.fillStyle=['#ffd54a','#dfe5ec','#cd7f32'][i]||P.text;ctx.font='700 46px Oswald, sans-serif';ctx.fillText(i+1,150,y+16);
        await drawAv(ctx,a.m,260,y,36,P);const nm=(a.m.nick||'').toUpperCase(),ov=cs==='ov';let fs=46;ctx.textAlign='left';ctx.fillStyle=P.text;do{ctx.font=`700 ${fs}px Oswald, sans-serif`;fs-=2}while(ctx.measureText(nm).width>(ov?540:480)&&fs>26);ctx.fillText(nm,320,ov?y:y+16);ctx.textAlign='right';ctx.fillStyle=P.accent;ctx.font='700 60px Oswald, sans-serif';ctx.fillText(a.v,955,ov?y+12:y+20);
        if(ov){ctx.fillStyle=P.text;ctx.globalAlpha=.7;ctx.font='500 20px Oswald, sans-serif';ctx.fillText('OVERALL',955,y+40);ctx.textAlign='left';ctx.font='500 28px Oswald, sans-serif';ctx.fillText('GOL '+a.s.g+'  ·  ASSIST '+a.s.a,320,y+36);ctx.globalAlpha=1}}}
    formationFooter(ctx,P.accent,1838,'Forza ragazzi')})}
// Altri stili per "Condividi carta" (giocatori e dirigenti): numeri grandi, scheda a righe, poster
const CARD_LAYOUTS=[['carta','Carta'],['numeri','Numeri'],['scheda','Scheda'],['poster','Poster']];
async function cardAlt(layout,ctx,P,team,logo,m){
  const W=1080,S0=isStaff(m),t=stats(m),o=S0?'':ovr(m),ss=S0?staffStats(m):null,role=S0?'DIRIGENTE':String(POS[m.pos]||'').toUpperCase(),nick=(m.nick||'').toUpperCase();
  const diff=ss?(ss.gf-ss.gs>0?'+':'')+(ss.gf-ss.gs):'',gpp=t.p?(t.g/t.p).toFixed(2):'0';
  const four=S0?[[ss.p,'PRESENZE'],[ss.v,'VITTORIE'],[ss.pct+'%','% VITTORIE'],[diff,'DIFF. RETI']]:[[o,'OVERALL'],[t.g,'GOL'],[t.a,'ASSIST'],[t.p,'PRESENZE']];
  const six=S0?[['Presenze',ss.p],['Vittorie',ss.v],['Pareggi',ss.n],['Sconfitte',ss.s],['% vittorie',ss.pct+'%'],['Gol fatti / subiti',ss.gf+' / '+ss.gs]]
    :[['Overall',o],['Presenze',t.p],['Gol',t.g],['Assist',t.a],['Gol a partita',gpp],['Cartellini',(t.y||0)+' gialli · '+(t.r||0)+' rossi']];
  const fitTxt=(txt,max,size,min)=>{let s=size;do{ctx.font=`700 ${s}px Oswald, sans-serif`;s-=4}while(ctx.measureText(txt).width>max&&s>min);return s};
  if(layout==='numeri'){
    statHead(ctx,P,team,logo,(S0?'IL DIRIGENTE':'IL GIOCATORE')+' · '+seasonLabel().toUpperCase());
    await drawAv(ctx,m,W/2,640,190,P);
    ctx.textAlign='center';ctx.fillStyle=P.text;fitTxt(nick,940,120,60);ctx.fillText(nick,W/2,950);
    ctx.fillStyle=P.accent;ctx.font='700 36px Oswald, sans-serif';if('letterSpacing' in ctx)ctx.letterSpacing='8px';ctx.fillText([role,!S0&&m.num?'#'+m.num:''].filter(Boolean).join('  ·  '),W/2,1010);if('letterSpacing' in ctx)ctx.letterSpacing='0px';
    four.forEach((e,i)=>statTile(ctx,P,110+(i%2)*450,1080+Math.floor(i/2)*330,410,300,String(e[0]),e[1]));
    formationFooter(ctx,P.accent,1850,S0?'Sempre in panchina con noi':'Forza ragazzi');return}
  if(layout==='scheda'){
    statHead(ctx,P,team,logo,S0?'SCHEDA DIRIGENTE':'SCHEDA GIOCATORE');
    await drawAv(ctx,m,250,620,140,P);
    ctx.textAlign='left';ctx.fillStyle=P.text;fitTxt(nick,560,100,48);ctx.fillText(nick,430,610);
    ctx.fillStyle=P.accent;ctx.font='700 34px Oswald, sans-serif';ctx.fillText([role,!S0&&m.num?'#'+m.num:''].filter(Boolean).join('  ·  '),432,665);
    if(m.name){ctx.fillStyle=P.text;ctx.globalAlpha=.7;ctx.font='500 30px Oswald, sans-serif';ctx.fillText(reportFit(ctx,m.name,560),432,712);ctx.globalAlpha=1}
    six.forEach(([l,v],i)=>{const y=860+i*140;ctx.fillStyle='rgba(255,255,255,.06)';reportRoundRect(ctx,100,y,880,118,22);ctx.fill();
      ctx.textAlign='left';ctx.fillStyle=P.text;ctx.font='500 40px Oswald, sans-serif';ctx.fillText(l.toUpperCase(),140,y+74);
      ctx.textAlign='right';ctx.fillStyle=P.accent;fitTxt(String(v),420,72,34);ctx.fillText(String(v),940,y+84)});
    ctx.textAlign='center';ctx.fillStyle=P.text;ctx.globalAlpha=.7;ctx.font='500 30px Oswald, sans-serif';ctx.fillText(seasonLabel(),W/2,1760);ctx.globalAlpha=1;
    formationFooter(ctx,P.accent,1860,'Forza ragazzi');return}
  // poster: fascia nel colore della squadra, numero gigante sullo sfondo, foto e tre numeri
  const ink=fxContrast(P.accent);ctx.fillStyle=P.accent;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(W,0);ctx.lineTo(W,640);ctx.lineTo(0,820);ctx.closePath();ctx.fill();
  ctx.save();ctx.globalAlpha=.14;ctx.fillStyle=ink;ctx.textAlign='center';ctx.font='700 620px Oswald, sans-serif';ctx.fillText(S0?'DIR':(m.num||o||''),W/2,620);ctx.restore();
  ctx.save();ctx.translate(W/2,170);ctx.rotate(-.05);ctx.fillStyle=ink;ctx.textAlign='center';ctx.font='700 italic 104px Caveat, cursive';ctx.fillText(S0?'Il nostro mister':'Player card',0,0);ctx.restore();
  ctx.fillStyle=ink;ctx.textAlign='center';ctx.font='700 40px Oswald, sans-serif';ctx.fillText(reportFit(ctx,(team.name||'').toUpperCase(),900),W/2,260);
  await drawAv(ctx,m,W/2,690,230,{...P,accent:P.text});
  ctx.fillStyle=P.text;fitTxt(nick,960,150,64);ctx.fillText(nick,W/2,1090);
  ctx.font='700 34px Oswald, sans-serif';const pl=[role,!S0&&m.num?'#'+m.num:'',!S0?'OVR '+o:''].filter(Boolean).join('  ·  '),pw=ctx.measureText(pl).width+80;ctx.fillStyle=P.accent;reportRoundRect(ctx,W/2-pw/2,1130,pw,64,32);ctx.fill();ctx.fillStyle=ink;ctx.fillText(pl,W/2,1174);
  const three=S0?four.slice(0,3):four.slice(1);three.forEach((e,i)=>{const cx=W/2+(i-1)*320;ctx.fillStyle=P.text;ctx.font='700 150px Oswald, sans-serif';ctx.fillText(String(e[0]),cx,1440);ctx.globalAlpha=.75;ctx.font='500 34px Oswald, sans-serif';ctx.fillText(e[1],cx,1495);ctx.globalAlpha=1});
  ctx.fillStyle=P.text;ctx.globalAlpha=.6;ctx.font='500 30px Oswald, sans-serif';ctx.fillText(seasonLabel(),W/2,1610);ctx.globalAlpha=1;
  formationFooter(ctx,P.accent,1850,'Forza ragazzi');
}
function shareCard(id){const m=S.members.find(x=>x.id===id);if(!m)return;shareImage('Carta di '+m.nick,'carta-'+m.nick,async(ctx,P,team,logo,layout)=>{if(layout&&layout!=='carta')return cardAlt(layout,ctx,P,team,logo,m);
  const S0=isStaff(m),ss=S0?staffStats(m):null,t=stats(m),o=ovr(m),tr=S0?(c=>[mix(c,'#000000',72),mix(c,'#000000',52),mix(c,'#000000',32)])((getComputedStyle(document.documentElement).getPropertyValue('--acf').trim().match(/^#[0-9a-f]{6}$/i)||['#0b7a43'])[0]):o>=88?['#fff3a8','#ffd54a','#c9962b']:o>=75?['#ffe69a','#ffd54a','#b8860b']:o>=65?['#f4f6f9','#d5dbe3','#9aa5b1']:['#e3a46b','#cd7f32','#8a5420'],ink=S0?'#f4f6f9':'#1b1408',x=140,y=330,w=800,h=1160,g=ctx.createLinearGradient(x,y,x+w,y+h);
  g.addColorStop(0,tr[0]);g.addColorStop(.5,tr[1]);g.addColorStop(1,tr[2]);ctx.save();ctx.shadowColor='rgba(0,0,0,.5)';ctx.shadowBlur=50;ctx.shadowOffsetY=20;ctx.fillStyle=g;
  ctx.beginPath();ctx.moveTo(x+70,y);ctx.lineTo(x+w-70,y);ctx.quadraticCurveTo(x+w,y,x+w,y+70);ctx.lineTo(x+w,y+h-150);ctx.quadraticCurveTo(x+w,y+h,x+w-150,y+h);ctx.lineTo(x+150,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-150);ctx.lineTo(x,y+70);ctx.quadraticCurveTo(x,y,x+70,y);ctx.closePath();ctx.fill();ctx.restore();ctx.strokeStyle='rgba(255,255,255,.6)';ctx.lineWidth=6;ctx.stroke();
  ctx.textAlign='left';ctx.fillStyle=ink;ctx.font='700 170px Oswald, sans-serif';ctx.fillText(S0?'':o,x+90,y+230);ctx.font='700 64px Oswald, sans-serif';ctx.fillText(S0?'DIRIGENTE':(m.pos||''),x+96,S0?y+200:y+305);ctx.font='500 50px Oswald, sans-serif';ctx.fillText(!S0&&m.num?'#'+m.num:'',x+96,y+370);
  if(logo){ctx.save();ctx.beginPath();ctx.arc(x+135,y+450,45,0,Math.PI*2);ctx.clip();ctx.drawImage(logo,x+90,y+405,90,90);ctx.restore()}
  await drawAv(ctx,m,x+510,y+340,200,{...P,accent:ink});ctx.textAlign='center';ctx.fillStyle=ink;ctx.font='700 100px Oswald, sans-serif';ctx.fillText(reportFit(ctx,(m.nick||'').toUpperCase(),680),x+w/2,y+700);
  ctx.fillRect(x+120,y+740,w-240,4);(S0?[[ss.p,'PRESENZE'],[ss.v,'VITTORIE'],[ss.pct+'%','% VITT.']]:[[t.g,'GOL'],[t.a,'ASSIST'],[t.p,'PRES.']]).forEach((e,i)=>{const cx=x+200+i*200;ctx.font='700 110px Oswald, sans-serif';ctx.fillText(e[0],cx,y+880);ctx.font='500 34px Oswald, sans-serif';ctx.fillText(e[1],cx,y+935)});
  ctx.font='500 32px Oswald, sans-serif';ctx.globalAlpha=.75;ctx.fillText(seasonLabel(),x+w/2,y+1030);ctx.globalAlpha=1;if(!S0){const bl=badgeList(m).filter(b=>b.on).map(b=>b.short);if(bl.length){ctx.font='700 34px Oswald, sans-serif';ctx.fillText(reportFit(ctx,bl.join('  ·  '),680),x+w/2,y+1085)}}statHead(ctx,P,team,null,'',60);formationFooter(ctx,P.accent,1838,'Forza ragazzi')},CARD_LAYOUTS,'cardLayout')}
// Riepilogo giocatore: stagione completa oppure un singolo torneo (tour = nome torneo, 'Amichevoli' per le partite senza torneo)
let recapTours=[];
function shareRecap(id,tour){const m=S.members.find(x=>x.id===id);if(!m)return;
  if(tour===undefined){const tn=x=>x.tourn||'Amichevoli';recapTours=[...new Set(S.matches.filter(x=>x.tid===m.tid&&x.played&&inSeason(x)&&(x.present||[]).includes(m.id)).map(tn))];
    if(recapTours.some(n=>n!=='Amichevoli')){sheet(`<h2 style="margin-top:0">Riepilogo di ${esc(m.nick)}</h2><p class="mu">Scegli cosa riassumere (${esc(activeSeason()==='all'?'tutte le stagioni':'stagione '+activeSeason())}).</p><div style="display:grid;gap:8px"><button class="p" onclick="shareRecap('${m.id}',null)">${ic('trophy')} Stagione completa</button>${recapTours.map((n,i)=>`<button onclick="shareRecap('${m.id}',recapTours[${i}])">${esc(n)}</button>`).join('')}<button onclick="closeSheet()">Annulla</button></div>`);return}
    tour=null}
  const f=tour?(x=>(x.tourn||'Amichevoli')===tour):null,slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  shareImage('Riepilogo di '+m.nick+(tour?' · '+tour:''),(tour?'torneo-'+slug(tour)+'-':'stagione-')+m.nick,async(ctx,P,team,logo)=>{
  const t=stats(m,f),o=ovr(m,f),gm=S.matches.filter(x=>x.tid===m.tid&&x.played&&inSeason(x)&&(!f||f(x))&&(x.present||[]).includes(m.id)),mv=gm.filter(x=>{const b=mvp(x);return b&&b.m.id===m.id}).length,best=gm.map(x=>({x,r:rate((x.stats||{})[m.id]||{})})).sort((a,b)=>b.r-a.r)[0];
  const kick=tour?String(tour).toUpperCase()+(activeSeason()==='all'?'':' · '+seasonLabel()):'LA MIA STAGIONE · '+seasonLabel(),tiles=[[o,'OVERALL'],[t.p,'PRESENZE'],[t.g,'GOL'],[t.a,'ASSIST'],[t.p?(t.g/t.p).toFixed(2):'0.00','GOL/PART.'],[mv,'MVP'],[t.y,'GIALLI'],[t.r,'ROSSI'],m.pos==='P'?[t.gs,'SUBITI']:[t.og,'AUTOGOL']],foot=tour&&tour!=='Amichevoli'?'Che torneo!':'Che stagione!';
  if(ctx.canvas.height<1920){// Post 4:5 (1080×1350): intestazione compatta, foto e nome affiancati, stessa griglia di 9 numeri
    statHead(ctx,P,team,logo,kick,24);await drawAv(ctx,m,250,470,125,P);
    const nm=(m.nick||'').toUpperCase();let fs=100;ctx.textAlign='left';ctx.fillStyle=P.text;do{ctx.font=`700 ${fs}px Oswald, sans-serif`;fs-=4}while(ctx.measureText(nm).width>570&&fs>48);ctx.fillText(nm,415,475);
    ctx.globalAlpha=.8;ctx.font='500 36px Oswald, sans-serif';ctx.fillText(reportFit(ctx,[POS[m.pos],m.num?'#'+m.num:''].filter(Boolean).join(' · ').toUpperCase(),570),417,530);ctx.globalAlpha=1;
    tiles.forEach((e,i)=>statTile(ctx,P,90+(i%3)*310,640+Math.floor(i/3)*178,280,160,e[0],e[1]));
    if(best&&gm.length>1){ctx.textAlign='center';ctx.fillStyle=P.text;ctx.globalAlpha=.85;ctx.font='500 32px Oswald, sans-serif';ctx.fillText(reportFit(ctx,'MIGLIOR PARTITA · vs '+String(best.x.opp).toUpperCase()+' '+best.x.gf+'-'+best.x.ga+' · VOTO '+best.r.toFixed(1),900),540,1203);ctx.globalAlpha=1}
    formationFooter(ctx,P.accent,1288,foot);return}
  statHead(ctx,P,team,logo,kick,90);await drawAv(ctx,m,540,620,150,P);ctx.textAlign='center';ctx.fillStyle=P.text;ctx.font='700 96px Oswald, sans-serif';ctx.fillText(reportFit(ctx,(m.nick||'').toUpperCase(),900),540,865);
  ctx.globalAlpha=.8;ctx.font='500 38px Oswald, sans-serif';ctx.fillText([POS[m.pos],m.num?'#'+m.num:''].filter(Boolean).join(' · ').toUpperCase(),540,925);ctx.globalAlpha=1;
  tiles.forEach((e,i)=>statTile(ctx,P,90+(i%3)*310,980+Math.floor(i/3)*215,280,185,e[0],e[1]));
  if(best&&gm.length>1){ctx.fillStyle=P.text;ctx.globalAlpha=.85;ctx.font='500 34px Oswald, sans-serif';ctx.fillText(reportFit(ctx,'MIGLIOR PARTITA · vs '+String(best.x.opp).toUpperCase()+' '+best.x.gf+'-'+best.x.ga+' · VOTO '+best.r.toFixed(1),900),540,1700);ctx.globalAlpha=1}
  formationFooter(ctx,P.accent,1838,foot)},null,null,true)}
const shareBtns=m=>`<div class="row" style="margin:12px 0"><button class="s" onclick="shareCard('${m.id}')">${ic('share')} Condividi carta</button><button class="s" onclick="shareRecap('${m.id}')">${ic('trophy')} Riepilogo</button></div>`;


// ===== Traguardi e badge =====
const BADGES={ht:['Hat-trick','star','HAT-TRICK'],g10:['10 gol','ball','10 GOL'],p20:['20 presenze','shield','20 PRES.'],cap:['Capocannoniere','trophy','CAPOCANNONIERE'],ast:['Assistman','assist','ASSISTMAN'],pp:['Rigore parato','glove','PARARIGORI']};
(function(){const st=document.createElement('style');st.textContent='.bds{display:flex;flex-wrap:wrap;justify-content:center;gap:5px;margin-top:8px}.bds span{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:rgba(0,0,0,.25)}.bds .ic{width:13px;height:13px}.bgl{display:grid;gap:10px}.bgi{display:flex;gap:10px;align-items:center;opacity:.5}.bgi.on{opacity:1}.bgi b{display:block}.bgc{width:34px;height:34px;flex:none;border-radius:50%;display:grid;place-items:center;background:var(--bd);background:color-mix(in srgb,var(--acf) 22%,var(--bg));color:var(--acf)}.bgi.on .bgc{background:var(--acf);color:var(--on)}.bgc .ic{width:18px;height:18px}';document.head.append(st)})();
// Conta solo partite giocate o in corso (con eventi in diretta); le presenze solo quelle giocate.
function badgeCalc(tid,over){const ms=S.matches.filter(x=>x.tid===tid).map(x=>over&&x.id===over.id?over:lvEff(x)).filter(offMatch),out={};let top=0,topA=0;
  S.members.filter(m=>m.tid===tid&&m.role==='giocatore').forEach(m=>{let g=0,p=0,ht=0,ps=0,sg=0,sa=0;
    ms.forEach(x=>{if(!x.played&&!(x.events||[]).length)return;const s=(x.stats||{})[m.id]||{},n=+s.g||0;g+=n;ps+=+s.ps||0;if(n>=3)ht++;if(x.played&&(x.present||[]).includes(m.id))p++;if(inSeason(x)){sg+=n;sa+=+s.a||0}});
    out[m.id]={ht,g,p,ps,sg,sa,pos:m.pos};top=Math.max(top,sg);topA=Math.max(topA,sa)});
  for(const id in out){out[id].cap=out[id].sg>0&&out[id].sg===top;out[id].ast=out[id].sa>0&&out[id].sa===topA}return out}
function badgeKeys(tid,over){const c=badgeCalc(tid,over),o={};for(const id in c){const b=c[id];o[id]=[b.cap&&'cap',b.ast&&'ast',b.ht>0&&'ht'+b.ht,b.g>=10&&'g10',b.p>=20&&'p20',b.pos==='P'&&b.ps>0&&'pp'].filter(Boolean)}S.members.filter(m=>m.tid===tid&&m.role==='dirigente').forEach(m=>{o[m.id]=staffKeys(staffCalc(m,over))});return o}
function badgeCheer(before,after){const out=[];for(const id in after)after[id].forEach(k=>{if(!(before[id]||[]).includes(k))out.push([id,k])});if(!out.length)return false;
  const nm=id=>(S.members.find(m=>m.id===id)||{}).nick||'';toast(out.slice(0,2).map(([id,k])=>nm(id)+': '+BADGES[k.slice(0,2)==='ht'?'ht':k][0]).join(' · ')+(out.length>2?' …':''),true);setTimeout(()=>{try{confetti()}catch(e){}},350);return true}
function badgeList(m){if(m&&m.role==='dirigente')return staffBadgeList(m);const b=badgeCalc(m.tid)[m.id]||{ht:0,g:0,p:0,ps:0,sg:0,sa:0},l=[
  {k:'ht',on:b.ht>0,note:b.ht>1?'Ottenuto '+b.ht+' volte':b.ht?'Ottenuto':'3 gol in una partita'},
  {k:'g10',on:b.g>=10,note:b.g>=10?b.g+' gol in carriera':Math.min(b.g,10)+'/10 gol'},
  {k:'p20',on:b.p>=20,note:b.p>=20?b.p+' presenze':b.p+'/20 presenze'},
  {k:'cap',on:!!b.cap,note:b.sg+' gol in '+seasonLabel().toLowerCase()},
  {k:'ast',on:!!b.ast,note:b.sa+' assist in '+seasonLabel().toLowerCase()}].filter(e=>e.on||(e.k!=='cap'&&e.k!=='ast'));   // capocannoniere e assistman si vedono solo da chi li ha
  if(m.pos==='P')l.push({k:'pp',on:b.ps>0,note:b.ps?b.ps+(b.ps>1?' rigori parati':' rigore parato'):'Para un rigore'});
  return l.map(e=>({...e,label:BADGES[e.k][0],icon:BADGES[e.k][1],short:BADGES[e.k][2]}))}
function badgeIcons(m){const l=badgeList(m).filter(b=>b.on);return l.length?'<div class="bds">'+l.map(b=>'<span title="'+b.label+'">'+ic(b.icon)+'</span>').join('')+'</div>':''}
function badgePanel(m){return '<h2>Traguardi</h2><div class="card"><div class="bgl">'+badgeList(m).map(b=>'<div class="bgi'+(b.on?' on':'')+'"><span class="bgc">'+ic(b.icon)+'</span><div><b>'+b.label+'</b><span class="mu">'+b.note+'</span></div></div>').join('')+'</div></div>'}

// ===== Traguardi dei dirigenti =====
// Chi ha fatto cosa è scritto nella partita: lb = diretta, pb = rigori (si possono correggere a mano in "Modifica dettagli").
// le icone microfono e cuore sono aggiunte in rendering.js (caricato dopo lo script principale)
Object.assign(BADGES,{tc:['Telecronista','mic','TELECRONISTA'],tc10:['Voce della squadra','mic','VOCE'],tc25:['Leggenda del microfono','mic','LEGGENDA'],rg:['Uomo dei rigori','glove','RIGORI'],pv:['Prima vittoria','check','1ª VITTORIA'],mv:['Mister vincente','star','VINCENTE'],mi:['Mister imbattuto','shield','IMBATTUTO'],cmp:['Campione','trophy','CAMPIONE'],fed:['Fedelissimo','heart','FEDELISSIMO']});
function staffCalc(m,over){const ms=S.matches.filter(x=>x.tid===m.tid).map(x=>over&&x.id===over.id?over:lvEff(x)),n=k=>ms.filter(x=>x[k]===m.id).length;
  // partite "sue": solo quelle in cui era segnato presente (vittorie di fila, imbattuto, tornei vinti, stagione)
  const mine=ms.filter(x=>x.played&&(x.present||[]).includes(m.id)).sort((a,b)=>(a.date||'').localeCompare(b.date||'')||(a.time||'').localeCompare(b.time||''));
  let w=0,u=0,bw=0,bu=0,nv=0,fv=null;
  mine.forEach(x=>{const a=+x.gf||0,b=+x.ga||0,pz=typeof pensRes==='function'&&pensRes(x),win=a>b||(a===b&&pz==='v'),loss=a<b||(a===b&&pz==='p');if(win){nv++;fv=fv||x}w=win?w+1:0;u=loss?0:u+1;bw=Math.max(bw,w);bu=Math.max(bu,u)});
  const tn=new Set(mine.map(x=>x.tourn).filter(Boolean)),pal=typeof trPalmares==='function'?trPalmares(m.tid):[];
  const cmp=pal.filter(p=>tn.has(p.name)&&(/^Vinto/.test(p.txt)||p.txt==='1º posto')).map(p=>p.name);
  const first=mine.find(x=>x.date),fed=!!first&&seasonOf(first.date)<curSeason();
  return {tc:n('lb'),rg:n('pb'),nv,fv,w,u,bw,bu,cmp,fed,first}}
function staffKeys(c){return [c.tc>=1&&'tc',c.tc>=10&&'tc10',c.tc>=25&&'tc25',c.rg>0&&'rg',c.nv>0&&'pv',c.bw>=5&&'mv',c.bu>=10&&'mi',c.cmp.length>0&&'cmp',c.fed&&'fed'].filter(Boolean)}
function staffBadgeList(m){const c=staffCalc(m),nx=c.tc>=25?0:c.tc>=10?25:c.tc>=1?10:0;
  const l=[{k:c.tc>=25?'tc25':c.tc>=10?'tc10':'tc',on:c.tc>0,note:c.tc?c.tc+(c.tc>1?' dirette seguite':' diretta seguita')+(nx?' · prossimo livello a '+nx:''):'Segui la prima diretta'},
    {k:'rg',on:c.rg>0,note:c.rg?c.rg+(c.rg>1?' serie di rigori gestite':' serie di rigori gestita'):'Gestisci una serie di rigori in diretta'},
    {k:'pv',on:c.nv>0,note:c.nv?'vs '+esc(c.fv.opp)+' '+esc(c.fv.gf)+'–'+esc(c.fv.ga)+(c.nv>1?' · '+c.nv+' vittorie in tutto':''):'Vinci la prima partita'},
    {k:'mv',on:c.bw>=5,note:c.bw>=5?'Record: '+c.bw+' vittorie di fila':c.w+'/5 vittorie di fila'},
    {k:'mi',on:c.bu>=10,note:c.bu>=10?'Record: '+c.bu+' partite senza sconfitte':c.u+'/10 partite senza sconfitte'},
    {k:'cmp',on:c.cmp.length>0,note:c.cmp.length?'Vinto: '+c.cmp.map(esc).join(', '):'Vinci un torneo o un campionato'},
    {k:'fed',on:c.fed,note:c.fed?'Con la squadra dalla stagione '+seasonOf(c.first.date):'Resta con la squadra per una stagione intera'}];
  return l.map(e=>({...e,label:BADGES[e.k][0],icon:BADGES[e.k][1],short:BADGES[e.k][2]}))}

// ===== Apri in Maps =====
function openMaps(id){const x=S.matches.find(m=>m.id===id),raw=v('el')||(x&&matchDetail(x).location)||'';if(!raw){toast('Scrivi prima il luogo della partita.');return}
  // Maps non conosce il "campo 3": si toglie dalla ricerca e resta solo il nome del posto (nell'app il Luogo resta com'è).
  const q=raw.replace(/[\s,;:·–-]*\(?\b(?:campo|field|c\.)\s*(?:n\.?\s*°?\s*)?\d+\w?\b\)?/gi,' ').replace(/\s{2,}/g,' ').replace(/\s+,/g,',').replace(/^[\s,;:·–-]+|[\s,;:·–-]+$/g,'')||raw;
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  window.open((ios?'https://maps.apple.com/?q=':'https://www.google.com/maps/search/?api=1&query=')+encodeURIComponent(q),'_blank','noopener')}

// ===== Transizioni: le schede scorrono di lato =====
(function(){const st=document.createElement('style');st.textContent='.fx-l{animation:fxl .26s cubic-bezier(.2,.85,.25,1)}.fx-r{animation:fxr .26s cubic-bezier(.2,.85,.25,1)}@keyframes fxl{from{transform:translateX(-36px);opacity:.3}}@keyframes fxr{from{transform:translateX(36px);opacity:.3}}@media (prefers-reduced-motion:reduce){.fx-l,.fx-r{animation:none}}';document.head.append(st)})();
const FX_TABS=['home','cal','trn','rosa','cls','io','imp'];
function fxBefore(){return {tab:S.tab,mid:S.mid}}
function fxSlide(els,d){els.forEach(e=>{if(!e)return;e.classList.remove('fx-l','fx-r');void e.offsetWidth;e.classList.add(d>0?'fx-r':'fx-l')})}
function fxAfter(f){if(!f)return;let d=0;if(f.tab!==S.tab)d=FX_TABS.indexOf(S.tab)-FX_TABS.indexOf(f.tab);else if(f.mid!==S.mid)d=S.mid?1:-1;if(d)fxSlide([document.querySelector('#app .view .pg')],d)}


// ===== Ragnatela del giocatore (sulla scheda) =====
function radarChart(m){
  const t=stats(m);if(!t.p)return '';
  const tp=S.matches.filter(x=>x.tid===m.tid&&x.played&&inSeason(x)).length||1,pl=S.members.filter(x=>x.tid===m.tid&&x.role==='giocatore');
  const rate=(x,k)=>{const s=stats(x);return s.p?s[k]/s.p:0},mx=k=>Math.max(.5,...pl.map(x=>rate(x,k))),cl=v=>Math.round(Math.max(0,Math.min(100,v))),gk=m.pos==='P';
  const ax=[
    gk?['Porta',cl(100-t.gs/t.p*20)]:['Gol',cl(rate(m,'g')/mx('g')*100)],
    gk?['Rigori',cl(t.ps*34)]:['Assist',cl(rate(m,'a')/mx('a')*100)],
    ['Presenze',cl(t.p/tp*100)],
    ['Disciplina',cl(100-(t.y+t.r*3+t.og*2)/t.p*40)],
    ['Overall',cl((ovr(m)-40)/59*100)]];
  const cx=170,cy=128,R=78,n=ax.length,P=(i,k)=>{const a=-Math.PI/2+i*2*Math.PI/n;return [cx+Math.cos(a)*R*k,cy+Math.sin(a)*R*k]},pt=a=>a.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ');
  const ring=k=>'<polygon points="'+pt(ax.map((_,i)=>P(i,k)))+'" fill="none" stroke="var(--bd)" stroke-width="1"/>';
  // Etichette su due righe (nome sopra, punteggio sotto), lontane dal bordo così non vengono mai tagliate.
  const lab=ax.map((a,i)=>{const [x,y]=P(i,1.28),an=x<cx-6?'end':x>cx+6?'start':'middle',top=y<cy-R*.9;
    return '<text x="'+x.toFixed(1)+'" y="'+(top?y-14:y-2).toFixed(1)+'" text-anchor="'+an+'" font-size="12" font-weight="700" fill="var(--mu)"><tspan x="'+x.toFixed(1)+'">'+a[0]+'</tspan><tspan x="'+x.toFixed(1)+'" dy="15" font-size="14" fill="var(--tx)">'+a[1]+'</tspan></text>'}).join('');
  return '<h2>Profilo</h2><div class="card" style="padding:10px"><svg viewBox="0 0 340 250" width="100%" role="img" aria-label="Profilo: '+ax.map(a=>a[0]+' '+a[1]).join(', ')+'">'+ring(1)+ring(.66)+ring(.33)+ax.map((_,i)=>{const [x,y]=P(i,1);return '<line x1="'+cx+'" y1="'+cy+'" x2="'+x.toFixed(1)+'" y2="'+y.toFixed(1)+'" stroke="var(--bd)"/>'}).join('')+'<polygon points="'+pt(ax.map((a,i)=>P(i,Math.max(.04,a[1]/100))))+'" fill="var(--acf)" fill-opacity=".28" stroke="var(--acf)" stroke-width="2.5" stroke-linejoin="round"/>'+lab+'</svg><p class="mu" style="margin:4px 0 0;text-align:center">Punteggi da 0 a 100. Gol e assist sono rispetto al migliore della squadra; presenze sulle partite giocate.</p></div>'}

// ===== Andamento della squadra: gol fatti (su) e subiti (giù) partita per partita =====
function trendChart(l){
  const s=l.slice(-12);if(s.length<2)return '';
  const w=300,h=130,p=12,base=62,mxv=Math.max(3,...s.map(x=>Math.max(+x.gf||0,+x.ga||0))),k=(base-20)/mxv,sl=(w-2*p)/s.length,bw=Math.min(18,sl*.6);
  const bars=s.map((x,i)=>{const cx=p+sl*i+sl/2,a=+x.gf||0,b=+x.ga||0,res=a>b?'#34d399':a===b?'#fbbf24':'#f87171';
    return '<rect x="'+(cx-bw/2).toFixed(1)+'" y="'+(base-a*k).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+Math.max(a*k,a?1.5:0).toFixed(1)+'" rx="3" fill="var(--acf)"/>'
      +'<rect x="'+(cx-bw/2).toFixed(1)+'" y="'+base+'" width="'+bw.toFixed(1)+'" height="'+Math.max(b*k,b?1.5:0).toFixed(1)+'" rx="3" fill="var(--dg)" fill-opacity=".85"/>'
      +'<text x="'+cx.toFixed(1)+'" y="'+(base-a*k-4).toFixed(1)+'" text-anchor="middle" font-size="9" font-weight="700" fill="var(--tx)">'+a+'</text>'
      +'<text x="'+cx.toFixed(1)+'" y="'+(base+b*k+11).toFixed(1)+'" text-anchor="middle" font-size="9" font-weight="700" fill="var(--tx)">'+b+'</text>'
      +'<circle cx="'+cx.toFixed(1)+'" cy="'+(h-8)+'" r="4" fill="'+res+'"/>'}).join('');
  return '<h2>Andamento</h2><div class="card" style="padding:10px"><svg viewBox="0 0 '+w+' '+h+'" width="100%" role="img" aria-label="Gol fatti e subiti nelle ultime '+s.length+' partite"><line x1="'+p+'" x2="'+(w-p)+'" y1="'+base+'" y2="'+base+'" stroke="var(--bd)"/>'+bars+'</svg><div class="row" style="justify-content:center;gap:14px;font-size:12px"><span class="mu"><b style="color:var(--acf)">■</b> Gol fatti</span><span class="mu"><b style="color:var(--dg)">■</b> Gol subiti</span><span class="mu">Ultime '+s.length+' partite, dalla più vecchia</span></div></div>'}

// ---- statistiche stagione più visive ----
// barra a percentuale con etichetta
function vizBar(lab,val,tot,col,extra){const pc=tot?Math.round(val/tot*100):0;
  return `<div class="vzb"><div class="vzt"><span>${lab}</span><b>${extra||val+' su '+tot} · ${pc}%</b></div><div class="vzr"><i style="width:${pc}%;background:${col||'var(--acf)'}"></i></div></div>`}
// squadra: vittorie/pareggi/sconfitte in una barra, medie gol, punti partita dopo partita
function teamViz(l){if(!l.length)return '';
  const r=teamRec(l),pc=n=>r.g?n/r.g*100:0,f=n=>(r.g?n/r.g:0).toFixed(1).replace('.',',');
  const seg=(n,c,t)=>n?`<i style="width:${pc(n)}%;background:${c}" title="${t} ${n}"><b>${n}</b></i>`:'';
  let acc=0;const pts=l.map(x=>{const a=+x.gf||0,b=+x.ga||0;acc+=a>b?3:a===b?1:0;return acc});
  const w=300,h=90,p=10,mx=Math.max(3,pts[pts.length-1]),sx=i=>p+(pts.length<2?(w-2*p)/2:i*(w-2*p)/(pts.length-1)),sy=v=>h-p-v/mx*(h-p-20);
  const line=pts.length>1?`<h2>Punti partita dopo partita</h2><div class="card" style="padding:12px 10px 6px"><svg viewBox="0 0 ${w} ${h+14}" width="100%" role="img" aria-label="Punti accumulati: ${pts.join(', ')}">
    <path d="M${sx(0)},${sy(0)} ${pts.map((v,i)=>'L'+sx(i).toFixed(1)+','+sy(v).toFixed(1)).join(' ')} L${sx(pts.length-1).toFixed(1)},${h-p} L${sx(0)},${h-p}Z" fill="var(--acf)" fill-opacity=".14"/>
    <polyline points="${pts.map((v,i)=>sx(i).toFixed(1)+','+sy(v).toFixed(1)).join(' ')}" fill="none" stroke="var(--acf)" stroke-width="2.5" stroke-linejoin="round"/>
    ${pts.map((v,i)=>`<circle cx="${sx(i).toFixed(1)}" cy="${sy(v).toFixed(1)}" r="3" fill="var(--acf)"/>`).join('')}
    <text x="${sx(pts.length-1).toFixed(1)}" y="${(sy(pts[pts.length-1])-7).toFixed(1)}" text-anchor="end" font-size="11" font-weight="800" fill="var(--tx)">${pts[pts.length-1]} pt</text>
    <text x="${p}" y="${h+11}" font-size="9" fill="var(--mu)">1ª partita</text><text x="${w-p}" y="${h+11}" text-anchor="end" font-size="9" fill="var(--mu)">${pts.length}ª</text></svg></div>`:'';
  return `<h2>Bilancio</h2><div class="card"><div class="vzs">${seg(r.v,'var(--win)','Vittorie')}${seg(r.n,'var(--draw)','Pareggi')}${seg(r.p,'var(--loss)','Sconfitte')}</div>
  <div class="vzl"><span><i style="background:var(--win)"></i>Vittorie ${Math.round(pc(r.v))}%</span><span><i style="background:var(--draw)"></i>Pareggi ${Math.round(pc(r.n))}%</span><span><i style="background:var(--loss)"></i>Sconfitte ${Math.round(pc(r.p))}%</span></div>
  <div class="vzm"><div><b>${f(r.gf)}</b><span>gol fatti a partita</span></div><div><b>${f(r.ga)}</b><span>gol subiti a partita</span></div></div>
  ${vizBar('Gol fatti sul totale',r.gf,r.gf+r.ga,'var(--acf)')}</div>`}
// giocatore: gol e assist partita per partita, presenze e peso sui gol della squadra
// logo dell'avversario sotto la barra (o le sue iniziali in un cerchio): i nomi non ci stavano
let vzN=0;
function vzLogo(x,cx,base,op){const src=safeSrc(x.oppLogo),c=cx.toFixed(1),cy=base+13,id='vzc'+(++vzN),ini=esc(String(x.opp||'?').replace(/[^A-Za-z0-9À-ÿ ]/g,'').split(/\s+/).filter(Boolean).map(w=>w[0]).join('').slice(0,2).toUpperCase()||'?');
  // stesso aspetto dei loghi nelle partite della Home: cerchio con fondo grigio chiaro, logo ritagliato o iniziali
  const bg=`<circle cx="${c}" cy="${cy}" r="9" style="fill:color-mix(in srgb,var(--tx) 7%,var(--sf))"/>`;
  if(typeof isInh==='function'&&isInh(x)){const P='M22 6l-14 7-6 15 10 4 3-6v34h34V26l3 6 10-4-6-15-14-7c-1 5-5 8-10 8s-9-3-10-8z',sh=(dx,dy,f,st)=>`<svg x="${(cx+dx).toFixed(1)}" y="${cy+dy}" width="9.5" height="9.5" viewBox="0 0 64 64"><path d="${P}" fill="${f}" stroke="${st}" stroke-width="4" stroke-linejoin="round"/></svg>`;
    return `<g opacity="${op}"><title>Chiari vs Scuri</title>${bg}${sh(-7.5,-7,'#f8fafc','#94a3b8')}${sh(-2,-2.5,'#1e293b','#64748b')}</g>`}
  return `<g opacity="${op}"><title>${esc(x.opp||'')}</title>${bg}${src?`<clipPath id="${id}"><circle cx="${c}" cy="${cy}" r="9"/></clipPath><image href="${src}" x="${(cx-9).toFixed(1)}" y="${cy-9}" width="18" height="18" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>`:`<text x="${c}" y="${cy+2.6}" text-anchor="middle" font-size="7" font-weight="700" style="fill:var(--mu)">${ini}</text>`}</g>`}
function playerViz(m){if(!m||m.role!=='giocatore')return '';
  const l=S.matches.filter(x=>x.tid===m.tid&&x.played&&inSeason(x)).sort((a,b)=>a.date<b.date?-1:1);if(!l.length)return '';
  const s=l.slice(-12),num=(x,k)=>+(((x.stats||{})[m.id]||{})[k])||0;
  const pres=l.filter(x=>(x.present||[]).includes(m.id)),g=pres.reduce((t,x)=>t+num(x,'g'),0),a=pres.reduce((t,x)=>t+num(x,'a'),0),tg=l.reduce((t,x)=>t+(+x.gf||0),0);
  // gol e assist affiancati (non sommati): ognuno con la sua barra e il suo numero
  const w=300,h=96,base=74,p=8,mx=Math.max(3,...s.map(x=>Math.max(num(x,'g'),num(x,'a')))),k=(base-16)/mx,sl=(w-2*p)/s.length,bw=Math.min(9,sl*.3),gap=1.5;
  const bars=s.map((x,i)=>{const cx=p+sl*i+sl/2,in_=(x.present||[]).includes(m.id),gg=num(x,'g'),aa=num(x,'a');
    if(!in_)return `<circle cx="${cx.toFixed(1)}" cy="${base-3}" r="2.5" fill="var(--mu)" fill-opacity=".5"/>${vzLogo(x,cx,base,.45)}`;
    const bar=(v,x0,col)=>{const hh=v*k,mid=(x0+bw/2).toFixed(1);return v?`<rect x="${x0.toFixed(1)}" y="${(base-hh).toFixed(1)}" width="${bw.toFixed(1)}" height="${hh.toFixed(1)}" rx="2" fill="${col}"/><text x="${mid}" y="${(base-hh-3).toFixed(1)}" text-anchor="middle" font-size="8.5" font-weight="700" fill="var(--tx)">${v}</text>`
      :`<rect x="${x0.toFixed(1)}" y="${base-2}" width="${bw.toFixed(1)}" height="2" rx="1" fill="var(--mu)" fill-opacity=".45"/>`};
    return `${bar(gg,cx-gap/2-bw,'var(--acf)')}${bar(aa,cx+gap/2,'var(--hl,#f5b81c)')}
      ${vzLogo(x,cx,base,1)}`}).join('');
  return `<h2>Andamento</h2><div class="card"><svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Gol e assist nelle ultime ${s.length} partite"><line x1="${p}" y1="${base}" x2="${w-p}" y2="${base}" stroke="var(--bd)"/>${bars}</svg>
  <div class="vzl"><span><i style="background:var(--acf)"></i>Gol</span><span><i style="background:var(--hl,#f5b81c)"></i>Assist</span><span><i style="width:7px;height:7px;border-radius:50%;background:var(--mu);opacity:.5"></i>Assente</span></div>
  ${vizBar('Presenze',pres.length,l.length,'var(--acf)')}${tg?vizBar('Coinvolto nei gol della squadra',Math.min(g+a,tg),tg,'#fbbf24',(g+a)+' su '+tg):''}</div>`}
(function(){const st=document.createElement('style');st.textContent=`
.vzs{display:flex;height:34px;border-radius:12px;overflow:hidden;gap:2px}.vzs i{display:grid;place-items:center;min-width:26px;font-style:normal}.vzs b{font:700 14px var(--num);color:#111}
.vzl{display:flex;flex-wrap:wrap;gap:6px 14px;margin:10px 0 4px;font-size:12px;color:var(--mu)}.vzl span{display:inline-flex;align-items:center;gap:6px}.vzl i{width:10px;height:10px;border-radius:3px;display:inline-block}
.vzm{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}.vzm>div{background:var(--bg);border:1px solid var(--bd);border-radius:14px;padding:10px 12px;display:flex;flex-direction:column}.vzm b{font:600 24px var(--num)}.vzm span{font-size:12px;color:var(--mu)}
.vzb{margin-top:12px}.vzt{display:flex;justify-content:space-between;gap:8px;font-size:13px;margin-bottom:6px}.vzt span{color:var(--mu)}.vzr{height:8px;border-radius:99px;background:var(--bd);overflow:hidden}.vzr i{display:block;height:100%;border-radius:99px}`;document.head.append(st)})();

// ===== Disponibilità: infortunati e squalificati =====
// Infortunio: data "fino al" salvata nella carta (m.inj), la mette il dirigente o il giocatore stesso.
// Squalifica: automatica per la partita successiva dello stesso torneo dopo un rosso (o due gialli) nella partita precedente.
const avDay=()=>{const n=new Date();return n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0')};
function injUntil(m,day){return m&&m.inj&&m.inj>=(day||avDay())?m.inj:''}
function suspFor(m,x){if(!m||!x||!x.tourn||x.played)return false;
  const prev=(S.matches||[]).filter(p=>p.tid===x.tid&&p.id!==x.id&&p.played&&p.tourn===x.tourn&&p.date&&p.date<=x.date).sort((a,b)=>a.date<b.date?1:-1)[0];
  const s=prev&&(prev.stats||{})[m.id];return !!(s&&(+s.r>0||+s.y>=2))}
function nextOf(tid){const d=avDay();return (S.matches||[]).filter(x=>x.tid===tid&&!x.played&&x.date>=d).sort((a,b)=>a.date<b.date?-1:1)[0]||null}
// stato di un giocatore per una partita (o per la prossima della squadra): {k:'inj'|'sq', t:testo breve, l:testo lungo}
function unavail(m,x){if(!m||m.role!=='giocatore')return null;x=x||nextOf(m.tid);
  const i=injUntil(m,x&&x.date);if(i){const o=dt(i);return{k:'inj',t:'INF',l:'infortunato fino al '+o.d+' '+o.m.toLowerCase()}}
  if(suspFor(m,x))return{k:'sq',t:'SQ',l:'squalificato'};return null}
function unavailLine(x,ms){const l=(ms||[]).map(m=>[m,unavail(m,x)]).filter(a=>a[1]);if(!l.length)return'';
  return `<div class="rn-out"><b>Indisponibili</b> ${l.map(([m,u])=>`<span class="uv ${u.k}">${esc(m.nick)} <small>${esc(u.l)}</small></span>`).join('')}</div>`}
const unavailTag=(m,x)=>{const u=unavail(m,x);return u?`<span class="uvt ${u.k}" title="${esc(u.l)}">${u.t}</span>`:''};
(function(){const st=document.createElement('style');st.textContent=`.rn-out{margin-top:10px;padding:8px 10px;border-radius:12px;background:rgba(0,0,0,.18);font-size:12.5px;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline}.rn-out>b{font-size:11px;letter-spacing:.06em;text-transform:uppercase;opacity:.85}.rn-out .uv{font-weight:700}.rn-out .uv small{font-weight:500;opacity:.85}
.uvt{display:inline-block;padding:1px 5px;border-radius:5px;font:800 10px/1.4 var(--ui);letter-spacing:.04em;color:#fff;vertical-align:middle;margin-left:4px}.uvt.inj{background:#d97706}.uvt.sq{background:#dc2626}
.rn-plain .rn-out{margin:0;padding:0;background:none}
.fut .uvt{position:absolute;right:10px;top:10px;margin:0;z-index:1;box-shadow:0 1px 4px rgba(0,0,0,.35)}`;document.head.append(st)})();
