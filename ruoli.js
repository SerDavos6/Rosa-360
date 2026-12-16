// ===== Come funzionano i ruoli (dic 2026) =====
// Pannello che spiega cosa può fare ognuno. Si apre dal Profilo e dalla schermata "Le tue squadre".
function ruoloMio(){const m=typeof myMember==='function'&&S.tid?myMember():null;if(!m)return S.fan?'tifoso':'';
  const t=S.teams&&S.teams.find(x=>x.id===m.tid);
  if(t&&t.owner===S.uid&&m.role==='dirigente')return'fondatore';
  if(m.role==='giocatore'&&m.admin)return'dirgioc';
  return m.role==='dirigente'?'dirigente':m.captain?'capitano':'giocatore'}
function ruoliBtn(){return`<button onclick="ruoliInfo()">Come funzionano i ruoli</button>`}
function ruoliInfo(){const io=ruoloMio(),mio=k=>io===k||(io==='fondatore'&&k==='dirigente'),
  tu='<span style="display:inline-block;font-size:10px;font-weight:800;padding:1px 6px;border-radius:99px;background:var(--ac);color:var(--on);margin-left:6px;vertical-align:2px">TU</span>',R=[
  ['dirigente','Dirigente','Ha tutti i poteri sulla squadra, ma non gioca: non compare tra i convocati e non ha statistiche. Se gioca anche, diventa Dirigente e giocatore.',
    ['Crea e modifica partite, tornei e amichevoli','Avvia la diretta e segna gol, assist, cartellini e MVP','Accetta o rifiuta chi chiede di entrare','Modifica la rosa: carte, ruoli, ospiti','Nomina altri dirigenti e il capitano']],
  ['dirgioc','Dirigente e giocatore','È un dirigente che gioca anche: ha tutti i poteri e in più la carta da giocatore, con il distintivo DIR accanto al nome. Possono essere più di uno.',
    ['Tutto quello che fa un dirigente','Compare tra i convocati e risponde Ci sono / Non ci sono','Ha le sue statistiche e compare in marcatori e classifiche','Nella prossima partita vede sia Avvia la diretta sia Ci sono']],
  ['capitano','Capitano','È un giocatore con gli stessi poteri del dirigente. Gioca, ha le sue statistiche e risponde Ci sono / Non ci sono. Ce n’è uno per squadra.',
    ['Tutto quello che fa un dirigente','In più gioca e compare nelle classifiche']],
  ['giocatore','Giocatore','Fa parte della rosa e vede tutta la squadra, ma non modifica partite o rosa.',
    ['Risponde Ci sono / Non ci sono alle partite','Vede statistiche, classifiche, badge e la scheda Io','Modifica la propria carta: soprannome, foto, numero, Instagram, infortunio','Non può cambiare il proprio ruolo']],
  ['tifoso','Tifoso','Segue una o più squadre senza farne parte.',
    ['Vede partite, risultati, diretta e classifiche delle squadre che segue','Non vede comandi di modifica']]];
  sheet(`<h2 style="margin-top:0">Come funzionano i ruoli</h2>
  <p class="mu">Chi ha i poteri (dirigenti, dirigenti che giocano e capitano) vede la matita in alto: accesa mostra i comandi di modifica, spenta mostra l’app come la vedono i giocatori.</p>
  ${R.map(([k,n,d,L])=>`<div class="card" style="margin:10px 0;${mio(k)?'border-color:var(--ac)':''}"><b>${n}${mio(k)?tu:''}</b>
    <p class="mu" style="margin:4px 0 6px">${d}</p><ul class="stps" style="margin:0">${L.map(x=>`<li>${x}</li>`).join('')}</ul></div>`).join('')}
  <div class="card" style="margin:10px 0"><b>Fondatore${io==='fondatore'?tu:''}</b><p class="mu" style="margin:4px 0 0">Chi crea la squadra ne diventa dirigente ed è l’unico che può eliminarla. Se gioca anche, tiene sempre i poteri.</p></div>
  <p class="mu">Per cambiare il ruolo di qualcuno, un dirigente o il capitano apre la Rosa con la matita accesa e usa i pulsanti sulla carta: per esempio “Gioca anche” su un dirigente o “Anche dirigente” su un giocatore. La squadra deve avere sempre almeno un dirigente o un capitano.</p>
  <div class="row" style="margin-top:10px"><button class="p" onclick="closeSheet()">Ho capito</button></div>`)}
