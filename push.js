// Notifiche push (Web Push). Resta spenta finché VAPID_PUBLIC è vuoto: nessun effetto sull'app.
// Per attivarla: genera le chiavi VAPID e incolla qui la chiave PUBBLICA (vedi LEGGIMI-notifiche.md).
(function () {
  const VAPID_PUBLIC = "BFNkZveizCHrQ3xicdm4ZLhCFlZpbEQPEU-RCPQklTTgwCeJisnjuQeC7If8fodF6TJRACztBR5nqG0Zflm-Xvg";

  const supported = () => !!VAPID_PUBLIC && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const b64 = s => {
    const raw = atob((s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(raw, c => c.charCodeAt(0));
  };
  let state = 'na'; // 'on' | 'off' | 'denied' | 'na'

  async function refresh() {
    try {
      if (!supported()) state = 'na';
      else if (Notification.permission === 'denied') state = 'denied';
      else {
        const reg = await navigator.serviceWorker.ready;
        state = (await reg.pushManager.getSubscription()) ? 'on' : 'off';
        if (state === 'on' && !PF) await pfLoad();
      }
    } catch (e) { state = 'na'; }
    try { render(); } catch (e) {}
  }

  window.pushEnable = async () => {
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { toast('Notifiche non consentite dal browser.'); return refresh(); }
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) ||
        await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID_PUBLIC) });
      const r = await sb.rpc('save_push', { p_sub: sub.toJSON() });
      if (r.error) throw r.error;
      toast('Notifiche attivate', true);
    } catch (e) { toast('Non sono riuscito ad attivare le notifiche: ' + ((e && e.message) || 'errore')); }
    refresh();
  };

  window.pushDisable = async () => {
    try {
      const reg = await navigator.serviceWorker.ready;
      const s = await reg.pushManager.getSubscription();
      if (s) { await sb.from('push_subs').delete().eq('endpoint', s.endpoint); await s.unsubscribe(); }
      toast('Notifiche disattivate', true);
    } catch (e) { toast('Errore: ' + ((e && e.message) || 'sconosciuto')); }
    refresh();
  };

  // ---- impostazioni sul profilo: liveOff (niente notifiche della diretta), muteT (squadre silenziate da giocatori e dirigenti) ----
  // Si salvano sull'account, quindi valgono su tutti i telefoni. Le legge la funzione "notify" su Supabase.
  let PF = null, PFuid = null;
  async function pfLoad() {
    try {
      const u = (await sb.auth.getUser()).data.user; if (!u) { PF = null; return; }
      PFuid = u.id;
      const r = await sb.from('docs').select('data').eq('collection', 'profiles').eq('id', u.id).maybeSingle();
      PF = (r.data && r.data.data) || {};
    } catch (e) { PF = null; }
  }
  async function pfSet(patch) {
    if (!PF || !PFuid) return toast('Impostazione non salvata: riprova.');
    const prev = PF; PF = Object.assign({}, PF, patch); try { render(); } catch (e) {}
    const r = await sb.rpc('merge_doc', { c: 'profiles', i: PFuid, p: patch });
    if (r.error) { PF = prev; try { render(); } catch (e) {} toast('Impostazione non salvata: riprova.'); }
  }
  window.pushLiveToggle = () => pfSet({ liveOff: !(PF && PF.liveOff) });
  window.pushTeamToggle = tid => {
    const cur = (PF && Array.isArray(PF.muteT)) ? PF.muteT : [];
    pfSet({ muteT: cur.includes(tid) ? cur.filter(x => x !== tid) : [...cur, tid] });
  };
  window.pushTest = async () => {
    try {
      const r = await sb.rpc('push_test');
      if (r.error) throw r.error;
      toast('Notifica di prova inviata: dovrebbe arrivare tra pochi secondi.', true);
    } catch (e) { toast('Prova non riuscita: ' + ((e && e.message) || 'errore')); }
  };
  const chip = (on, act, lbl) => `<button class="chip${on ? ' on' : ''}" onclick="${act}" aria-pressed="${on}">${on ? 'Attive' : 'Disattivate'}</button>`;
  const rowH = (name, btn) => `<div class="row" style="align-items:center;margin-top:8px;flex-wrap:nowrap"><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${name}</span>${btn}</div>`;
  function settingsHtml(fan) {
    if (state !== 'on' || !PF) return '';
    let h = rowH('Diretta (gol, intervallo)', chip(!PF.liveOff, 'pushLiveToggle()'));
    if (!fan) {
      // giocatori e dirigenti: possono silenziare una propria squadra (i tifosi lo fanno già dai preferiti)
      try {
        const mine = [...new Set(S.members.filter(m => m.uid === S.uid).map(m => m.tid))].map(id => S.teams.find(t => t.id === id)).filter(Boolean);
        const mt = Array.isArray(PF.muteT) ? PF.muteT : [];
        if (mine.length) h += '<div class="mu" style="white-space:normal;margin-top:12px">Avvisi delle tue squadre:</div>'
          + mine.map(t => rowH(esc(t.name || 'Squadra'), `<button class="chip${mt.includes(t.id) ? '' : ' on'}" data-tid="${esc(t.id)}" onclick="pushTeamToggle(this.dataset.tid)" aria-pressed="${!mt.includes(t.id)}">${mt.includes(t.id) ? 'Disattivate' : 'Attive'}</button>`)).join('');
      } catch (e) {}
    }
    return h + '<p style="margin:12px 0 0"><button onclick="pushTest()">Prova notifica</button></p>';
  }

  // kind "fan": versione per il profilo tifoso (dentro una propria scheda, testo sulle squadre preferite)
  // iPhone: le notifiche web funzionano solo con l'app aggiunta alla schermata Home (e da iOS 16.4 in poi).
  // Da Safari il browser non offre le notifiche: invece di non mostrare niente, si spiega cosa fare.
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = () => { try { return matchMedia('(display-mode: standalone)').matches || !!navigator.standalone; } catch (e) { return false; } };
  function iosCard(fan) {
    const head = fan ? '<b>Notifiche</b>' : '<div style="margin-top:16px"><b>Notifiche</b></div>';
    if (!standalone()) return head + '<p class="mu" style="white-space:normal">Su iPhone le notifiche funzionano solo se aggiungi l’app alla schermata Home e la apri da lì.</p>'
      + (typeof a2hsHow === 'function' ? '<button class="p" onclick="a2hsHow()">Come si fa</button>' : '');
    return head + '<p class="mu" style="white-space:normal">Questo iPhone non supporta le notifiche dell’app: aggiorna iOS almeno alla versione 16.4.</p>';
  }

  function pushCard(kind) {
    const fan = kind === 'fan';
    if (!supported() || state === 'na') return VAPID_PUBLIC && isIOS ? iosCard(fan) : '';
    const btn = state === 'on' ? '<button onclick="pushDisable()">Disattiva notifiche</button>' + settingsHtml(fan)
      : state === 'denied' ? '<p class="mu">Le notifiche sono bloccate: riattivale dalle impostazioni del browser per questo sito.</p>'
      : '<button class="p" onclick="pushEnable()">Attiva notifiche</button>';
    const txt = fan ? 'Ricevi un avviso quando una delle tue squadre preferite fissa una partita, durante la diretta (gol, intervallo) e a fine partita.'
                    : 'Ricevi un avviso quando viene fissata una partita, durante la diretta (gol, intervallo) e a fine partita.';
    return (fan ? '<b>Notifiche</b>' : '<div style="margin-top:16px"><b>Notifiche</b></div>') + '<p class="mu" style="white-space:normal">' + txt + '</p>' + btn;
  }
  window.pushCard = pushCard;
  window.pushState = () => state;

  // si aggancia alla scheda "Aspetto" del Profilo, senza toccare il resto
  const prev = window.aspettoExtra;
  window.aspettoExtra = () => (typeof prev === 'function' ? prev() : '') + pushCard();
  // nota: nella schermata del tifoso la scheda "Notifiche" è aggiunta da tifoso.js (solo con un account)

  // ---- invito ad attivare le notifiche ----
  // Chi apre l'app e non le ha ancora attivate riceve una volta una finestra che lo chiede, senza dover cercare il Profilo.
  // Se la ignora si ripresenta dopo 1 giorno; "Più tardi" la rimanda di 7 giorni; "Non chiedere più" la spegne su questo dispositivo.
  const ASK_KEY = 'pushAsk';
  const askBlocked = () => { try { const v = localStorage.getItem(ASK_KEY); return v === 'never' || Date.now() < (+v || 0); } catch (e) { return false; } };
  const askSet = v => { try { localStorage.setItem(ASK_KEY, String(v)); } catch (e) {} };
  const isMemberNow = () => { try { return !!(S.members && S.members.some(m => m.uid === S.uid)); } catch (e) { return false; } };
  const eligible = () => {
    try {
      if (!S || !S.uid || S.uid === 'tifoso' || !S.profile) return false;   // niente invito a chi non ha un account o non ha finito di registrarsi
      if (isMemberNow()) return true;
      return !!S.fan && !S.browse && typeof fanFavsRaw === 'function' && fanFavsRaw().length > 0;
    } catch (e) { return false; }
  };
  window.pushAskYes = () => { closeSheet(); pushEnable(); };
  window.pushAskLater = () => { askSet(Date.now() + 7 * 864e5); closeSheet(); };
  window.pushAskNever = () => { askSet('never'); closeSheet(); toast('Va bene. Potrai attivarle da Profilo → Aspetto.', true); };

  let askTimer = 0, tries = 0;
  function maybeAsk() {
    if (++tries > 60 || !supported() || askBlocked() || state === 'denied' || state === 'on') return clearInterval(askTimer);
    if (state !== 'off' || !eligible() || document.hidden) return;
    if (document.getElementById('sheet') || document.getElementById('a2hs') || typeof sheet !== 'function') return;   // non sovrapporre altre finestre
    clearInterval(askTimer);
    askSet(Date.now() + 864e5);   // se la chiude toccando fuori, non la rivede prima di domani
    const txt = isMemberNow() ? 'Ti avvisiamo quando la tua squadra fissa una partita, a ogni gol della diretta e a fine partita.'
                              : 'Ti avvisiamo quando una delle tue squadre preferite fissa una partita, a ogni gol della diretta e a fine partita.';
    sheet('<h2 style="margin-top:0">Vuoi ricevere gli avvisi?</h2><p class="mu">' + txt + ' Puoi cambiare idea quando vuoi da Profilo → Aspetto.</p>'
      + '<div class="row" style="margin-top:14px"><button class="p" onclick="pushAskYes()">Attiva notifiche</button><button onclick="pushAskLater()">Più tardi</button></div>'
      + '<p style="margin:12px 0 0;text-align:center"><button class="s" onclick="pushAskNever()">Non chiedere più</button></p>');
  }

  // ---- tocco su una notifica della diretta: apre direttamente quella partita (?partita=<id>) ----
  const PID = (() => { try { const v = new URLSearchParams(location.search).get('partita'); return v && /^[\w.:@+~-]{1,120}$/.test(v) ? v : null; } catch (e) { return null; } })();
  if (PID) {
    let n = 0;
    const t = setInterval(() => {
      try {
        if (++n > 40) return clearInterval(t);   // dopo 20 secondi lascia perdere: l'app resta dov'è
        if (!S || !S.profile || !S.matches || !S.teams.length) return;
        const x = S.matches.find(m => m.id === PID);
        if (!x) { if (n > 30) clearInterval(t); return; }   // partita non trovata: l'app resta dov'è
        if (S.fan) {   // tifoso: squadra e partita le apre il link ?squadra= (openLink), qui si sceglie solo la scheda
          if (S.mid !== x.id) return;
          clearInterval(t);
          try { history.replaceState({}, document.title, location.pathname); } catch (e) {}
          if (!x.played) { S.mt = 'live'; setTimeout(render, 0); }
          return;
        }
        clearInterval(t);
        if (S.teams.some(tm => tm.id === x.tid)) S.tid = x.tid;
        S.tab = 'home'; S.pd = null; S.mid = x.id;
        try { history.replaceState({}, document.title, location.pathname); } catch (e) {}
        render();   // la prima apertura di una partita azzera la scheda: la diretta si sceglie subito dopo
        if (!x.played) { S.mt = 'live'; setTimeout(render, 0); }
      } catch (e) { clearInterval(t); }
    }, 500);
  }

  addEventListener('load', () => {
    if (!supported()) return;
    setTimeout(refresh, 800);
    askTimer = setInterval(maybeAsk, 3000);
  });
})();
