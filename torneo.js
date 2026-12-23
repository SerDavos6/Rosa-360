// Tornei e campionati configurabili. Ogni squadra può avere più tornei, salvati nella scheda della squadra (campo "tourns";
// il vecchio campo "tourn" resta leggibile come torneo "Memorial"). Formule: campionato (girone unico, solo andata o andata e ritorno),
// più gironi, fase finale a eliminazione diretta (dopo i gironi o da sola) e la formula del Memorial Stefanelli (Gold/Silver/Bronze/Copper).
// I risultati si inseriscono a mano o si importano; le partite della tua squadra registrate nell'app con lo stesso nome di torneo
// entrano da sole nelle classifiche.
(function () {
  const LET = 'ABCDEFGH';
  const CATS = [['GOLD', 'Gold'], ['SILVER', 'Silver'], ['BRONZE', 'Bronze'], ['COPPER', 'Copper']];
  const PRESET = {
    name: 'Memorial Stefanelli Futsal 2026',
    groups: {
      A: ['Hertha Vernello', 'Jägerkusen', 'F.C. Ludopatykos', 'Kefir F.C.', 'Sleal Madrid', 'Grossiani F.C.', 'Perù Next Generation', 'Real Gipsy'],
      B: ['Sporting Perù', 'Terronia F.C.', 'SPMP', 'Rayo Avellaneda', 'Emozioni C.5', 'Horto Muso', 'T.Team', "O' Bar de Guaglione"],
      C: ['Prosques', 'Bardena', 'Mignottingham', 'La Piana', 'DLT9', 'Perros', 'San Baole', 'M16'],
      D: ['Park F.C.', 'The Wolves', 'Atletico Coiano', 'Manchester Sinty', 'Culones KFC', 'FNC 2.0', 'Mambo F.C.', 'Tabaco y Ron']
    }
  };
  // Memorial: accoppiamenti fissi degli ottavi [posizione, girone, posizione, girone]
  // accoppiamenti come pubblicati dagli organizzatori (sito Sporting Club Mezzana): 2° ottavo 1B–3D e 6° ottavo 2B–4D
  const OT = [[1, 'A', 4, 'C'], [1, 'B', 3, 'D'], [1, 'C', 4, 'A'], [1, 'D', 4, 'B'], [2, 'A', 3, 'C'], [2, 'B', 4, 'D'], [2, 'C', 3, 'A'], [2, 'D', 3, 'B']];
  const OB = [[5, 'A', 8, 'C'], [5, 'B', 8, 'D'], [5, 'C', 8, 'A'], [5, 'D', 8, 'B'], [6, 'A', 7, 'C'], [6, 'B', 7, 'D'], [6, 'C', 7, 'A'], [6, 'D', 7, 'B']];
  const QP = [[1, 8], [2, 7], [3, 6], [4, 5]];

  const E = s => esc(String(s == null ? '' : s));
  const norm = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const nn = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const num = x => { const n = parseInt(x, 10); return isFinite(n) && n >= 0 ? Math.min(n, 99) : null; };
  const team = () => S.teams.find(t => t.id === S.tid);
  const X = () => window.trExt || null;   // vista dei tifosi dalla ricerca per torneo: { o, tid, matches, teams, back }
  const clone = o => JSON.parse(JSON.stringify(o));
  const val = id => { const e = document.getElementById(id); return e ? String(e.value || '').trim() : ''; };
  const st = () => (S.tr = S.tr || { v: 'g', id: null });
  const lines = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
  // il ridisegno avviene dopo che il tocco è finito: altrimenti lo stesso tocco, risalendo, arriva su elementi nuovi (es. la scheda del primo torneo)
  const R = () => setTimeout(() => render(), 0);
  const newId = () => 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ---------- modello ----------
  const fmtOf = o => o.fmt || 'memorial';
  const legsOf = o => (o.legs === 2 ? 2 : 1);
  const GL = o => Object.keys(o.groups || {}).sort();
  const GLn = o => GL(o).filter(g => (o.groups[g] || []).length);
  const hasGroups = o => GLn(o).length > 0;
  const qOf = o => (fmtOf(o) === 'memorial' ? 4 : Math.max(0, +o.q || 0));
  const hasKo = o => {
    if (o.__nx) return false;                                         // dopo questa fase ce n'è un'altra a gironi
    if (o.__ph == null && multiPh(o)) return hasKo(lastV(o));
    return fmtOf(o) === 'memorial' || fmtOf(o) === 'ko' || (+o.q > 0 && hasGroups(o));
  };
  // ---------- più fasi a gironi ----------
  // La 1ª fase sta nei campi di sempre (groups, res, force, legs, q); le fasi successive in o.fasi = [{ groups, res, force, legs, q, from }].
  // o.nf = quante fasi a gironi sono previste. "from" = giorno di inizio della fase: le partite dell'app da quel giorno contano lì.
  // Una "vista" di fase è il torneo con i campi della fase scelta al posto di quelli della 1ª: tutto il resto del codice la usa come un torneo normale,
  // e save() rimette i campi della fase al loro posto.
  const SK = ['groups', 'res', 'force', 'legs', 'q', 'gn', 'cal'];
  const SKD = { groups: {}, res: [], force: {}, legs: 1, q: 0, gn: {}, cal: [] };
  // nome del girone scelto dal dirigente (o.gn = { A: 'Gold', B: 'Silver' }), altrimenti «Girone A»
  const gCus = (o, g) => (o && o.gn && String(o.gn[g] || '').trim()) || '';
  const gL = (o, g) => gCus(o, g) || 'Girone ' + g;
  const nfOf = o => (fmtOf(o) === 'groups' ? Math.max(1 + (o.fasi || []).length, Math.min(4, +o.nf || 1)) : 1);
  const multiPh = o => nfOf(o) > 1;
  // nome della fase: quello scelto dal dirigente (o.fnames[i]) oppure "1ª fase", "2ª fase"…
  const phCus = (i, o) => (o && Array.isArray(o.fnames) && String(o.fnames[i] || '').trim()) || '';
  const phName = (i, o) => phCus(i, o) || (i + 1) + 'ª fase';
  const phLa = (o, i) => phCus(i, o) ? '«' + phCus(i, o) + '»' : 'la ' + phName(i);
  const phAlla = (o, i) => phCus(i, o) ? 'a «' + phCus(i, o) + '»' : 'alla ' + phName(i);
  const phNella = (o, i) => phCus(i, o) ? 'in «' + phCus(i, o) + '»' : 'nella ' + phName(i);
  const fnClean = t => String(t || '').replace(/[<>&"]/g, '').trim().slice(0, 40);
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  function phView(o, i) {
    if (!o || o.__ph != null) return o;
    const fs = o.fasi || [], n = 1 + fs.length, nf = nfOf(o);
    if (i == null || !(i >= 0)) i = n > 1 ? curPh(o) : 0;
    i = Math.min(n - 1, i);
    const v = Object.assign({}, o);
    if (i > 0) SK.forEach(k => { v[k] = fs[i - 1][k] != null ? clone(fs[i - 1][k]) : clone(SKD[k]); });
    v.__ph = i; v.__n = n; v.__nf = nf; v.__nx = i < nf - 1;
    v.__lo = i ? (fs[i - 1].from || '') : ''; v.__hi = i < n - 1 ? (fs[i].from || '') : '';
    Object.defineProperty(v, '__root', { value: o, enumerable: false });   // torneo intero (non salvato, non clonato)
    return v;
  }
  const lastV = o => phView(o, (o.fasi || []).length);
  // fase in corso: la prima che ha ancora gironi aperti, altrimenti l'ultima creata
  function curPh(o) {
    const n = 1 + (o.fasi || []).length;
    for (let i = 0; i < n; i++) { const v = phView(o, i); if (GLn(v).some(g => !gdone(v, g))) return i; }
    return n - 1;
  }
  function unview(v) {
    if (v.__ph == null) return v;
    const out = clone(v);
    ['__ph', '__n', '__nf', '__nx', '__lo', '__hi'].forEach(k => delete out[k]);
    if (v.__ph > 0) {
      const r = tourList().find(q => q.id === v.id) || v;
      SK.forEach(k => { out[k] = clone(r[k] != null ? r[k] : SKD[k]); });
      out.fasi = clone(r.fasi || []);
      const f = out.fasi[v.__ph - 1] = out.fasi[v.__ph - 1] || {};
      SK.forEach(k => { f[k] = clone(v[k]); });
    }
    return out;
  }
  const allTeams = o => (fmtOf(o) === 'ko' ? (o.teams || []) : GL(o).flatMap(g => o.groups[g]));
  const isTour = q => q && typeof q === 'object' && q.name;
  function tourList() {
    const t = team(), out = []; if (!t) return out;
    if (isTour(t.tourn)) out.push(Object.assign({ id: 'legacy', fmt: 'memorial' }, clone(t.tourn)));
    Object.keys(t.tourns || {}).forEach(id => {
      const s0 = t.tourns[id]; if (!isTour(s0)) return;
      if (!s0.sh) return out.push(Object.assign({}, clone(s0), { id }));
      // torneo condiviso: nella squadra c'è solo il collegamento, i dati arrivano dal database comune
      out.push(shObj(s0, id, t.id));
    });
    return out;
  }
  // torneo condiviso dal collegamento { sh, name, size } salvato nella squadra: i dati arrivano dal database comune
  function shObj(s0, id, tid) {
    shLoad(s0.sh);
    const c = SH[s0.sh], d = c && c.data && c.data.name ? clone(c.data) : { name: s0.name, fmt: 'groups', groups: {}, res: [], ko: {}, loading: !(c && (c.gone || c.err)), gone: !!(c && c.gone), err: c && c.err };
    const links = d.links || {}, me = Object.keys(links).find(k => links[k] === tid) || '';
    return Object.assign(d, { id, sh: s0.sh, mine: me, size: d.size || s0.size });
  }
  // ---------- tornei condivisi tra squadre (funzioni stour_* in supabase/tornei-condivisi.sql) ----------
  const SH = {}, SHP = {};   // codice → { data, teams, matches, at }; caricamenti in corso
  // Salvataggi in corso per codice: { n: quanti ne sono partiti, busy: quanti non hanno ancora risposto, q: coda }.
  // Una lettura partita prima della fine di un salvataggio riporterebbe sullo schermo i dati vecchi: si scarta e si rilegge alla fine.
  const SHW = {};
  const shW = code => (SHW[code] = SHW[code] || { n: 0, busy: 0, q: Promise.resolve() });
  const rpc = (f, a) => (typeof sb !== 'undefined' ? sb.rpc(f, a) : Promise.resolve({ error: { message: 'non disponibile' } }));
  const rpcErr = e => { const m = (e && e.message) || 'errore'; return /function .* does not exist|Could not find the function/i.test(m) ? 'manca la funzione nel database: esegui supabase/tornei-condivisi.sql' : m; };
  function shLoad(code, force) {
    const c = SH[code], w = shW(code), n0 = w.n; if (SHP[code] || w.busy || (!force && c && Date.now() - c.at < 60000)) return;
    SHP[code] = 1;
    rpc('stour_get', { p_id: code }).then(r => {
      delete SHP[code];
      if (w.n !== n0) return shLoad(code, true);   // nel frattempo è partito un salvataggio (se non è finito, rilegge lui)
      if (r.error) SH[code] = Object.assign(SH[code] || {}, { err: rpcErr(r.error), at: Date.now() });
      else if (!r.data) SH[code] = { gone: true, at: Date.now() };
      else SH[code] = { data: r.data.data || {}, teams: r.data.teams || [], matches: r.data.matches || [], owner: r.data.owner, at: Date.now() };
      R();
    }, () => { delete SHP[code]; });
  }
  // rilegge il torneo condiviso prima di una modifica automatica, dopo i salvataggi in corso
  async function shFresh(code) {
    const w = shW(code); await w.q; const n0 = w.n, r = await rpc('stour_get', { p_id: code });
    if (r.error || !r.data) throw new Error(r.error ? rpcErr(r.error) : 'torneo non trovato');
    if (w.n === n0) SH[code] = { data: r.data.data || {}, teams: r.data.teams || [], matches: r.data.matches || [], owner: r.data.owner, at: Date.now() };
  }
  // squadre registrate collegate a un nome del torneo: { nome: { id, name, logo } }
  function shLinked(o) {
    const c = o && o.sh && SH[o.sh], out = {}; if (!c || !c.data) return out;
    const links = c.data.links || {};
    Object.keys(links).forEach(n => { out[norm(n)] = (c.teams || []).find(t => t.id === links[n]) || { id: links[n] }; });
    return out;
  }
  // stemmi delle squadre del torneo: la propria, quelle registrate collegate, poi l'ultimo logo usato per quell'avversario nelle partite
  let LGM = null;
  function lgMap(o) {
    const m = {}, put = (n, l) => { const k = nn(n); if (k && l && safeSrc(l) && !m[k]) m[k] = l; };
    try {
      const t = team(); if (t && o.mine) put(o.mine, t.logo); if (t) put(t.name, t.logo);
      const L = shLinked(o); Object.keys(L).forEach(k => { if (L[k] && L[k].logo && safeSrc(L[k].logo)) m[nn(k)] = m[nn(k)] || L[k].logo; });
      (S.teams || []).forEach(x => put(x.name, x.logo));
      const ms = (srcOf(o).list || []).concat(S.matches || []).filter(x => x && x.oppLogo).sort((a, b) => (b.date || '') < (a.date || '') ? -1 : 1);
      ms.forEach(x => put(x.opp, x.oppLogo));
    } catch (e) { }
    Object.defineProperty(m, '__o', { value: o });
    return m;
  }
  const lgFor = o => { if (!LGM || LGM.__o !== o) LGM = lgMap(o); };
  const HUE = n => { let h = 0; String(n || '').split('').forEach(c => { h = (h * 31 + c.charCodeAt(0)) % 360; }); return h; };
  const tIni = n => String(n || '?').replace(/[^A-Za-z0-9À-ÿ ]/g, '').split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?';
  function tCr(n) {
    if (!n) return '<span class="tcr" style="background:var(--bd);color:var(--mu)">?</span>';
    const l = LGM && LGM[nn(n)], src = l && safeSrc(l);
    return src ? '<img class="tcr" loading="lazy" decoding="async" src="' + src + '" alt="">' : '<span class="tcr" style="background:hsl(' + HUE(nn(n)) + ' 45% 38%)" aria-hidden="true">' + E(tIni(n)) + '</span>';
  }
  // Tr() = il torneo intero; T() = la fase scelta (o quella in corso)
  const Tr = () => {
    const x = X(); if (x) return isTour(x.o) ? (x.o.sh ? shObj(x.o, x.o.id || 'ext', null) : x.o) : null;   // dalla ricerca: anche un torneo condiviso
    const id = st().id; return tourList().find(o => o.id === id) || null;
  };
  const T = () => { const r = Tr(); return r ? phView(r, st().ph) : null; };
  function fmtText(o) {
    return sizeLbl(sizeOk(o.size) || teamSize(team())) + ' · ' + fmtText0(o);
  }
  function fmtText0(o) {
    const f = fmtOf(o), ng = GLn(o).length;
    if (f === 'memorial') return '4 gironi + Gold, Silver, Bronze, Copper';
    if (f === 'ko') return 'Eliminazione diretta · ' + (o.teams || []).length + ' squadre';
    if (multiPh(o)) return nfOf(o) + ' fasi a gironi · 1ª fase ' + (ng === 1 ? 'a girone unico' : 'con ' + ng + ' gironi') + ' · ' + (legsOf(o) === 2 ? 'andata e ritorno' : 'solo andata');
    return (ng === 1 ? 'Campionato' : ng + ' gironi') + ' · ' + (legsOf(o) === 2 ? 'andata e ritorno' : 'solo andata') + (+o.q > 0 ? ' · poi eliminazione diretta (primi ' + o.q + (ng > 1 ? ' per girone' : '') + ')' : '');
  }

  // salva una modifica del torneo condiviso, una alla volta nell'ordine in cui sono state fatte; poi rilegge i dati dal database
  function shSave(code, tid, data) {
    const w = shW(code); w.n++; w.busy++;
    const job = w.q.then(() => rpc('stour_save', { p_id: code, p_tid: tid, p_data: data })).then(r => (r && r.error) || null, e => e || { message: 'errore' }).then(err => {
      w.busy--;
      if (err) toast('Salvataggio non riuscito: ' + rpcErr(err));
      shLoad(code, true);
      return !err;
    });
    w.q = job;
    return job;
  }
  // restituisce una promessa: true se il database ha confermato, false se il salvataggio non è riuscito
  function save(o) {
    const t = team(); if (!t) return Promise.resolve(false);
    delete st().fd; delete st().dd;   // le bozze non salvate si riferiscono ai dati di prima
    delete st().ed;   // qualsiasi salvataggio chiude la modifica in corso (gli indici dei risultati possono cambiare)
    const cl = clone(unview(o)), patch = {};
    if (cl.sh) {                                   // torneo condiviso: si salva nel database comune
      const code = cl.sh, data = clone(cl);
      ['id', 'sh', 'mine', 'loading', 'gone', 'err'].forEach(k => delete data[k]);
      const c = SH[code]; data.links = (c && c.data && c.data.links) || {};
      if (c) c.data = data;
      const s0 = (t.tourns || {})[cl.id] || {};
      if (s0.name !== data.name || s0.size !== data.size || s0.half !== data.half) {
        t.tourns = Object.assign({}, t.tourns, { [cl.id]: { sh: code, name: data.name, size: data.size, half: data.half } });
        Promise.resolve(S.db.doc('teams/' + t.id).update({ tourns: t.tourns })).catch(() => {});
      }
      const done = shSave(code, t.id, data);
      R();
      return done;
    }
    const old = { tourns: t.tourns || {} }, id0 = cl.id; if (t.tourn) old.tourn = t.tourn;
    if (cl.id === 'legacy') { cl.id = newId(); st().id = cl.id; patch.tourn = null; t.tourn = null; }
    t.tourns = Object.assign({}, t.tourns || {}, { [cl.id]: cl }); patch.tourns = t.tourns;
    const done = Promise.resolve(S.db.doc('teams/' + t.id).update(patch)).then(() => true, e => { toast('Salvataggio non riuscito: ' + ((e && (e.message || e.code)) || 'errore'));
      const c = S.teams.find(x => x.id === t.id);   // non salvato: a schermo tornano i dati di prima
      if (c && JSON.stringify(c.tourns) === JSON.stringify(patch.tourns)) { Object.assign(c, old); if (st().id === cl.id) st().id = id0; R(); }
      return false;
    });
    R();
    return done;
  }

  // ---------- calcoli ----------
  const dmy = d => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? m[3] + '/' + m[2] : ''; };
  const pairKey = (o, r) => legsOf(o) === 2 ? norm(r.h) + '>' + norm(r.a) : [norm(r.h), norm(r.a)].sort().join('|');
  const samePair = (x, y) => (nn(x.h) === nn(y.h) && nn(x.a) === nn(y.a)) || (nn(x.h) === nn(y.a) && nn(x.a) === nn(y.h));
  const sameScore = (x, y) => nn(x.h) === nn(y.h) ? +x.gh === +y.gh && +x.ga === +y.ga : +x.gh === +y.ga && +x.ga === +y.gh;
  // Stessa partita scritta in due posti (a mano, dal sito, nell'app). Con andata e ritorno la coppia non basta, e nelle partite dell'app
  // la propria squadra è sempre la prima: contano la giornata, altrimenti il giorno (entro 3), altrimenti il punteggio.
  const sameGame = (o, x, y) => samePair(x, y) && (legsOf(o) === 1 || (x.dn && y.dn ? +x.dn === +y.dn : x.date && y.date ? Math.abs(new Date(x.date) - new Date(y.date)) <= 3 * 864e5 : sameScore(x, y)));
  // partita creata dal database a partire da un risultato del torneo condiviso (stour_sync): il risultato è già nel torneo
  const isFT = m => !!m.fromTour || /^st[0-9a-f]{20}$/.test(m.id || '');
  // Partite registrate nell'app che riguardano due squadre dello stesso girone (con lo stesso nome di torneo).
  // Dal dirigente/giocatori: quelle della propria squadra; dai tifosi (ricerca per torneo): quelle di tutte le squadre iscritte.
  // da dove arrivano le partite registrate nell'app: la propria squadra; i tifosi tutte le squadre iscritte;
  // nei tornei condivisi anche le squadre registrate collegate a un nome del torneo
  function srcOf(o) {
    const x = X(), c = o.sh && SH[o.sh];
    if (c && c.matches) {
      const links = (c.data && c.data.links) || {}, inv = {}; Object.keys(links).forEach(k => { inv[links[k]] = k; });
      if (x) return { list: c.matches, own: null, all: true, nm: tid => inv[tid] || null };   // dalla ricerca: le partite delle squadre collegate
      return { list: (S.matches || []).filter(m => m.tid === S.tid).concat(c.matches.filter(m => m.tid !== S.tid)), own: S.tid, all: true, nm: tid => inv[tid] || null };
    }
    if (x) return { x, list: x.matches || [], own: x.tid, all: true, nm: tid => { const t = (x.teams || []).find(q => q.id === tid); return t && t.name; } };
    return { list: S.matches || [], own: S.tid, all: false, nm: () => null };
  }
  // squadre di una partita dell'app con i nomi di questa fase: { h, a, g } se sono nello stesso girone, altrimenti null
  function pairer(o, src) {
    // nome nei gironi: uguale (senza spazi, accenti, maiuscole), altrimenti l'unico che lo contiene o è contenuto («Mc Nuggets» = «Mc Nuggets FC»)
    const all = GL(o).flatMap(g => o.groups[g]);
    const gName = n => {
      const k = nn(n); if (!k) return null;
      const ex = all.find(y => nn(y) === k); if (ex) return ex;
      const part = k.length >= 4 ? all.filter(y => nn(y).length >= 4 && (nn(y).includes(k) || k.includes(nn(y)))) : [];
      return part.length === 1 ? part[0] : null;
    };
    const gOf = n => GL(o).find(g => o.groups[g].some(y => nn(y) === nn(n)));
    // la mia squadra: quella scelta nel torneo, altrimenti quella con il nome della squadra
    const mine = o.mine || (src.own === S.tid && team() ? gName(team().name) : '') || '';
    const nameOf = tid => {
      if (tid === src.own && mine) return gName(mine) || mine;
      if (!src.all) return null;
      const n = src.nm(tid); return n ? gName(n) : null;
    };
    return m => {
      const h = nameOf(m.tid), a = gName(m.opp);
      if (!h || !a || nn(h) === nn(a) || !gOf(h) || gOf(h) !== gOf(a)) return null;
      return { h, a, g: gOf(h) };
    };
  }
  const tphOf = m => (m.tph != null && m.tph !== '' ? +m.tph : null);
  // partita della fase a gironi: senza fase, con Giornata, oppure «Altra fase» con la fase del torneo scelta nella scheda
  const grpM = m => !m.ph || m.ph === 'G' || (m.ph === 'A' && tphOf(m) != null);
  // Più fasi: in quale fase conta una partita dell'app senza fase scelta nella scheda.
  // Contano solo le fasi in cui le due squadre sono nello stesso girone; tra queste, la fase della data se ha ancora posto
  // per quella coppia (andata, o andata e ritorno, meno i risultati già inseriti a mano), altrimenti la prima che ha posto.
  // Così una partita entra nella 2ª fase anche se la fase è stata creata dopo (o la data è di prima).
  function autoPhase(o, src, m) {
    const root = o.__root, n = o.__n;
    if (!root) { const d = m.date || ''; return !d ? n - 1 : ((o.__lo && d < o.__lo) || (o.__hi && d >= o.__hi)) ? -1 : o.__ph; }
    const dateTo = d => { if (!d) return n - 1; for (let i = n - 1; i > 0; i--) { const v = phView(root, i); if (v.__lo && d >= v.__lo) return i; } return 0; };
    const V = [], P = [];
    for (let i = 0; i < n; i++) { V[i] = phView(root, i); P[i] = pairer(V[i], src); }
    const pk = (p) => [nn(p.h), nn(p.a)].sort().join('|');
    const me = P.map(f => f(m)), cands = me.map((p, i) => (p ? i : -1)).filter(i => i >= 0);
    const dp = dateTo(m.date || '');
    if (cands.length <= 1) return cands.length ? cands[0] : dp;
    // tutte le partite dell'app tra le stesse due squadre, in ordine di data, una sola volta
    const key0 = pk(me[cands[0]]), same = [], seen = new Set();
    src.list.forEach(q => {
      if (!src.all && q.tid !== S.tid) return;
      if (!src.x && norm(q.tourn) !== norm(o.name)) return;
      if (!grpM(q) || (o.sh && isFT(q))) return;
      const p = P[cands[0]](q); if (!p || pk(p) !== key0) return;
      const k = (q.date || '') + '|' + (q.time || ''); if (seen.has(k)) return; seen.add(k);
      same.push(q);
    });
    same.sort((p, q) => ((p.date || '') + (p.time || '') < (q.date || '') + (q.time || '') ? -1 : 1));
    const cap = {};
    cands.forEach(i => { cap[i] = legsOf(V[i]) - (V[i].res || []).filter(r => [nn(r.h), nn(r.a)].sort().join('|') === key0).length; });
    let res = dp;
    for (const q of same) {
      let f = tphOf(q);
      if (f == null) {
        const d = dateTo(q.date || ''), open = cands.filter(i => cap[i] > 0), p = P[d] && P[d](q);
        // stessa partita già scritta a mano nella fase della data (stesso punteggio): resta lì
        const dup = q.played && p && (V[d].res || []).some(r => (nn(r.h) === nn(p.h) && nn(r.a) === nn(p.a) && +r.gh === +q.gf && +r.ga === +q.ga) || (nn(r.h) === nn(p.a) && nn(r.a) === nn(p.h) && +r.gh === +q.ga && +r.ga === +q.gf));
        if (dup) { if (q === m || ((q.date || '') === (m.date || '') && (q.time || '') === (m.time || ''))) { res = d; break; } continue; }
        f = open.includes(d) ? d : open.length ? open[0] : (cands.includes(d) ? d : cands[cands.length - 1]);
      }
      if (cap[f] != null) cap[f]--;
      if (q === m || ((q.date || '') === (m.date || '') && (q.time || '') === (m.time || ''))) { res = f; break; }
    }
    return res;
  }
  function appList(o) {
    const src = srcOf(o), x = src.x, out = [], seen = new Set();
    if (!hasGroups(o)) return out;
    const pair = pairer(o, src);
    src.list.forEach(m => {
      if (!src.all && m.tid !== S.tid) return;
      if (!x && norm(m.tourn) !== norm(o.name)) return;
      if (o.sh && isFT(m)) return;
      if (!grpM(m)) return;   // ottavi, quarti, finali…: non contano nella classifica del girone
      const p = pair(m); if (!p) return;
      if (o.__n > 1) { const f = tphOf(m); if ((f != null ? f : autoPhase(o, src, m)) !== o.__ph) return; }   // fase scelta nella scheda, altrimenti automatica
      const h = p.h, a = p.a, gOf = () => p.g;
      const key = [nn(h), nn(a)].sort().join('|') + '|' + (m.date || '');
      if (seen.has(key)) return; seen.add(key);
      out.push({ h, a, gh: +m.gf || 0, ga: +m.ga || 0, played: !!m.played, date: m.date || '', time: m.time || '', g: gOf(h), auto: true, dn: m.ph === 'G' ? (+m.dn || 0) : 0 });
    });
    return out;
  }
  const autoRes = o => appList(o).filter(r => r.played);
  // partite della squadra con il nome del torneo che non entrano in nessuna classifica, con il motivo (solo per chi ha i poteri)
  function lostCard(o) {
    const root = o.__root; if (!root || o.sh || X()) return '';
    const src = srcOf(o), n = o.__n || 1, V = [], P = [];
    for (let i = 0; i < n; i++) { V[i] = phView(root, i); P[i] = pairer(V[i], src); }
    const inAny = nm => { const k = nn(nm); return !!k && V.some(v => GL(v).some(g => v.groups[g].some(y => nn(y) === k || (k.length >= 4 && nn(y).length >= 4 && (nn(y).includes(k) || k.includes(nn(y))))))); };
    const out = [];
    (S.matches || []).forEach(m => {
      if (m.tid !== S.tid || norm(m.tourn) !== norm(o.name) || !grpM(m)) return;
      const f = tphOf(m);
      if (f != null ? (f < n && P[f](m)) : P.some(fn => fn(m))) return;
      const why = !root.mine && !(team() && inAny(team().name)) ? 'non hai ancora scelto qual è la tua squadra nel torneo'
        : !inAny(m.opp) ? '«' + m.opp + '» non è tra le squadre del torneo: scrivi l’avversario con lo stesso nome usato nei gironi'
        : f != null ? (f >= n ? phLa(o, f) + ' non è ancora stata creata' : 'in ' + phName(f, o) + ' «' + m.opp + '» non è nel girone della tua squadra')
        : '«' + m.opp + '» non è mai nel girone della tua squadra';
      out.push('<div style="margin-top:8px"><b>' + E((m.date ? dmy(m.date) + ' · ' : '') + m.opp) + '</b><div class="mu" style="white-space:normal">' + E(why) + '</div></div>');
    });
    return out.length ? '<div class="card" style="white-space:normal"><b>Partite della squadra che non entrano nel torneo (' + out.length + ')</b><p class="mu" style="margin:4px 0 0">Hanno il nome «' + E(o.name) + '» ma non le metto in classifica. Correggile dalla scheda della partita.</p>' + out.join('') + '</div>' : '';
  }
  function gres(o, g) {
    const names = o.groups[g], inG = n => names.some(x => norm(x) === norm(n));
    const key = r => [norm(r.h), norm(r.a)].sort().join('|');
    const man = (o.res || []).filter(r => inG(r.h) && inG(r.a)), cnt = {}, lim = legsOf(o);
    man.forEach(r => { cnt[key(r)] = (cnt[key(r)] || 0) + 1; });
    const extra = [];
    autoRes(o).forEach(r => { if (!inG(r.h) || !inG(r.a) || (lim === 2 && man.some(x => sameGame(o, x, r)))) return; const k = key(r); if ((cnt[k] || 0) < lim) { cnt[k] = (cnt[k] || 0) + 1; extra.push(r); } });
    return man.concat(extra);
  }
  // partite ancora da giocare scritte a mano (o.cal: {h,a,dn,date,time}); spariscono da sole quando c'è il risultato
  function calOf(o, g) {
    const names = o.groups[g] || [], inG = n => names.some(x => norm(x) === norm(n));
    const list = gres(o, g), two = legsOf(o) === 2;
    // i risultati presi dalle partite dell'app non dicono chi giocava in casa: con andata e ritorno si guarda giornata o giorno
    const done = r => list.some(x => two && x.auto && (x.dn || x.date) && (r.dn || r.date) ? sameGame(o, x, r) : pairKey(o, x) === pairKey(o, r));
    return (o.cal || []).map((r, i) => Object.assign({}, r, { i, g })).filter(r => inG(r.h) && inG(r.a) && !done(r));
  }
  const upKey = r => (r.date || '9999') + (r.time || '99:99') + String(r.dn || 99).padStart(2, '0');
  const whenOf = r => [r.dn ? 'G' + r.dn : '', dmy(r.date), r.time].filter(Boolean).join(' · ');
  function standings(o, g) {
    const rows = o.groups[g].map(n => ({ n, g: 0, v: 0, p: 0, s: 0, gf: 0, ga: 0, pt: 0 }));
    const by = n => rows.find(r => norm(r.n) === norm(n));
    gres(o, g).forEach(r => {
      const a = by(r.h), b = by(r.a); if (!a || !b) return;
      a.g++; b.g++; a.gf += r.gh; a.ga += r.ga; b.gf += r.ga; b.ga += r.gh;
      if (r.gh > r.ga) { a.v++; a.pt += 3; b.s++; } else if (r.gh < r.ga) { b.v++; b.pt += 3; a.s++; } else { a.p++; b.p++; a.pt++; b.pt++; }
    });
    return rows.sort((x, y) => y.pt - x.pt || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || x.n.localeCompare(y.n));
  }
  function gdone(o, g) {
    const n = o.groups[g].length;
    return !!((o.force && o.force[g]) || (n > 1 && gres(o, g).length >= n * (n - 1) / 2 * legsOf(o)));
  }
  function slot(o, pos, g) {
    const label = GLn(o).length === 1 ? pos + 'ª classificata' : pos + 'ª ' + (gCus(o, g) || 'Gir. ' + g);
    if (!gdone(o, g)) return { n: null, l: label };
    const r = standings(o, g)[pos - 1];
    return { n: r ? r.n : null, l: label };
  }
  function winner(r) {
    if (!r || r.gh == null || r.ga == null) return null;
    if (r.gh > r.ga) return 'h';
    if (r.gh < r.ga) return 'a';
    if (r.ph != null && r.pa != null && r.ph !== r.pa) return r.ph > r.pa ? 'h' : 'a';
    return null;
  }
  // Partite registrate nell'app nelle fasi finali (ottavi, quarti, semifinali, finali…), da usare nel tabellone quando non c'è un risultato inserito a mano.
  // Dal dirigente/giocatori: quelle della propria squadra; dai tifosi: quelle di tutte le squadre iscritte.
  function koApp(o) {
    const src = srcOf(o), out = [], seen = new Set(), names = allTeams(o);
    const find = n => names.find(y => nn(y) === nn(n)) || null;
    const gOf = n => GL(o).find(g => (o.groups[g] || []).some(y => nn(y) === nn(n)));
    const nameOf = tid => {
      if (tid === src.own && o.mine) return find(o.mine);
      if (!src.all) return null;
      const n = src.nm(tid); return n ? find(n) : null;
    };
    src.list.forEach(m => {
      if (!m.played) return;
      if (!src.all && m.tid !== S.tid) return;
      if (norm(m.tourn) !== norm(o.name)) return;
      if (grpM(m) && m.ph) return;
      if (o.__lo && (m.date || '') < o.__lo) return;   // più fasi a gironi: il tabellone viene dopo l'ultima
      const h = nameOf(m.tid), a = find(m.opp);
      if (!h || !a || nn(h) === nn(a)) return;
      if (!m.ph && hasGroups(o) && gOf(h) === gOf(a)) return;   // senza fase indicata e tra squadre dello stesso girone: è una partita del girone
      const key = [nn(h), nn(a)].sort().join('|') + '|' + (m.date || '');
      if (seen.has(key)) return; seen.add(key);
      const pz = typeof pensOf === 'function' ? pensOf(m) : null;
      out.push({ h, a, gf: +m.gf || 0, ga: +m.ga || 0, pf: pz ? pz.h : null, pa: pz ? pz.a : null, date: m.date || '' });
    });
    return out.sort((p, q) => (p.date < q.date ? -1 : p.date > q.date ? 1 : 0));
  }
  // I nodi vengono creati turno dopo turno: ogni partita dell'app si usa una sola volta, nel primo incontro tra quelle due squadre ancora senza risultato.
  let AUTO = null;
  const autoStart = o => { AUTO = { list: koApp(o), used: new Set() }; };
  function autoPick(hn, an, last) {
    if (!AUTO || !hn || !an) return null;
    const ok = (m, j) => !AUTO.used.has(j) && ((nn(m.h) === nn(hn) && nn(m.a) === nn(an)) || (nn(m.h) === nn(an) && nn(m.a) === nn(hn)));
    let i = -1; AUTO.list.forEach((m, j) => { if (ok(m, j) && (last || i < 0)) i = j; });
    if (i < 0) return null;
    AUTO.used.add(i); const m = AUTO.list[i], same = nn(m.h) === nn(hn);
    const r = { gh: same ? m.gf : m.ga, ga: same ? m.ga : m.gf, auto: true, date: m.date };
    if (m.pf != null && m.pa != null) { r.ph = same ? m.pf : m.pa; r.pa = same ? m.pa : m.pf; }
    return r;
  }
  const mkNode = (ko, key, title, H, A) => {
    const r = ko[key] || autoPick(H.n, A.n), w = winner(r), hn = H.n, an = A.n;
    return { key, title, h: hn, a: an, hl: H.l, al: A.l, r, w: w && hn && an ? (w === 'h' ? hn : an) : null, l: w && hn && an ? (w === 'h' ? an : hn) : null };
  };

  // Andata e ritorno (Memorial: semifinali). ko[key+':a'] = andata, ko[key+':r'] = ritorno; ko[key] è un vecchio risultato unico, usato come andata.
  // Passa chi segna di più nella somma dei gol; in parità decidono i rigori del ritorno.
  const mkNode2 = (ko, key, title, H, A) => {
    const hn = H.n, an = A.n, ma = ko[key + ':a'] || ko[key];
    const ra = ma ? { gh: ma.gh, ga: ma.ga } : autoPick(hn, an), rr = ko[key + ':r'] || autoPick(hn, an, !!ma);
    let r = null;
    if (ra) {
      r = { gh: ra.gh + (rr ? rr.gh : 0), ga: ra.ga + (rr ? rr.ga : 0), legs: [ra, rr || null], auto: !!(ra.auto && (!rr || rr.auto)), date: (rr || ra).date };
      if (rr && r.gh === r.ga && rr.ph != null && rr.pa != null) { r.ph = rr.ph; r.pa = rr.pa; }
    }
    const w = r && r.legs[1] ? winner(r) : null;
    return { key, title, two: true, h: hn, a: an, hl: H.l, al: A.l, r, w: w && hn && an ? (w === 'h' ? hn : an) : null, l: w && hn && an ? (w === 'h' ? an : hn) : null };
  };
  // per la diretta (rigori.js): le fasi che in questo torneo si giocano con andata e ritorno
  window.trLegsKo = name => { const o = tourList().find(x => norm(x.name) === norm(name)); return o && fmtOf(o) === 'memorial' ? ['F2'] : []; };

  // Memorial: tabellone fisso con le quattro categorie
  function bracketMemorial(o) {
    const N = {}, ko = o.ko || {}; autoStart(o);
    const mk = (key, title, H, A) => { N[key] = mkNode(ko, key, title, H, A); };
    const ref = (key, side) => { const x = N[key]; return { n: x ? x[side] : null, l: (side === 'w' ? 'Vincente ' : 'Perdente ') + (x ? x.title : '') }; };
    [['OGS', OT, 'Ottavo Gold-Silver'], ['OBC', OB, 'Ottavo Bronze-Copper']].forEach(([p, defs, tt]) =>
      defs.forEach((d, i) => mk(p + (i + 1), (i + 1) + '° ' + tt, slot(o, d[0], d[1]), slot(o, d[2], d[3]))));
    const src = { GOLD: ['OGS', 'w'], SILVER: ['OGS', 'l'], BRONZE: ['OBC', 'w'], COPPER: ['OBC', 'l'] };
    CATS.forEach(([c, nm]) => {
      const [p, side] = src[c];
      QP.forEach(([x, y], j) => mk('Q' + c + (j + 1), 'Quarto ' + (j + 1) + ' ' + nm, ref(p + x, side), ref(p + y, side)));
      [['off', 'w', 'Play Off'], ['out', 'l', 'Play Out']].forEach(([k, sd, lab]) => {
        // semifinali: andata e ritorno
        N['S' + c + k + '1'] = mkNode2(ko, 'S' + c + k + '1', 'Semifinale 1 ' + lab + ' ' + nm, ref('Q' + c + '1', sd), ref('Q' + c + '4', sd));
        N['S' + c + k + '2'] = mkNode2(ko, 'S' + c + k + '2', 'Semifinale 2 ' + lab + ' ' + nm, ref('Q' + c + '2', sd), ref('Q' + c + '3', sd));
        mk('F' + c + k, 'Finale ' + lab + ' ' + nm, ref('S' + c + k + '1', 'w'), ref('S' + c + k + '2', 'w'));
      });
    });
    return N;
  }
  // Fase finale generica a eliminazione diretta: teste di serie (prima i primi di ogni girone, poi i secondi…), bye alle teste di serie più alte
  function bracketGeneric(o) {
    const ko = o.ko || {}, ov = o.ov || {}, N = {}, rounds = []; autoStart(o);
    let seeds = [];
    if (fmtOf(o) === 'ko') seeds = (o.teams || []).map((n, i) => ({ n, l: (i + 1) + '° testa di serie' }));
    else for (let pos = 1; pos <= qOf(o); pos++) GLn(o).forEach(g => seeds.push(slot(o, pos, g)));
    const S0 = seeds.length; if (S0 < 2) return { N, rounds, seeds: S0 };
    let size = 2; while (size < S0) size *= 2;
    let ord = [1]; while (ord.length < size) { const m = ord.length * 2; ord = ord.flatMap(x => [x, m + 1 - x]); }
    const R = Math.log2(size), rt = r => r === R ? 'Finale' : r === R - 1 ? 'Semifinali' : r === R - 2 ? 'Quarti di finale' : r === R - 3 ? 'Ottavi di finale' : 'Turno ' + r;
    for (let r = 1; r <= R; r++) {
      const keys = [], cnt = size / Math.pow(2, r);
      for (let j = 0; j < cnt; j++) {
        const key = 'K' + r + '-' + j; let H, A, bye = false;
        if (r === 1) {
          const sh = ord[2 * j], sa = ord[2 * j + 1];
          const side = (s, f) => { const o2 = ov[key + ':' + f]; const sd = s <= S0 ? seeds[s - 1] : null; if (o2) return { n: o2, l: o2 }; return sd ? sd : { n: null, l: 'Passa il turno', bye: true }; };
          H = side(sh, 'h'); A = side(sa, 'a');
          bye = !!(H.bye || A.bye);
        } else {
          const p = x => N[x];
          const ph = p('K' + (r - 1) + '-' + (2 * j)), pa = p('K' + (r - 1) + '-' + (2 * j + 1));
          H = { n: ph ? ph.w : null, l: 'Vincente ' + (ph ? ph.title : '') }; A = { n: pa ? pa.w : null, l: 'Vincente ' + (pa ? pa.title : '') };
        }
        const title = r === R ? 'Finale' : rt(r) + ' · partita ' + (j + 1);
        const nd = mkNode(ko, key, title, H, A);
        if (bye) { nd.bye = true; nd.w = H.bye ? A.n : H.n; nd.h = H.bye ? null : H.n; nd.a = A.bye ? null : A.n; nd.hl = H.bye ? 'Passa il turno' : H.l; nd.al = A.bye ? 'Passa il turno' : A.l; nd.r = null; }
        N[key] = nd; keys.push(key);
      }
      rounds.push({ title: rt(r), keys, first: r === 1 });
    }
    return { N, rounds, seeds: S0 };
  }

  // ---------- azioni ----------
  window.trNames = () => tourList().map(o => o.name);
  // fasi a gironi di un torneo (per la scheda della partita): nomi delle fasi, vuoto se il torneo ne ha una sola
  window.trPhases = name => { const o = tourList().find(x => norm(x.name) === norm(name)); return o && multiPh(o) ? Array.from({ length: nfOf(o) }, (_, i) => phName(i, o)) : []; };
  window.trDn = k => { st().dn = k === 'all' ? 'all' : +k; R(); };
  window.trGo = (v, g) => { const s = st(); if (v) s.v = v; if (g) s.g = g; R(); };
  // La scheda Torneo si apre direttamente sul torneo in corso: nella fase finale sul tabellone della propria categoria, nei gironi sul proprio girone
  function trAuto() {
    const items = tourList().map(homeItem).filter(Boolean);
    if (items.length) {
      const it = items[0];
      if (it.ph === 'b') return { id: it.o.id, v: 'b', c: fmtOf(it.o) === 'memorial' ? (it.last ? myCat(it.last) || 'OT' : 'OT') : null, sx: {} };
      return { id: it.o.id, v: 'g', g: it.g };
    }
    const l = tourList();
    if (l.length === 1) { const o = l[0], c = phView(o); return { id: o.id, v: hasKo(o) && !c.__nx && !(hasGroups(c) && GLn(c).some(g => !gdone(c, g))) ? 'b' : 'g' }; }
    return null;
  }
  window.trOpen = () => { S.tab = 'trn'; S.tr = { v: 'g', id: null }; try { const a = trAuto(); if (a) Object.assign(S.tr, a); } catch (e) {} R(); };
  window.trBack = () => { S.tab = 'home'; R(); };
  window.trList = () => { const s = st(); s.id = null; s.v = 'g'; s.ph = null; s.imp = ''; R(); };
  window.trPick = id => { const s = st(), o = tourList().find(q => q.id === id); if (!o) return; if (o.sh) shLoad(o.sh, true); s.id = id; s.v = hasGroups(o) ? 'g' : 'b'; s.g = null; s.ph = null; s.nx = null; s.imp = ''; s.sz = 0; R(); };
  window.trPh = i => { const s = st(); s.ph = +i; s.g = null; s.gd = null; s.dn = null; s.nx = null; s.pv = null; s.imp = ''; if (s.v === 'b') s.v = 'g'; R(); };
  window.trNew = () => { const s = st(); s.v = 'new'; s.id = null; s.sw = s.sw || swDef(); R(); };
  const swDef = () => ({ fm: 'league', name: '', ng: 2, legs: 1, q: 0, nf: 1, tg: {}, list: '', size: teamSize(team()), half: '' });
  const sw = () => { const s = st(); return s.sw || (s.sw = swDef()); };
  window.trSwFm = fm => { const w = sw(); w.fm = fm; if (fm === 'memorial') { w.ng = 4; w.legs = 1; w.size = 5; } R(); };
  window.trSwSz = n => { const w = sw(); w.size = sizeOk(n) || 5; R(); };
  window.trSwR = (f, v) => { const w = sw(); w[f] = f === 'ng' ? Math.min(8, Math.max(2, +v || 2)) : f === 'nf' ? Math.min(4, Math.max(1, +v || 1)) : (+v || 0); R(); };
  window.trSw = (f, v) => { sw()[f] = v; };
  window.trSwG = (g, v) => { sw().tg[g] = v; };
  window.trPreset = () => { const w = sw(); w.fm = 'memorial'; w.ng = 4; w.legs = 1; w.name = PRESET.name; GL(PRESET).forEach(g => { w.tg[g] = PRESET.groups[g].join('\n'); }); R(); };
  window.trCreate = () => {
    const w = sw(), name = (w.name || '').trim();
    if (!name) return toast('Scrivi il nome del torneo.');
    const o = { id: newId(), v: 2, fmt: w.fm === 'memorial' ? 'memorial' : w.fm === 'ko' ? 'ko' : 'groups', name, mine: '', legs: 1, q: 0, groups: {}, res: [], ko: {}, force: {}, ov: {}, size: sizeOk(w.size) || teamSize(team()) };
    { const h = num(w.half); if (h) o.half = Math.min(h, 60); }
    if (w.fm === 'ko') {
      o.teams = lines(w.list); if (o.teams.length < 2) return toast('Inserisci almeno 2 squadre, una per riga (la prima è la testa di serie n. 1).');
    } else {
      const ng = w.fm === 'league' ? 1 : w.fm === 'memorial' ? 4 : Math.min(8, Math.max(2, +w.ng || 2));
      for (let i = 0; i < ng; i++) { const g = LET[i], l = lines(w.tg[g]); if (l.length < 2) return toast('Il girone ' + g + ' deve avere almeno 2 squadre (una per riga).'); o.groups[g] = l; }
      if (w.fm !== 'memorial') {
        o.legs = +w.legs === 2 ? 2 : 1;
        const minSize = Math.min(...GL(o).map(g => o.groups[g].length));
        o.q = Math.min(Math.max(0, +w.q || 0), minSize);
        const nf = Math.min(4, Math.max(1, +w.nf || 1)); if (nf > 1) o.nf = nf;
        if (nf === 1 && o.q > 0 && o.q * ng < 2) return toast('Per la fase finale servono almeno 2 squadre qualificate in tutto.');
        if (nf > 1 && o.q > 0 && o.q * ng < 4) return toast('Per la 2ª fase servono almeno 4 squadre qualificate in tutto (oppure 0 = passano tutte).');
      }
    }
    const all = allTeams(o).map(norm);
    if (new Set(all).size !== all.length) return toast('Ci sono due squadre con lo stesso nome.');
    const s = st(); s.id = o.id; s.v = hasGroups(o) ? 'g' : 'b'; s.g = null; s.ph = null; s.sw = null;
    save(o);
    toast('Torneo creato', true);
  };
  window.trMine = n => {
    const o = T(); if (!o) return;
    if (o.sh) return shJoin(o.sh, n, 'Squadra collegata');   // torneo condiviso: la propria squadra è un collegamento nel database comune
    const c = clone(o); c.mine = n; save(c);
  };
  // ---------- condividere, cercare, entrare, uscire ----------
  function shJoin(code, name, msg, after) {
    const t = team(); if (!t) return;
    rpc('stour_join', { p_id: code, p_tid: t.id, p_name: name || '' }).then(r => {
      if (r.error) return toast('Non riuscito: ' + rpcErr(r.error));
      if (after) after();
      toast(msg, true); shLoad(code, true);
    });
  }
  // condivide il torneo nel database comune (al posto dei dati nella squadra resta il collegamento con il codice)
  function shareNow(o, t, quiet) {
    const all = allTeams(o), mine = o.mine || all.find(n => nn(n) === nn(t.name)) || '';
    const data = clone(o); ['id', 'mine'].forEach(k => delete data[k]); data.links = mine ? { [mine]: t.id } : {};
    return rpc('stour_share', { p_tid: t.id, p_data: data }).then(r => {
      if (r.error || !r.data) { if (!quiet) toast('Non riuscito: ' + rpcErr(r.error)); return; }
      const code = String(r.data);
      SH[code] = { data, teams: [{ id: t.id, name: t.name, logo: t.logo }], matches: [], at: 0 };
      t.tourns = Object.assign({}, t.tourns, { [o.id]: { sh: code, name: o.name, size: o.size, half: o.half } });
      Promise.resolve(S.db.doc('teams/' + t.id).update({ tourns: t.tourns })).catch(e => toast('Salvataggio non riuscito: ' + ((e && e.message) || 'errore')));
      shLoad(code, true); if (!quiet) toast('Torneo condiviso. Codice: ' + code, true); R();
    }, () => {});
  }
  window.trShare = () => {
    const o = Tr(), t = team(); if (!o || !t || o.sh || o.id === 'legacy') return;
    shareNow(o, t, false);
  };
  // Amministratore: collega a mano un nome del torneo condiviso a una squadra registrata (quando il nome è diverso).
  // I nomi uguali li collega da solo il database, che mette anche il torneo nella sua scheda e crea le partite dai risultati a mano.
  let ADMT = null;
  const admTeams = () => { if (ADMT === null) { ADMT = []; rpc('fan_teams', {}).then(r => { ADMT = Array.isArray(r.data) ? r.data.filter(x => x && x.id && x.name) : []; R(); }); } return ADMT; };
  window.trAdmLink = (code, i) => {
    const o = Tr(); if (!o || o.sh !== code) return;
    const name = (document.getElementById('tr-al' + i) || {}).dataset.n, tid = val('tr-al' + i);
    if (!name || !tid) return toast('Scegli la squadra registrata.');
    linkOne(o, name, tid, false);
  };
  // il resto (torneo nella sua scheda, partite dai risultati a mano) lo fa il database: stour_sync in tornei-condivisi.sql
  async function linkOne(o, name, tid, quiet) {
    const call = (f, a) => (S.adm ? S.adm.rpc.call(sb, f, a) : rpc(f, a));
    const r = await call('stour_join', { p_id: o.sh, p_tid: tid, p_name: name });
    if (r.error) { if (!quiet) toast('Non riuscito: ' + rpcErr(r.error)); return; }
    if (!quiet) toast('«' + name + '» collegata', true);
    shLoad(o.sh, true);
  }
  function admLinkCard(o) {
    if (!S.isAdmin || !o.sh || X()) return '';
    const c = SH[o.sh] || {}, links = (c.data && c.data.links) || {}, names = allTeams(o).filter(n => !links[n]), reg = admTeams();
    if (!names.length) return '';
    const opts = n => '<option value="">Squadra registrata…</option>' + reg.map(t => '<option value="' + E(t.id) + '"' + (nn(t.name) === nn(n) ? ' selected' : '') + '>' + E(t.name) + '</option>').join('');
    return '<div class="card"><b>Collega le squadre registrate (amministratore)</b><p class="mu" style="white-space:normal">Collega un nome del torneo alla sua squadra registrata: il torneo compare nella sua scheda Torneo, le sue partite entrano da sole e i risultati scritti a mano vanno nella sua Home.</p>' +
      names.map((n, i) => '<div class="row" style="align-items:center;margin-top:8px"><span style="flex:1;min-width:0"><b>' + E(n) + '</b></span><select id="tr-al' + i + '" data-n="' + E(n) + '" style="flex:1.4">' + opts(n) + '</select><button class="s" onclick="trAdmLink(\'' + E(o.sh) + '\',' + i + ')">Collega</button></div>').join('') + '</div>';
  }
  // Ogni torneo è condiviso da solo (Manu, 17 dic 2026): chi ha i poteri apre la scheda Torneo e quelli non ancora condivisi
  // passano nel database comune. Un tentativo per torneo a sessione; se la funzione nel database manca, resta com'è.
  const AUTOSH = new Set();
  function autoShare(list) {
    const t = team(); if (!t || X()) return;
    list.forEach(o => {
      if (o.sh || o.id === 'legacy' || AUTOSH.has(o.id)) return;
      AUTOSH.add(o.id); shareNow(o, t, true);
    });
  }
  // elenco dei tornei già creati: appare subito (tutti) e si filtra mentre si scrive, così non se ne crea uno doppio
  let FT = null;
  window.trFind = live => {
    const q = val('tr-fq'), s = st();
    clearTimeout(FT);
    FT = setTimeout(() => {
      if (!live) { s.fnd = Object.assign({}, s.fnd, { busy: !(s.fnd && s.fnd.list), q }); R(); }
      rpc('stour_find', { p_q: q }).then(r => {
        if (val('tr-fq') !== q && document.getElementById('tr-fq')) return;   // nel frattempo ha scritto altro
        s.fnd = r.error ? { q, err: rpcErr(r.error) } : { q, list: r.data || [] };
        if (live) { const el = document.getElementById('tr-fl'); if (el) { el.outerHTML = findList(s.fnd); return; } }
        R();
      });
    }, live ? 300 : 0);
  };
  window.trJoinPick = id => { const s = st(); s.jn = (s.fnd && (s.fnd.list || []).find(x => x.id === id)) || null; R(); };
  window.trJoin = () => {
    const s = st(), j = s.jn, t = team(); if (!j || !t) return;
    if ((t.tourns && Object.values(t.tourns).some(x => x && x.sh === j.id))) return toast('La tua squadra è già in questo torneo.');
    const name = val('tr-jn'), id = newId();
    shJoin(j.id, name, 'Sei entrato nel torneo', () => {
      t.tourns = Object.assign({}, t.tourns, { [id]: { sh: j.id, name: j.name } });
      Promise.resolve(S.db.doc('teams/' + t.id).update({ tourns: t.tourns })).catch(() => {});
      s.jn = null; s.fnd = null; s.id = id; s.v = 'g'; s.ph = null;
    });
  };
  function joinCard() {
    const s = st(), f = s.fnd, j = s.jn, t = team() || {};
    if (j) {
      const names = Object.values(j.groups || {}).flat(), links = j.links || {};
      const guess = names.find(n => nn(n) === nn(t.name)) || names.find(n => nn(t.name).length >= 4 && (nn(n).includes(nn(t.name)) || nn(t.name).includes(nn(n)))) || '';
      return '<div class="card"><h3>Entra in «' + E(j.name) + '»</h3><label for="tr-jn">Qual è la tua squadra nel torneo?</label><select id="tr-jn"><option value="">Non c’è ancora / scelgo dopo</option>' +
        names.map(n => links[n] ? '<option disabled>' + E(n) + ' · già collegata</option>' : '<option' + (n === guess ? ' selected' : '') + '>' + E(n) + '</option>').join('') + '</select>' +
        '<p class="mu" style="white-space:normal">La squadra scelta viene collegata alla tua: le tue partite registrate con il nome «' + E(j.name) + '» entreranno da sole nelle classifiche di tutti.</p>' +
        '<p style="margin:10px 0 0"><button class="p" onclick="trJoin()">Entra nel torneo</button> <button class="s" onclick="trJoinPick(\'\')">Indietro</button></p></div>';
    }
    if (!f) { s.fnd = { busy: true, q: '' }; setTimeout(() => window.trFind(true), 0); }
    return '<div class="card"><h3>Entra in un torneo già creato</h3><p class="mu" style="white-space:normal">Prima di crearne uno nuovo controlla qui: forse un’altra squadra l’ha già creato. Toccalo per entrare.</p>' +
      '<input id="tr-fq" maxlength="80" placeholder="Cerca per nome o codice" value="' + E((f && f.q) || '') + '" oninput="trFind(true)">' + findList(s.fnd) + '</div>';
  }
  function findList(f) {
    return '<div id="tr-fl" style="max-height:340px;overflow-y:auto;margin-top:8px">' +
      (f ? (f.busy ? '<p class="mu">Carico i tornei…</p>' : f.err ? '<p style="color:var(--dg);white-space:normal">' + E(f.err) + '</p>' : !f.list.length ? '<p class="mu">' + (f.q ? 'Nessun torneo con questo nome.' : 'Nessun torneo creato finora.') + '</p>' :
        f.list.map(x => '<div class="trk" style="display:flex;align-items:center;gap:10px"><span style="flex:1;min-width:0"><b>' + E(x.name) + '</b><br><span class="mu">' + x.nteams + (x.nteams === 1 ? ' squadra iscritta' : ' squadre iscritte') + '</span></span><button class="s" onclick="trJoinPick(\'' + E(x.id) + '\')">Entra</button></div>').join('')) : '') + '</div>';
  }
  function shareCard(o) {
    if (o.id === 'legacy' || X()) return '';
    if (!o.sh) return '<div class="card"><b>Condividi con le altre squadre</b><p class="mu" style="white-space:normal">Le altre squadre iscritte all’app potranno entrare in questo torneo, vederlo e aggiornarlo. Chi c’è già scritto a mano viene collegato alla sua squadra registrata, e le sue partite entrano da sole nelle classifiche.</p><p style="margin:0"><button class="s" onclick="trShare()">' + ic('plus') + ' Condividi il torneo</button></p></div>';
    const c = SH[o.sh] || {}, lk = shLinked(o), reg = Object.keys((c.data && c.data.links) || {});
    return '<div class="card"><b>Torneo condiviso</b><p class="mu" style="white-space:normal">Codice da mandare alle altre squadre: <b style="font-size:17px;letter-spacing:.08em;color:var(--tx)">' + E(o.sh) + '</b>. Lo trovano anche cercando il nome in «Nuovo torneo».</p>' +
      '<p class="mu" style="white-space:normal;margin-bottom:0">Squadre registrate collegate (' + reg.length + '): ' + (reg.length ? reg.map(n => E(n) + (lk[norm(n)] && lk[norm(n)].name && nn(lk[norm(n)].name) !== nn(n) ? ' (' + E(lk[norm(n)].name) + ')' : '')).join(', ') : 'nessuna') + '.</p></div>';
  }
  // bozza del modulo in fondo: come per la giornata, quello che è scritto resta se l'app si ridisegna
  const FF = { h: 'tr-h', a: 'tr-a', gh: 'tr-gh', ga: 'tr-ga', dn: 'tr-dn', date: 'tr-dt', time: 'tr-tm' };
  window.trFormIn = g => { const o = T(), v = {}; if (!o) return; Object.keys(FF).forEach(k => { v[k] = val(FF[k]); }); st().fd = { k: dayKey(o, g) + '|' + val('tr-ed'), v }; };
  window.trAddRes = () => {
    blurIn('tr-form');
    const o = clone(T()), h = val('tr-h'), a = val('tr-a'), gh = num(val('tr-gh')), ga = num(val('tr-ga'));
    if (!h || !a || h === a) return toast('Scegli due squadre diverse.');
    const date = val('tr-dt') || '', time = val('tr-tm') || '', dn0 = num(val('tr-dn'));
    if (gh == null && ga == null && val('tr-ed') === '') {   // senza gol: partita ancora da giocare
      const k0 = pairKey(o, { h, a }), it = { h, a }; if (dn0) it.dn = dn0; if (date) it.date = date; if (time) it.time = time;
      o.cal = (o.cal || []).filter(r => pairKey(o, r) !== k0); o.cal.push(it);
      save(o); return toast('Partita da giocare salvata: la trovi in «Prossime partite».', true);
    }
    if (gh == null || ga == null) return toast('Inserisci i gol di entrambe le squadre (o lasciali vuoti per una partita da giocare).');
    const ei = val('tr-ed') === '' ? -1 : +val('tr-ed');
    o.res = o.res || [];
    if (ei >= 0 && o.res[ei]) o.res.splice(ei, 1);   // modifica: tolgo il risultato originale (anche se sono cambiate le squadre)
    const k = pairKey(o, { h, a });
    o.res = o.res.filter(r => pairKey(o, r) !== k);
    const dn = dn0; const item = { h, a, gh, ga }; if (dn) item.dn = dn; if (date) item.date = date; if (time) item.time = time;
    o.res.push(item);
    o.cal = (o.cal || []).filter(r => pairKey(o, r) !== k);
    save(o);
  };
  // ---------- giornata intera: tutte le partite di una giornata del girone in un'unica schermata ----------
  // Accoppiamenti proposti con il calendario all'italiana (metodo del cerchio); ogni riga si può cambiare se il calendario vero è diverso.
  function rrDays(names, legs) {
    const t = names.slice(); if (t.length % 2) t.push(null);
    const n = t.length, days = [];
    for (let d = 0; d < n - 1; d++) {
      const day = [];
      for (let i = 0; i < n / 2; i++) { const h = t[i], a = t[n - 1 - i]; if (h && a) day.push(d % 2 && i === 0 ? [a, h] : [h, a]); }
      days.push(day); t.splice(1, 0, t.pop());
    }
    return legs === 2 ? days.concat(days.map(d => d.map(([h, a]) => [a, h]))) : days;
  }
  const nDays = (o, g) => rrDays(o.groups[g], legsOf(o)).length;
  // giornata da proporre: la prima che non ha ancora tutte le partite inserite
  function nextDay(o, g) {
    const names = o.groups[g], per = Math.floor(names.length / 2), inG = n => names.some(x => norm(x) === norm(n)), cnt = {};
    (o.res || []).forEach(r => { if (r.dn && inG(r.h) && inG(r.a)) cnt[r.dn] = (cnt[r.dn] || 0) + 1; });
    for (let d = 1; d <= nDays(o, g); d++) if ((cnt[d] || 0) < per) return d;
    return nDays(o, g);
  }
  function dayRows(o, g, dn) {
    const names = o.groups[g], per = Math.floor(names.length / 2), inG = n => names.some(x => norm(x) === norm(n));
    const rows = (o.res || []).map((r, i) => ({ r, i })).filter(x => x.r.dn === dn && inG(x.r.h) && inG(x.r.a)).map(x => ({ h: x.r.h, a: x.r.a, gh: x.r.gh, ga: x.r.ga, date: x.r.date, time: x.r.time, ok: pairKey(o, x.r) }));
    calOf(o, g).filter(r => r.dn === dn).forEach(r => { if (rows.length < per && !rows.some(x => [x.h, x.a].some(n => norm(n) === norm(r.h) || norm(n) === norm(r.a)))) rows.push({ h: r.h, a: r.a, date: r.date, time: r.time, cal: 1 }); });
    const used = new Set(rows.flatMap(x => [norm(x.h), norm(x.a)])), played = new Set(gres(o, g).map(r => pairKey(o, r)));
    (rrDays(names, legsOf(o))[dn - 1] || []).forEach(([h, a]) => {
      if (rows.length >= per || used.has(norm(h)) || used.has(norm(a)) || played.has(pairKey(o, { h, a }))) return;
      rows.push({ h, a }); used.add(norm(h)); used.add(norm(a));
    });
    while (rows.length < per) rows.push({});
    return rows;
  }
  // Bozza della giornata (s.dd): quello che si sta scrivendo e non è ancora salvato. L'app si ridisegna da sola quando arrivano dati nuovi
  // e senza bozza i gol già scritti sparirebbero prima di premere Salva.
  const dayKey = (o, g) => [S.tid, o.id, o.__ph || 0, g].join('|');
  const dayRead = () => [...document.querySelectorAll('#tr-day .trd')].map(el => {
    const f = c => el.querySelector(c).value;
    return { h: f('.trd-h'), a: f('.trd-a'), gh: f('.trd-gh'), ga: f('.trd-ga'), date: f('.trd-dt'), time: f('.trd-tm'), ok: el.dataset.ok || '', cal: el.dataset.cal || '' };
  });
  window.trDayIn = (g, dn) => { const o = T(); if (o) st().dd = { k: dayKey(o, g), dn: +dn, rows: dayRead() }; };
  function dayCard(o, g, multi) {
    const s = st(), names = o.groups[g], tot = nDays(o, g), dd = s.dd && s.dd.k === dayKey(o, g) ? s.dd : null;
    const dn = s.gd && s.gd.g === g && s.gd.dn >= 1 && s.gd.dn <= tot ? s.gd.dn : dd && dd.dn <= tot ? dd.dn : nextDay(o, g);
    const rows = dd && dd.dn === dn ? dd.rows : dayRows(o, g, dn), opts = cur => '<option value="">–</option>' + names.map(n => '<option' + (cur && norm(cur) === norm(n) ? ' selected' : '') + '>' + E(n) + '</option>').join('');
    const nav = (d, lab, dis) => '<button class="s" style="min-width:44px" aria-label="' + lab + '"' + (dis ? ' disabled' : '') + ' onclick="trGd(\'' + g + '\',' + d + ')">' + (d < dn ? '‹' : '›') + '</button>';
    return '<div class="card" id="tr-day" oninput="trDayIn(\'' + g + '\',' + dn + ')"><div style="display:flex;align-items:center;gap:8px"><h3 style="flex:1;margin:0">Giornata ' + dn + (multi ? ' · ' + E(gL(o, g)) : '') + '</h3>' + nav(dn - 1, 'Giornata precedente', dn <= 1) + nav(dn + 1, 'Giornata successiva', dn >= tot) + '</div>' +
      '<p class="mu" style="white-space:normal;margin:6px 0 8px">Scrivi i gol delle partite giocate. Per quelle ancora da giocare lascia vuoti i gol e metti giorno e ora: le vedi in «Prossime partite». Se una partita è diversa dal calendario, cambia le squadre della riga.</p>' +
      rows.map((r, i) => '<div class="trd" data-ok="' + E(r.ok || '') + '" data-cal="' + (r.cal ? 1 : '') + '"><select aria-label="Casa, partita ' + (i + 1) + '" class="trd-h">' + opts(r.h) + '</select>' +
        '<input aria-label="Gol casa" class="trd-gh" type="number" min="0" max="99" inputmode="numeric" value="' + (r.gh != null ? E(r.gh) : '') + '">' +
        '<select aria-label="Ospite, partita ' + (i + 1) + '" class="trd-a">' + opts(r.a) + '</select>' +
        '<input aria-label="Gol ospite" class="trd-ga" type="number" min="0" max="99" inputmode="numeric" value="' + (r.ga != null ? E(r.ga) : '') + '">' +
        '<div class="trd-w"><input aria-label="Giorno, partita ' + (i + 1) + '" class="trd-dt" type="date" value="' + E(r.date || '') + '"><input aria-label="Ora, partita ' + (i + 1) + '" class="trd-tm" type="time" value="' + E(r.time || '') + '"></div></div>').join('') +
      '<p style="margin:12px 0 0"><button class="p" onclick="trSaveDay(\'' + g + '\',' + dn + ')">Salva la giornata ' + dn + '</button></p></div>';
  }
  // sull'iPhone toccare un tasto non toglie il cursore dal campo, e il campo con il cursore non viene aggiornato dal ridisegno
  const blurIn = id => { const a = document.activeElement, c = document.getElementById(id); if (a && c && c.contains(a)) a.blur(); };
  window.trGd = (g, dn) => { st().gd = { g, dn: +dn }; R(); };
  window.trSaveDay = (g, dn) => {
    const cur = T(); if (!cur) return;
    blurIn('tr-day');
    const draft = { k: dayKey(cur, g), dn: +dn, rows: dayRead() };
    const o = clone(cur), rows = [...document.querySelectorAll('#tr-day .trd')], add = [], drop = new Set(), seen = new Set(), sch = [];
    const names = o.groups[g] || [], inG = n => names.some(x => norm(x) === norm(n));
    for (const el of rows) {
      const h = el.querySelector('.trd-h').value, a = el.querySelector('.trd-a').value, gh = num(el.querySelector('.trd-gh').value), ga = num(el.querySelector('.trd-ga').value);
      const date = el.querySelector('.trd-dt').value || '', time = el.querySelector('.trd-tm').value || '';
      if (el.dataset.ok) drop.add(el.dataset.ok);    // risultato già salvato in questa riga: si riscrive (o si cancella se i gol sono vuoti)
      if (gh == null && ga == null) {               // da giocare: si tiene se ha giorno/ora o se era già in calendario
        if (!h || !a || !(date || time || el.dataset.cal)) continue;
        if (norm(h) === norm(a)) return toast('In ogni partita servono due squadre diverse.');
        if (seen.has(norm(h)) || seen.has(norm(a))) return toast('Una squadra compare in due partite della stessa giornata.');
        seen.add(norm(h)); seen.add(norm(a)); const it = { h, a, dn: +dn }; if (date) it.date = date; if (time) it.time = time; sch.push(it);
        continue;
      }
      if (gh == null || ga == null) return toast('Manca un punteggio: scrivi i gol di entrambe le squadre, o lasciali vuoti tutti e due.');
      if (!h || !a || norm(h) === norm(a)) return toast('In ogni partita con i gol servono due squadre diverse.');
      if (seen.has(norm(h)) || seen.has(norm(a))) return toast('Una squadra compare in due partite della stessa giornata.');
      seen.add(norm(h)); seen.add(norm(a)); const it = { h, a, gh, ga, dn: +dn }; if (date) it.date = date; if (time) it.time = time; add.push(it);
    }
    o.res = (o.res || []).filter(r => !drop.has(pairKey(o, r)) && !add.some(x => pairKey(o, x) === pairKey(o, r)));
    o.res.push(...add);
    const both = add.concat(sch);
    o.cal = (o.cal || []).filter(r => !(r.dn === +dn && inG(r.h) && inG(r.a)) && !both.some(x => pairKey(o, x) === pairKey(o, r)));
    o.cal.push(...sch);
    const s = st(); s.gd = add.length >= Math.floor(o.groups[g].length / 2) ? null : { g, dn: +dn };   // giornata completa: si passa alla prossima da inserire
    const parts = []; if (add.length) parts.push(add.length + (add.length === 1 ? ' risultato' : ' risultati')); if (sch.length) parts.push(sch.length + (sch.length === 1 ? ' partita da giocare' : ' partite da giocare'));
    save(o).then(ok => {
      if (ok) return toast('Giornata ' + dn + ' salvata' + (parts.length ? ': ' + parts.join(' e ') + '.' : '.'), true);
      if (!s.dd) { s.dd = draft; s.gd = { g, dn: +dn }; R(); }   // non salvata: i gol scritti tornano al loro posto, basta riprovare
    });
  };

  // ---------- risultati incollati come testo (da WhatsApp, dal sito, da un foglio…) ----------
  // Una partita per riga, per esempio «Grossiani 3-10 Hertha» oppure «Grossiani - Hertha 3-10». Una riga «Giornata 2» vale per le righe sotto.
  // I nomi possono essere abbreviati, purché si capisca di quale squadra si tratta.
  function teamFinder(o) {
    const names = allTeams(o), keys = names.map(n => [n, nn(n)]);
    return s => {
      const k = nn(String(s || '').replace(/\(.*?\)/g, '')); if (k.length < 2) return null;
      const ex = keys.filter(x => x[1] === k); if (ex.length === 1) return ex[0][0];
      const part = keys.filter(x => k.length >= 3 && (x[1].includes(k) || k.includes(x[1]))); return part.length === 1 ? part[0][0] : null;
    };
  }
  // giorno e ora scritti nella riga («sab 28/12 ore 21:00», «28 dicembre 20.30»): li tolgo dal testo e li restituisco a parte
  const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
  function whenTxt(line) {
    let time = '', date = '', t = line;
    t = t.replace(/(?:\b(ore|h|alle)\s*)?\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/gi, (all, pre, h, m) => {
      if (time || !(pre || (['00', '15', '30', '45'].includes(m) && +h >= 8))) return all;
      time = String(h).padStart(2, '0') + ':' + m; return ' ';
    });
    if (!time) t = t.replace(/\b(?:ore|h)\s*([01]?\d|2[0-3])\b(?![:.\-–]\d)/i, (all, h) => { time = String(h).padStart(2, '0') + ':00'; return ' '; });
    const mk = (d, mo, y) => {
      if (!(d >= 1 && d <= 31 && mo >= 1 && mo <= 12)) return '';
      const now = new Date(); let yy = y ? (+y < 100 ? 2000 + +y : +y) : now.getFullYear();
      if (!y) { const c = new Date(yy, mo - 1, d); if (c - now < -180 * 864e5) yy++; else if (c - now > 180 * 864e5) yy--; }
      return yy + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0');
    };
    t = t.replace(/\b(\d{1,2})[\/.](\d{1,2})(?:[\/.](\d{2}|\d{4}))?\b/, (all, d, mo, y) => { const x = mk(+d, +mo, y); if (!x) return all; date = x; return ' '; });
    if (!date) t = t.replace(/\b(\d{1,2})\s+(gen|feb|mar|apr|mag|giu|lug|ago|set|ott|nov|dic)[a-zì]*\.?(?:\s+(\d{4}))?\b/i, (all, d, mo, y) => { const x = mk(+d, MESI.indexOf(mo.toLowerCase()) + 1, y); if (!x) return all; date = x; return ' '; });
    if (date || time) t = t.replace(/(^|\s)(lun|mar|mer|gio|ven|sab|dom|luned[iì]|marted[iì]|mercoled[iì]|gioved[iì]|venerd[iì]|sabato|domenica)\.?(?=\s|$|,)/gi, ' ').replace(/\b(ore|alle|h)\b/gi, ' ');
    return { date, time, t: t.replace(/\s*[,|·]\s*/g, ' ').replace(/\s{2,}/g, ' ').replace(/^[\s\-–—:]+|[\s\-–—:]+$/g, '').trim() };
  }
  function parseTxt(o, txt) {
    const find = teamFinder(o), gOf = n => GL(o).find(g => o.groups[g].some(y => norm(y) === norm(n))), out = [], bad = [];
    let dn = 0, dd = '';
    lines(txt).forEach(line0 => {
      const raw = line0.replace(/^[\s•*·▪►✅⚽️📅🕘\-–—]+/u, '').replace(/[*_]/g, '').trim();
      const w = whenTxt(raw), line = w.t;
      const dm = /^(?:(\d{1,2})\s*[ªa°^]?\s*giornata|giornata\s*(?:n\.?\s*)?(\d{1,2}))\b/i.exec(line);
      if (dm && !/\d\s*[-–—:]\s*\d.*\D/.test(line.slice(dm[0].length).replace(/^\D*$/, ''))) { dn = +(dm[1] || dm[2]); dd = w.date || ''; return; }
      if (w.date && !/[a-z]{2}/i.test(line)) { dd = w.date; return; }    // riga con solo il giorno: vale per le partite sotto
      const rx = /(\d{1,2})\s*[-–—:]\s*(\d{1,2})/g; let m, hit = null;
      while ((m = rx.exec(line)) && !hit) {
        const left = line.slice(0, m.index).trim(), right = line.slice(m.index + m[0].length).trim();
        if (right && !/^[\s().,;!?]*$/.test(right)) {                       // «Casa 3-2 Ospite»
          const h = find(left), a = find(right.replace(/\(.*$/, ''));
          if (h && a) hit = { h, a, gh: +m[1], ga: +m[2] };
        } else {                                                            // «Casa - Ospite 3-2»
          const sp = left.split(/\s+(?:-|–|—|vs\.?|v)\s+|\s*[–—]\s*/i);
          for (let i = 1; i < sp.length && !hit; i++) { const h = find(sp.slice(0, i).join(' - ')), a = find(sp.slice(i).join(' - ')); if (h && a) hit = { h, a, gh: +m[1], ga: +m[2] }; }
        }
      }
      if (!hit && !/\d\s*[-–—:]\s*\d/.test(line)) {                       // senza punteggio: partita da giocare («Casa - Ospite», «Casa vs Ospite»)
        const sp = line.split(/\s+(?:-|–|—|vs\.?|v\.?|contro)\s+|\s*[–—]\s*|\s+-|-\s+/i);
        for (let i = 1; i < sp.length && !hit; i++) { const h = find(sp.slice(0, i).join(' - ')), a = find(sp.slice(i).join(' - ')); if (h && a) hit = { h, a }; }
        if (!hit && /^\S+-\S+$/.test(line)) { const q = line.split('-'); const h = find(q[0]), a = find(q[1]); if (h && a) hit = { h, a }; }
        if (!hit) { if ((w.date || w.time || /\s(?:vs\.?|contro)\s/i.test(line)) && /[a-z]{2}/i.test(line)) bad.push(line0.trim()); return; }
      }
      if (!hit || norm(hit.h) === norm(hit.a)) { if (/\d\s*[-–—:]\s*\d/.test(line)) bad.push(line0.trim()); return; }
      if (w.date || dd) hit.date = w.date || dd;
      if (w.time) hit.time = w.time;
      const g = gOf(hit.h);
      if (hasGroups(o) && g !== gOf(hit.a)) { bad.push(line0.trim() + ' (squadre di gironi diversi)'); return; }
      if (dn) hit.dn = dn;
      hit.g = g || '';
      out.push(hit);
    });
    return { items: out, bad };
  }
  window.trPaste = () => {
    const txt = val('tr-imp'), s = st(), cur = T(); if (!cur) return;
    if (jsonObjs(txt).flatMap(recordsOf).length) return window.trImport();   // risposta del sito copiata da F12: come prima
    if (!hasGroups(cur)) { s.pv = null; s.imp = 'Il testo incollato funziona per i risultati dei gironi; le partite del tabellone si inseriscono dal Tabellone.'; return R(); }
    const r = parseTxt(cur, txt);
    s.txt = txt; s.imp = null; s.pv = r.items.length || r.bad.length ? r : null;
    if (!r.items.length && !r.bad.length) s.imp = 'Non ho trovato partite nel testo. Scrivi una partita per riga, per esempio «Grossiani 3-10 Hertha» o, se è da giocare, «Grossiani - Hertha 28/12 21:00».';
    R();
  };
  window.trPasteOk = () => {
    const s = st(), cur = T(); if (!cur || !s.pv) return;
    const o = clone(cur); o.res = o.res || []; o.cal = o.cal || [];
    let nuove = 0, agg = 0, dag = 0;
    s.pv.items.forEach(it => {
      const k = pairKey(o, it), c = o.cal.findIndex(x => pairKey(o, x) === k);
      if (it.gh == null) {                                   // partita da giocare: va (o si aggiorna) nel calendario
        const item = { h: it.h, a: it.a }; ['dn', 'date', 'time'].forEach(f => { if (it[f]) item[f] = it[f]; else if (c >= 0 && o.cal[c][f]) item[f] = o.cal[c][f]; });
        if (c >= 0) o.cal[c] = item; else o.cal.push(item); dag++; return;
      }
      const item = { h: it.h, a: it.a, gh: it.gh, ga: it.ga }; if (it.dn) item.dn = it.dn; if (it.date) item.date = it.date; if (it.time) item.time = it.time;
      const i = o.res.findIndex(x => pairKey(o, x) === k);
      if (i < 0) { o.res.push(item); nuove++; } else { if (!item.dn && o.res[i].dn) item.dn = o.res[i].dn; o.res[i] = item; agg++; }
      if (c >= 0) o.cal.splice(c, 1);
    });
    const msg = []; if (nuove || agg) msg.push(nuove + (nuove === 1 ? ' risultato nuovo' : ' risultati nuovi') + (agg ? ', ' + agg + ' aggiornati' : '')); if (dag) msg.push(dag + (dag === 1 ? ' partita da giocare' : ' partite da giocare'));
    s.pv = null; s.txt = ''; s.imp = 'Salvati ' + msg.join(' e ') + '.';
    const el = document.getElementById('tr-imp'); if (el) el.value = '';
    save(o);
  };
  window.trTxt = v => { st().txt = v; };   // il testo resta anche se l'app si ridisegna mentre si scrive
  window.trPasteNo = () => { st().pv = null; R(); };
  function pasteCard(o) {
    const s = st(), pv = s.pv, multi = GLn(o).length > 1;
    const prev = pv ? '<div style="margin-top:10px">' + (pv.items.length ? '<b>Ho riconosciuto ' + pv.items.length + (pv.items.length === 1 ? ' partita' : ' partite') + ':</b>' +
      pv.items.map(it => { const tbd = it.gh == null; return '<div class="trk"><div class="tm"><span>' + E(it.h) + '</span><b>' + (tbd ? '' : it.gh) + '</b></div><div class="tm"><span>' + E(it.a) + '</span><b>' + (tbd ? '' : it.ga) + '</b></div><span class="mu">' + E([tbd ? 'Da giocare' : '', multi && it.g ? gL(o, it.g) : '', it.dn ? 'Giornata ' + it.dn : '', dmy(it.date), it.time].filter(Boolean).join(' · ')) + '</span></div>'; }).join('') : '') +
      (pv.bad.length ? '<p style="white-space:normal;color:var(--dg);margin:10px 0 0"><b>Non capisco queste righe (' + pv.bad.length + '):</b> ' + pv.bad.map(E).join(' · ') + '. Controlla i nomi delle squadre.</p>' : '') +
      '<p style="margin:10px 0 0">' + (pv.items.length ? '<button class="p" onclick="trPasteOk()">Salva ' + pv.items.length + (pv.items.length === 1 ? ' partita' : ' partite') + '</button> ' : '') + '<button class="s" onclick="trPasteNo()">Annulla</button></p></div>' : '';
    return '<div class="card"><b>Incolla risultati e partite da giocare</b><p class="mu" style="white-space:normal">Copia i risultati da WhatsApp, dal sito o da dove li hai e incollali qui: una partita per riga, per esempio «Grossiani 3-10 Hertha». Per le partite da giocare scrivi le squadre senza gol, con giorno e ora se li sai: «Grossiani - Hertha 28/12 21:00». Una riga «Giornata 2» (o con solo il giorno) vale per le partite sotto. I nomi possono essere abbreviati. Prima di salvare vedi cosa ho capito.</p>' +
      '<textarea id="tr-imp" rows="5" style="width:100%" oninput="trTxt(this.value)" placeholder="Giornata 1&#10;Grossiani 3-10 Hertha&#10;Jägerkusen - Kefir 28/12 21:00">' + E(s.txt || '') + '</textarea>' +
      '<p style="margin:10px 0 0"><button class="p" onclick="trPaste()">Leggi le partite</button></p>' + (s.imp ? '<p style="white-space:normal;margin:10px 0 0"><b>' + E(s.imp) + '</b></p>' : '') + prev + '</div>';
  }
  // ---------- importazione da testo incollato (risposta JSON del sito dei risultati) ----------
  function jsonObjs(t) {            // estrae tutti gli oggetti/array JSON presenti nel testo (anche più risposte incollate di seguito)
    const out = []; let d = 0, s0 = -1, inS = false, esc2 = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (inS) { if (esc2) esc2 = false; else if (c === '\\') esc2 = true; else if (c === '"') inS = false; continue; }
      if (c === '"') { if (d > 0) inS = true; continue; }
      if (c === '{' || c === '[') { if (d === 0) s0 = i; d++; }
      else if (c === '}' || c === ']') { d--; if (d <= 0) { if (d === 0 && s0 >= 0) { try { out.push(JSON.parse(t.slice(s0, i + 1))); } catch (e) {} } d = 0; s0 = -1; } }
    }
    return out;
  }
  function recordsOf(x) {
    if (Array.isArray(x)) return x.filter(r => r && r.team1_name);
    if (!x || typeof x !== 'object') return [];
    const r = (x.responseData && x.responseData.dataset && x.responseData.dataset.records) || (x.dataset && x.dataset.records) || x.records;
    return Array.isArray(r) ? r : (x.team1_name ? [x] : []);
  }
  window.trImport = () => {
    const txt = (document.getElementById('tr-imp') || {}).value || '';
    const s = st(), cur = T(); if (!cur) return;
    const o = clone(cur);
    const recs = jsonObjs(txt).flatMap(recordsOf);
    if (!recs.length) { s.imp = 'Non ho trovato partite nel testo incollato. Copia la risposta completa (scheda Response) e riprova.'; return R(); }
    let nuove = 0, agg = 0, fasi = 0, nonConf = 0; const diag = []; const sconosciute = new Set(), partiteNo = [];
    o.res = o.res || [];
    recs.forEach(r => {
      const gm = /gir(?:one|\.)?\s*([A-H])\b/i.exec(r.serie_name || '');
      const g = gm ? gm[1].toUpperCase() : (GLn(o).length === 1 && !(/final|ottav|quart|semi|play/i.test(r.serie_name || '')) ? GLn(o)[0] : null);
      if (!g || !o.groups[g]) { fasi++; return; }
      const m = /^\s*(\d+)\s*[-–:]\s*(\d+)\s*$/.exec(String(r.result == null ? '' : r.result));
      if (!m || (r.match_status && r.match_status !== 'validated')) { nonConf++; if (diag.length < 3) diag.push(r.team1_name + ' – ' + r.team2_name + ' (risultato: "' + (r.result == null ? '' : r.result) + '", stato: "' + (r.match_status || '') + '")'); return; }
      const find = n => o.groups[g].find(x => nn(x) === nn(n));
      const h = find(r.team1_name), a = find(r.team2_name);
      if (!h || !a) { if (!h) sconosciute.add(r.team1_name); if (!a) sconosciute.add(r.team2_name); partiteNo.push('G' + (r.day_n || '?') + ' ' + (GLn(o).length > 1 ? 'Gir. ' + g + ': ' : '') + r.team1_name + ' – ' + r.team2_name); return; }
      const item = { h, a, gh: +m[1], ga: +m[2] }, key = pairKey(o, item), i = o.res.findIndex(x => pairKey(o, x) === key);
      if (+r.day_n > 0) item.dn = +r.day_n;
      if (i >= 0) { if (o.res[i].h !== h || o.res[i].gh !== item.gh || o.res[i].ga !== item.ga || o.res[i].dn !== item.dn) agg++; o.res[i] = item; } else { o.res.push(item); nuove++; }
    });
    s.imp = 'Importate ' + nuove + ' partite nuove, ' + agg + ' aggiornate.' + (nonConf ? ' Saltate ' + nonConf + ' senza risultato confermato' + (diag.length ? ' — es. ' + diag.join('; ') : '') + '.' : '') +
      (fasi ? ' Ignorate ' + fasi + ' partite che non sono dei gironi (fasi finali: per ora a mano).' : '') +
      (partiteNo.length ? ' NON importate perché una squadra ha un nome diverso (' + partiteNo.length + '): ' + partiteNo.join('; ') + '. Nomi del sito da correggere in Impostazioni: ' + [...sconosciute].join(', ') + '.' : '');
    s.txt = '';
    save(o);
  };
  // ---------- risultati automatici da Certame (certame.flutterflow.app) ----------
  // Certame pubblica fasi, gironi, calendario e risultati in archivi leggibili da tutti: l'app legge gli stessi dati che mostra il sito.
  // o.auto = { src: 'certame', cid: codice del campionato, url, fi: [fase del sito per ogni fase dell'app], nm: { squadra del sito: nome nel torneo } }.
  // I risultati e le partite da giocare presi dal sito hanno site: 1; quelli scritti a mano per altre partite restano.
  const CDB = 'projects/mspprato-a804d/databases/(default)/documents', CURL = 'https://firestore.googleapis.com/v1/' + CDB;
  const SITE_MIN = 10;   // minuti tra una lettura automatica e l'altra
  const certId = link => {
    const t = String(link || '').trim(), m = /[?&](?:campionato|dettagliocompetizione)=([A-Za-z0-9]{20})(?![A-Za-z0-9])/i.exec(t);
    return m && /certame/i.test(t) ? m[1] : null;
  };
  const cv = f => !f ? null : 'integerValue' in f ? +f.integerValue : 'doubleValue' in f ? +f.doubleValue : 'booleanValue' in f ? f.booleanValue : 'stringValue' in f ? f.stringValue
    : 'timestampValue' in f ? f.timestampValue : 'referenceValue' in f ? f.referenceValue.split('/').pop() : 'arrayValue' in f ? (f.arrayValue.values || []).map(cv) : null;
  const cdoc = d => { const o = { id: d.name.split('/').pop(), made: d.createTime || '' }; Object.keys(d.fields || {}).forEach(k => { o[k] = cv(d.fields[k]); }); return o; };
  async function cget(path, body) {
    const r = await fetch(CURL + path, Object.assign({ credentials: 'omit', cache: 'no-store' }, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}));
    if (!r.ok) throw new Error(r.status === 403 || r.status === 401 ? 'il sito non permette più la lettura' : r.status === 404 ? 'campionato non trovato' : 'errore ' + r.status);
    return r.json();
  }
  const cquery = (coll, field, cid, sel) => cget(':runQuery', { structuredQuery: { from: [{ collectionId: coll }], select: { fields: sel.map(f => ({ fieldPath: f })) },
    where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: { referenceValue: CDB + '/Competizioni_Registrate/' + cid } } } } }).then(l => l.filter(x => x.document).map(x => cdoc(x.document)));
  const sName = t => String(t || '').replace(/[<>"]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const romeOf = ts => {                             // «2026-12-23T20:30:00Z» → { date: '2026-12-23', time: '21:30' } in ora italiana
    const d = ts ? new Date(ts) : null; if (!d || isNaN(d)) return {};
    const [date, time] = d.toLocaleString('sv-SE', { timeZone: 'Europe/Rome' }).split(' '); return { date, time: time.slice(0, 5) };
  };
  async function siteData(cid) {
    const [c, fs, gs, ms] = await Promise.all([
      cget('/Competizioni_Registrate/' + cid + '?mask.fieldPaths=nome').then(cdoc),
      cquery('Fasi', 'competizione_ref', cid, ['nome', 'formula_incontri']),
      cquery('Gironi', 'competizione_ref', cid, ['nome', 'ordine', 'fase_ref', 'squadre_refs']),
      cquery('Documenti_Calendari', 'CompetizioniID', cid, ['SquadraCasa', 'SquadraOspite', 'golCasa', 'golOspite', 'stato', 'giornata', 'fase_ref', 'TimeDataPartita', 'is_bye'])
    ]);
    const ids = [...new Set(gs.flatMap(g => g.squadre_refs || []))], names = {};
    if (ids.length) (await cget(':batchGet', { documents: ids.map(i => CDB + '/Squadre_Registrate/' + i), mask: { fieldPaths: ['nome'] } })).forEach(x => { if (x.found) { const d = cdoc(x.found); names[d.id] = sName(d.nome); } });
    const isN = n => Number.isInteger(n) && n >= 0 && n <= 99;
    const phases = fs.map(f => {
      const matches = ms.filter(m => m.fase_ref === f.id && !m.is_bye && m.SquadraCasa && m.SquadraOspite).map(m => Object.assign({ id: m.id, h: m.SquadraCasa, a: m.SquadraOspite, dn: +m.giornata || 0,
        gh: m.golCasa, ga: m.golOspite, ok: m.stato === true && isN(m.golCasa) && isN(m.golOspite) }, romeOf(m.TimeDataPartita))).sort((p, q) => p.dn - q.dn || (p.id < q.id ? -1 : 1));
      const from = matches.map(m => m.date).filter(Boolean).sort()[0] || '';
      const groups = gs.filter(g => g.fase_ref === f.id).sort((p, q) => (+p.ordine || 0) - (+q.ordine || 0)).slice(0, LET.length)
        .map(g => ({ name: sName(g.nome), teams: (g.squadre_refs || []).filter(i => names[i]) })).filter(g => g.teams.length > 1);
      return { id: f.id, name: sName(f.nome), legs: /ritorno/i.test(f.formula_incontri || '') ? 2 : 1, groups, matches, from, ord: from || String(f.made).slice(0, 10) };
    }).filter(p => p.groups.length).sort((p, q) => (p.ord < q.ord ? -1 : p.ord > q.ord ? 1 : 0));
    return { name: sName(c.nome), names, phases };
  }
  // Nomi del sito → nomi scritti nel torneo: scelta del dirigente, uguale, contenuto («Andrade» = «Andrade F.C.»), quasi uguale
  // («Shark» = «Sharks»), e infine l'unica rimasta da entrambe le parti. Un abbinamento vale solo se è l'unico possibile.
  const NUMW = { uno: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10 };
  const skey = n => nn(String(n || '').toLowerCase().replace(/[a-z]+/g, w => NUMW[w] || w));
  function lev(a, b) {
    let p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
    return p[b.length];
  }
  function siteNames(ids, names, pool, nm) {
    const out = {}; let left = ids.slice(), free = pool.slice();
    const take = (i, n) => { out[i] = n; left = left.filter(x => x !== i); free = free.filter(x => x !== n); };
    const step = same => {
      const f = left.map(i => [i, free.filter(n => same(i, n))]);
      f.forEach(([i, l]) => { if (l.length === 1 && f.filter(x => x[1].includes(l[0])).length === 1) take(i, l[0]); });
    };
    step((i, n) => !!nm[i] && nn(nm[i]) === nn(n));
    step((i, n) => skey(names[i]) === skey(n));
    step((i, n) => { const a = skey(names[i]), b = skey(n); return a.length >= 4 && b.length >= 4 && (a.includes(b) || b.includes(a)); });
    step((i, n) => { const a = skey(names[i]), b = skey(n); return Math.min(a.length, b.length) >= 6 && lev(a, b) <= 2; });
    if (left.length === 1 && free.length === 1 && ids.length > 2) take(left[0], free[0]);
    return { map: out, left, free };
  }
  // Mette nel torneo intero (non in una vista) i dati letti dal sito; restituisce cosa è cambiato e cosa non si è potuto abbinare.
  function siteApply(o, data) {
    const a = o.auto; a.fi = a.fi || []; a.nm = a.nm || {}; o.fasi = o.fasi || [];
    const links = (o.sh && SH[o.sh] && SH[o.sh].data && SH[o.sh].data.links) || {}, isL = n => Object.keys(links).some(k => nn(k) === nn(n));
    const rep = { nuove: 0, agg: 0, unk: [], free: [], wait: [], tot: 0, hit: 0, fasi: 0 };
    data.phases.forEach(p => { if (!a.fi.includes(p.id)) a.fi.push(p.id); });
    a.fi.forEach((fid, i) => {
      const p = data.phases.find(x => x.id === fid); if (!p) return;   // fase tolta dal sito: qui resta com'è
      const isNew = i > o.fasi.length || (i === 0 && !GLn(o).length);
      if (isNew) {
        const groups = {}, gn = {};
        p.groups.forEach((g, k) => {
          groups[LET[k]] = g.teams.map(t => a.nm[t] || (a.nm[t] = data.names[t]));
          const m = new RegExp('([^/()]+)\\(\\s*' + g.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\)', 'i').exec(p.name), n = m ? m[1].trim() : /^girone\s*[a-z0-9]$/i.test(g.name) ? '' : g.name;
          if (n && p.groups.length > 1) gn[LET[k]] = fnClean(n).slice(0, 30);
        });
        const f = { groups, res: [], force: {}, legs: p.legs, q: 0, gn, cal: [] };
        if (i === 0) Object.assign(o, f); else o.fasi.push(Object.assign(f, { from: p.from }));
        if (!Object.keys(gn).length && p.name && !/^\s*(\d\s*[°ªa]?\s*fase|fase\s*\d)\s*$/i.test(p.name)) { o.fnames = o.fnames || []; while (o.fnames.length <= i) o.fnames.push(''); o.fnames[i] = fnClean(p.name); }
        rep.fasi++;
      }
      const v = i ? o.fasi[i - 1] : o;                                 // qui dentro ci sono i campi della fase
      const wasLegs = legsOf(v); v.legs = p.legs;
      if (i && p.from && (!v.from || p.from < v.from)) v.from = p.from;
      const ids = [...new Set(p.groups.flatMap(g => g.teams))], N = siteNames(ids, data.names, GL(v).flatMap(g => v.groups[g]), a.nm);
      rep.tot += ids.length; rep.hit += Object.keys(N.map).length;
      N.left.forEach(id => { if (!rep.unk.some(u => u.id === id)) rep.unk.push({ id, n: data.names[id] }); });
      N.free.forEach(n => { if (!rep.free.includes(n)) rep.free.push(n); });
      // Partite registrate nell'app dalle squadre collegate: se la squadra non l'ha ancora chiusa, o ha un punteggio diverso, il risultato
      // del sito aspetta. Altrimenti il database gliene creerebbe una seconda uguale nella Home (stour_sync).
      const vw = phView(o, i), src = o.sh ? srcOf(o) : null, pair = src && pairer(vw, src), mine = [];
      if (src) src.list.forEach(m => {
        if (norm(m.tourn) !== norm(o.name) || !grpM(m) || isFT(m)) return;
        const t = tphOf(m); if (t != null && t !== i) return;
        const x = pair(m); if (x) mine.push({ h: x.h, a: x.a, gh: +m.gf || 0, ga: +m.ga || 0, played: !!m.played, date: m.date || '', dn: m.ph === 'G' ? +m.dn || 0 : 0 });
      });
      const res = (v.res || []).slice(), seen = new Set(), cal = [], keys = new Set();
      p.matches.forEach(m => {
        const h = N.map[m.h], w = N.map[m.a]; if (!h || !w || !GL(v).some(g => v.groups[g].includes(h) && v.groups[g].includes(w))) return;
        const add = (r, x) => { if (x.dn) r.dn = x.dn; if (m.date) r.date = m.date; if (m.time) r.time = m.time; r.site = 1; return r; };
        keys.add(pairKey(v, { h, a: w }));
        if (!m.ok) { cal.push(add({ h, a: w }, m)); return; }
        let it = add({ h, a: w, gh: m.gh, ga: m.ga }, m);
        const app = mine.find(x => sameGame(v, x, it));
        if (app && !(app.played && sameScore(app, it))) { rep.wait.push({ h, a: w, gh: m.gh, ga: m.ga, played: app.played }); if (!app.played) return; }
        if (app && app.played && !sameScore(app, it)) return;
        let k = res.findIndex(x => pairKey(v, x) === pairKey(v, it));
        if (k < 0 && p.legs === 2 && wasLegs === 1) k = res.findIndex(x => !x.site && nn(x.h) === nn(w) && nn(x.a) === nn(h) && (x.dn ? x.dn === m.dn : sameScore(x, it)));
        if (k < 0) { res.push(it); seen.add(it); rep.nuove++; return; }
        const q = res[k];
        // la partita creata nella Home di una squadra collegata è legata a casa, ospite e giornata: lì restano quelli già scritti
        if (isL(h) || isL(w)) { if (p.legs === 1 && nn(q.h) !== nn(h)) it = add({ h: w, a: h, gh: m.ga, ga: m.gh }, m); if (q.dn) it.dn = q.dn; else delete it.dn; }
        if (!sameScore(q, it)) rep.agg++;
        res[k] = it; seen.add(it);
      });
      v.res = res.filter(r => !r.site || seen.has(r));                 // risultato tolto dal sito
      v.cal = (v.cal || []).filter(r => !r.site && !keys.has(pairKey(v, r))).concat(cal);
    });
    if (1 + o.fasi.length > 1) o.nf = Math.max(+o.nf || 1, 1 + o.fasi.length); else delete o.fasi;
    if (!o.mine && !o.sh && team()) { const me = allTeams(phView(o, 0)).find(n => nn(n) === nn(team().name)); if (me) o.mine = me; }
    return rep;
  }
  // confronto che non dipende dall'ordine dei campi (il database li riordina)
  const canon = x => Array.isArray(x) ? '[' + x.map(canon).join() + ']' : x && typeof x === 'object' ? '{' + Object.keys(x).filter(k => x[k] !== undefined).sort().map(k => k + ':' + canon(x[k])).join() + '}' : JSON.stringify(x);
  // risultati presi dal sito: se ne sparisce più di qualcuno, il sito è vuoto o in manutenzione
  const siteCount = o => [o].concat(o.fasi || []).reduce((n, f) => n + (f.res || []).filter(r => r.site).length, 0);
  const SITE = {};   // stato della lettura per torneo, solo in memoria: { busy, at, msg, err, rep }
  const siteOf = id => (SITE[id] = SITE[id] || {});
  const siteKey = o => 'trsite:' + S.tid + ':' + (o.sh || o.id);
  const siteLast = o => { try { return +localStorage.getItem(siteKey(o)) || 0; } catch (e) { return 0; } };
  const siteTouch = o => { try { localStorage.setItem(siteKey(o), String(Date.now())); } catch (e) {} };
  const hm = () => new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  const canMg = () => !X() && !S.fan && (!S.adm || S.adm.edit) && typeof canManage === 'function' && canManage();
  // si sta scrivendo qualcosa: un salvataggio adesso cancellerebbe la bozza
  const drafting = () => { const s = st(); return !!(s.fd || s.dd || s.pv || s.nx || s.txt || Number.isInteger(s.ed) || (S.tab === 'trn' && (s.v === 'x' || s.v === 'new'))); };
  const siteMsg = r => 'Aggiornato alle ' + hm() + (r.nuove || r.agg ? ': ' + [r.nuove ? r.nuove + (r.nuove === 1 ? ' risultato nuovo' : ' risultati nuovi') : '', r.agg ? r.agg + (r.agg === 1 ? ' corretto' : ' corretti') : ''].filter(Boolean).join(', ') + '.' : ', nessuna novità.');
  // legge il sito e salva solo se è cambiato qualcosa. chg(o) = modifica da fare insieme (collegamento, nome di una squadra)
  async function siteSync(id, manual, chg) {
    const s = siteOf(id), tid = S.tid; if (s.busy) return;
    const get = () => tourList().find(q => q.id === id), o0 = get(); if (!o0) return;
    const c0 = clone(o0); if (chg) chg(c0); if (!c0.auto || !c0.auto.cid) return;
    s.busy = true; siteTouch(o0); if (manual) R();
    try {
      const data = await siteData(c0.auto.cid);
      if (o0.sh) await shFresh(o0.sh);
      const now = get(); if (S.tid !== tid || !now || now.loading || now.gone || (now.err && !hasGroups(now))) return;
      if (!manual && drafting()) { try { localStorage.removeItem(siteKey(o0)); } catch (e) {} return; }
      const o = clone(now); if (chg) chg(o); if (!o.auto) return;
      if (!data.phases.length) throw new Error('sul sito non ci sono ancora gironi');
      const rep = siteApply(o, data);
      if (rep.hit * 2 < rep.tot) throw new Error('le squadre del sito non sono quelle di questo torneo');
      if (siteCount(now) - siteCount(o) > 3 && !manual) throw new Error('sul sito mancano risultati che c’erano, non tocco nulla');
      if (canon(o) !== canon(now) && !(await save(o))) throw new Error('salvataggio non riuscito');
      Object.assign(s, { err: false, rep, msg: siteMsg(rep) });
      if (manual) toast(s.msg, true);
    } catch (e) {
      Object.assign(s, { err: true, msg: 'Lettura da Certame non riuscita: ' + ((e && e.message) || 'errore') + '.' });
      if (manual) toast(s.msg);
    } finally { s.busy = false; R(); }
  }
  // lettura automatica quando un dirigente apre la Home o la scheda Torneo
  function siteAuto(list) {
    if (!canMg() || drafting()) return;
    list.forEach(o => {
      if (!o.auto || !o.auto.cid || o.loading || siteOf(o.id).busy || Date.now() - siteLast(o) < SITE_MIN * 60000) return;
      siteTouch(o); setTimeout(() => siteSync(o.id), 0);
    });
  }
  window.trSiteSync = () => { const o = Tr(); if (o) siteSync(o.id, true); };
  window.trSiteIn = v => { st().sl = v; };
  window.trSiteLink = () => {
    const o = Tr(), url = String(st().sl || '').trim(), cid = certId(url); if (!o) return;
    if (!cid) return toast('Non riconosco questo link: apri il campionato su Certame e copia l’indirizzo della pagina.');
    siteSync(o.id, true, c => { c.auto = { src: 'certame', cid }; }).then(() => { const n = tourList().find(q => q.id === o.id); if (n && n.auto) { delete st().sl; R(); } });
  };
  window.trSiteOff = () => { const o = clone(Tr()); delete o.auto; delete SITE[o.id]; save(o); toast('Collegamento tolto: i risultati restano.', true); };
  window.trSiteNm = (id, sel) => { const o = Tr(), n = sel.value; if (o && n) siteSync(o.id, true, c => { c.auto.nm = Object.assign({}, c.auto.nm, { [id]: n }); }); };
  window.trSiteNew = async () => {
    const s = st(), w = sw(), cid = certId(s.sl); if (s.sb) return;
    if (!cid) return toast('Non riconosco questo link: apri il campionato su Certame e copia l’indirizzo della pagina.');
    if (tourList().some(q => q.auto && q.auto.cid === cid)) return toast('Questo campionato è già tra i tuoi tornei.');
    s.sb = true; R(); const tid = S.tid;
    try {
      const data = await siteData(cid); if (S.tid !== tid) return;
      if (!data.phases.length) throw new Error('sul sito non ci sono ancora gironi');
      const o = { id: newId(), v: 2, fmt: 'groups', name: (w.name || '').trim() || data.name || 'Campionato', mine: '', legs: 1, q: 0, groups: {}, res: [], ko: {}, force: {}, ov: {}, size: sizeOk(w.size) || teamSize(team()), auto: { src: 'certame', cid } };
      { const h = num(w.half); if (h) o.half = Math.min(h, 60); }
      const rep = siteApply(o, data), z = siteOf(o.id); Object.assign(z, { rep, msg: siteMsg(rep) }); siteTouch(o);
      Object.assign(s, { id: o.id, v: 'g', g: null, ph: null, sw: null }); delete s.sl; s.sb = false;
      if (await save(o)) toast('Torneo creato: ' + rep.nuove + ' risultati da Certame', true);
    } catch (e) { toast('Lettura da Certame non riuscita: ' + ((e && e.message) || 'errore') + '.'); }
    finally { s.sb = false; R(); }
  };
  const siteInput = lab => '<label for="tr-sl">' + lab + '</label><input id="tr-sl" type="url" inputmode="url" autocomplete="off" placeholder="https://certame.flutterflow.app/dettaglioCompetizione?…" value="' + E(st().sl || '') + '" oninput="trSiteIn(this.value)">';
  const siteNewCard = () => '<div class="card"><h3>Crea da Certame</h3><p class="mu" style="white-space:normal">Se il campionato è su Certame, incolla il link: squadre, gironi, calendario e risultati arrivano da soli.</p>' + siteInput('Link del campionato') +
    '<p style="margin:10px 0 0"><button class="p" onclick="trSiteNew()"' + (st().sb ? ' disabled' : '') + '>' + (st().sb ? 'Leggo il sito…' : 'Crea dal link') + '</button></p></div>';
  // full = scheda completa nelle Impostazioni; altrimenti la riga breve in cima alle Partite
  function siteCard(o, full) {
    if (X() || o.id === 'legacy' || fmtOf(o) !== 'groups') return '';
    const a = o.auto, s = siteOf(o.id), r = s.rep || {}, dis = s.busy ? ' disabled' : '';
    if (!a || !a.cid) return !full ? '' : '<div class="card"><b>Risultati automatici da Certame</b><p class="mu" style="white-space:normal">Incolla il link del campionato su Certame: calendario e risultati di tutte le squadre entrano da soli. Per le stesse partite, i risultati del sito sostituiscono quelli scritti a mano.</p>' +
      siteInput('Link del campionato') + '<p style="margin:10px 0 0"><button class="p" onclick="trSiteLink()"' + dis + '>' + (s.busy ? 'Leggo il sito…' : 'Collega') + '</button></p>' + (s.err ? '<p style="color:var(--dg);white-space:normal">' + E(s.msg) + '</p>' : '') + '</div>';
    const unk = (r.unk || []).map((u, i) => '<label for="tr-su' + i + '">«' + E(u.n) + '» su Certame è…</label><select id="tr-su' + i + '" onchange="trSiteNm(\'' + E(u.id) + '\',this)"><option value="">Scegli la squadra</option>' + (r.free || []).map(n => '<option>' + E(n) + '</option>').join('') + '</select>').join('');
    const wait = (r.wait || []).map(m => '<div style="margin-top:6px"><b>' + E(m.h) + ' ' + m.gh + '–' + m.ga + ' ' + E(m.a) + '</b><div class="mu" style="white-space:normal">' + (m.played ? 'Nell’app il punteggio è diverso: tengo quello dell’app.' : 'Nell’app la partita è ancora da chiudere: il risultato entra quando la chiudi.') + '</div></div>').join('');
    return '<div class="card"><div style="display:flex;align-items:center;gap:10px"><span style="flex:1;min-width:0"><b>Risultati da Certame</b><span class="mu" style="display:block;white-space:normal' + (s.err ? ';color:var(--dg)' : '') + '">' + E(s.busy ? 'Leggo il sito…' : s.msg || 'Si aggiornano da soli, anche ad app chiusa.') + '</span></span><button class="s" onclick="trSiteSync()"' + dis + '>Aggiorna</button></div>' +
      (unk ? '<p style="white-space:normal;margin:10px 0 0">Non riconosco queste squadre: finché non le scegli, le loro partite non entrano.</p>' + unk : '') + wait +
      (full ? '<p class="mu" style="white-space:normal">Per le stesse partite, i risultati del sito sostituiscono quelli scritti a mano. L’eliminazione diretta resta da inserire a mano.</p><p style="margin:0"><button class="s" onclick="trSiteOff()">Scollega</button></p>' : '') + '</div>';
  }

  window.trSaveSettings = () => {
    const cur = T(); if (!cur) return;
    const o = clone(cur), name = val('tr-sn');
    if (!name) return toast('Scrivi il nome del torneo.');
    const ren = {}; let lost = 0;
    // riga cambiata = nome corretto; ma se il nuovo nome c'era già nel torneo è una squadra spostata, non un nome cambiato
    const oldAll = new Set(allTeams(cur).map(norm)), newAll = new Set();
    if (fmtOf(o) === 'ko') lines(val('tr-sT')).forEach(n => newAll.add(norm(n))); else GL(o).forEach(g => lines(val('tr-s' + g)).forEach(n => newAll.add(norm(n))));
    const edit = (old, nl) => { if (nl.length === old.length) old.forEach((x, i) => { if (norm(x) !== norm(nl[i]) && !oldAll.has(norm(nl[i])) && !newAll.has(norm(x))) ren[norm(x)] = nl[i]; }); return nl; };
    if (fmtOf(o) === 'ko') o.teams = edit(o.teams || [], lines(val('tr-sT')));
    else GL(o).forEach(g => { o.groups[g] = edit(o.groups[g], lines(val('tr-s' + g))); });
    const all = allTeams(o).map(norm);
    if (new Set(all).size !== all.length) return toast('Ci sono due squadre con lo stesso nome.');
    const fix = n => ren[norm(n)] || n, has = n => all.includes(norm(n));
    o.name = name;
    { const z = sizeOk(st().sz) || sizeOk(o.size) || teamSize(team()), h = num(val('tr-shm')); o.size = z; if (h) o.half = Math.min(h, 60); else delete o.half; st().sz = 0; }
    { const ge = [...document.querySelectorAll('.tr-sgn')]; if (ge.length) { const m = {}; ge.forEach(e => { const n = fnClean(e.value).slice(0, 30); if (n) m[e.dataset.g] = n; }); o.gn = m; } }
    { const fe = [...document.querySelectorAll('.tr-fn')]; if (fe.length) { const a = fe.map(e => fnClean(e.value)); if (a.some(Boolean)) o.fnames = a; else delete o.fnames; } }
    if (document.getElementById('tr-snf')) { const nf = Math.min(4, Math.max(o.__n || 1, +val('tr-snf') || 1)); if (nf > 1) o.nf = nf; else delete o.nf; if (o.__ph != null) o.__nx = o.__ph < nf - 1; }
    if (fmtOf(o) === 'groups' && document.getElementById('tr-slg')) o.legs = +val('tr-slg') === 2 ? 2 : 1;   // vale per la fase che si sta modificando
    if (fmtOf(o) === 'groups' && document.getElementById('tr-sq')) { const mn = Math.min(...GL(o).map(g => o.groups[g].length)); o.q = Math.min(Math.max(0, num(val('tr-sq')) || 0), mn); }
    const before = (o.res || []).length;
    o.res = (o.res || []).map(r => ({ ...r, h: fix(r.h), a: fix(r.a) })).filter(r => has(r.h) && has(r.a));
    lost = before - o.res.length;
    if (!o.__nx) Object.keys(o.ov || {}).forEach(k => { o.ov[k] = fix(o.ov[k]); if (!has(o.ov[k])) delete o.ov[k]; });
    if (o.auto && o.auto.nm) Object.keys(o.auto.nm).forEach(k => { o.auto.nm[k] = fix(o.auto.nm[k]); });
    if (o.mine) o.mine = !o.__ph ? (has(fix(o.mine)) ? fix(o.mine) : '') : fix(o.mine);   // nelle fasi successive la mia squadra può essere già uscita
    st().imp = ''; save(o);
    toast('Torneo aggiornato' + (lost ? ' (' + lost + ' risultati di squadre tolte eliminati)' : ''), true);
  };
  window.trEditRes = i => { delete st().fd; st().ed = i; R(); setTimeout(() => { const f = document.getElementById('tr-form'); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60); };
  window.trEdCancel = () => { delete st().fd; delete st().ed; R(); };
  window.trDelRes = i => { const o = clone(T()); o.res.splice(i, 1); save(o); };
  window.trDelCal = i => { const o = clone(T()); (o.cal || []).splice(i, 1); save(o); toast('Partita da giocare tolta.', true); };
  window.trForce = g => { const o = clone(T()); o.force = o.force || {}; o.force[g] = !o.force[g]; save(o); };
  // la riga dei rigori compare solo se il risultato (o la somma di andata e ritorno) è in parità
  document.addEventListener('input', e => {
    const t = e.target, box = t && t.id && /^k-.*g[ha]$/.test(t.id) && t.closest('.trk'), row = box && box.querySelector('.irp');
    if (!row) return;
    const v = [...box.querySelectorAll('input[id$="gh"],input[id$="ga"]')].map(i => num(i.value));
    let tie = v.every(x => x != null);
    if (tie) tie = v.length === 4 ? v[0] + v[2] === v[1] + v[3] : v[0] === v[1];
    row.hidden = !tie;
  });
  window.trSaveKo2 = key => {
    const o = clone(T()), g = (l, s) => num(val('k-' + key + '-' + l + s));
    const a = [g('a', 'gh'), g('a', 'ga')], r = [g('r', 'gh'), g('r', 'ga')], ph = g('r', 'ph'), pa = g('r', 'pa');
    if (a.some(v => v == null)) return toast('Inserisci i gol dell’andata.');
    if (r.some(v => v == null) && !r.every(v => v == null)) return toast('Inserisci i gol del ritorno di entrambe le squadre.');
    o.ko = o.ko || {}; delete o.ko[key]; o.ko[key + ':a'] = { gh: a[0], ga: a[1] };
    if (r[0] == null) delete o.ko[key + ':r'];
    else {
      const rr = { gh: r[0], ga: r[1] };
      if (a[0] + r[0] === a[1] + r[1]) {
        if (ph == null || pa == null || ph === pa) return toast('Somma dei gol in parità: inserisci i rigori del ritorno (devono avere un vincitore).');
        rr.ph = ph; rr.pa = pa;
      }
      o.ko[key + ':r'] = rr;
    }
    save(o);
  };
  window.trSaveKo = key => {
    const o = clone(T()), gh = num(val('k-' + key + '-gh')), ga = num(val('k-' + key + '-ga'));
    if (gh == null || ga == null) return toast('Inserisci i gol di entrambe le squadre.');
    const r = { gh, ga }, ph = num(val('k-' + key + '-ph')), pa = num(val('k-' + key + '-pa'));
    if (gh === ga) {
      if (ph == null || pa == null || ph === pa) return toast('Pareggio: inserisci i rigori (devono avere un vincitore).');
      r.ph = ph; r.pa = pa;
    }
    o.ko = o.ko || {}; o.ko[key] = r; save(o);
  };
  window.trClearKo = key => { const o = clone(T()), ko = o.ko || {}; delete ko[key]; delete ko[key + ':a']; delete ko[key + ':r']; save(o); };
  window.trOv = (key, side, v) => { const o = clone(T()); o.ov = o.ov || {}; if (v) o.ov[key + ':' + side] = v; else delete o.ov[key + ':' + side]; save(o); };
  window.trDelete = () => {
    const o = T(), t = team(); if (!o || !t) return;
    if (o.sh) return ask({ title: 'Uscire dal torneo condiviso?', msg: 'La tua squadra non vedrà più «' + E(o.name) + '». Per le altre squadre il torneo resta com’è.', ok: 'Esci', danger: 1, fn: () => {
      rpc('stour_leave', { p_id: o.sh, p_tid: t.id }).then(r => { if (r.error) toast('Non riuscito: ' + rpcErr(r.error)); });
      const nt = Object.assign({}, t.tourns || {}); delete nt[o.id]; t.tourns = nt;
      Promise.resolve(S.db.doc('teams/' + t.id).update({ tourns: nt })).catch(e => toast('Non riuscito: ' + ((e && e.message) || 'errore')));
      S.tr = { v: 'g', id: null }; R();
    } });
    ask({ title: 'Eliminare il torneo?', msg: '«' + E(o.name) + '» e tutti i risultati inseriti spariscono. Le partite della squadra non vengono toccate.', ok: 'Elimina', danger: 1, fn: () => {
      const patch = {};
      if (o.id === 'legacy') { t.tourn = null; patch.tourn = null; }
      else { const nt = Object.assign({}, t.tourns || {}); delete nt[o.id]; t.tourns = nt; patch.tourns = nt; }
      Promise.resolve(S.db.doc('teams/' + t.id).update(patch)).catch(e => toast('Non riuscito: ' + ((e && e.message) || 'errore')));
      S.tr = { v: 'g', id: null }; R();
    } });
  };

  // ---------- schermate ----------
  const css = document.createElement('style');
  css.textContent = '.trt{width:100%;min-width:0;table-layout:fixed;border-collapse:collapse;font-size:14px}.trt th,.trt td{padding:7px 2px;text-align:center;border-bottom:1px solid var(--bd)}' +
    '.trt th{width:25px}.trt th:first-child{width:22px}.trt th.w{width:34px}.trt th.l{width:auto}.trt td.l{overflow-wrap:anywhere}@media (max-width:480px){.trt .x{display:none}}' +
    '.trt .l{text-align:left}.trt .me td{font-weight:800;background:var(--sf)}.trt tr.cut td{border-bottom:2px solid var(--bd)}' +
    '.trk{padding:10px 0;border-bottom:1px solid var(--bd)}.trk .tm{display:flex;justify-content:space-between;gap:8px;padding:2px 0}' +
    '.trd{display:grid;grid-template-columns:minmax(0,1fr) 64px;gap:6px;padding:10px 0;border-bottom:1px solid var(--bd)}.trd:last-of-type{border-bottom:0}.trd select{min-width:0;width:100%}.trd input{text-align:center;min-height:42px;font-weight:800;font-size:17px}.trd-w{grid-column:1/-1;display:flex;gap:6px}.trd .trd-w input{flex:1;min-width:0;min-height:36px;font-weight:600;font-size:14px}' +
    '.trk .ph{color:var(--mu);font-style:italic}.trk input[type=number]{width:56px;min-height:40px;padding:8px 4px;text-align:center}.trk .w{font-weight:800}' +
    '.trk .ir{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:6px}.trk .ir>.mu:first-child{flex:0 0 62px}.trk .ir[hidden]{display:none}.trk details{margin-top:6px}.trk summary{cursor:pointer}' +
    // tabellone grafico: colonne = turni, linee che collegano ogni coppia di partite alla successiva
    '.tbr{display:flex;overflow-x:auto;-webkit-overflow-scrolling:touch;padding:4px 0 10px;margin:0 -4px}.tbc{display:flex;flex-direction:column;flex:0 0 auto;width:168px}' +
    '.tbc .tbt{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--mu);text-align:center;padding:0 0 6px}.tbc .tbl{flex:1;display:flex;flex-direction:column}' +
    '.tbm{flex:1;display:flex;flex-direction:column;justify-content:center;position:relative;padding:6px 14px}.tbc:first-child .tbm{padding-left:4px}.tbc:last-child .tbm{padding-right:4px}' +
    '.tbc:not(:last-child) .tbm::after{content:"";position:absolute;right:0;width:14px;border-color:var(--mu);opacity:.55;border-style:solid;border-width:0}' +
    '.tbc:not(:last-child) .tbm:nth-child(odd)::after{top:50%;height:50%;border-top-width:2px;border-right-width:2px;border-top-right-radius:6px}' +
    '.tbc:not(:last-child) .tbm:nth-child(even)::after{bottom:50%;height:50%;border-bottom-width:2px;border-right-width:2px;border-bottom-right-radius:6px}' +
    '.tbc:not(:last-child) .tbl.one .tbm::after{height:0;border-right-width:0;border-radius:0}' +
    '.tbc:not(:first-child) .tbm::before{content:"";position:absolute;left:0;top:50%;width:14px;border-top:2px solid var(--mu);opacity:.55}' +
    '.tbx{display:block;width:100%;text-align:left;background:var(--sf);border:1px solid var(--bd);border-radius:10px;padding:0;overflow:hidden;font:inherit;color:inherit;cursor:pointer;min-height:0}' +
    '.tbx.on{outline:2px solid var(--acf);outline-offset:1px}.tbx.me{border-color:var(--acf)}.tbx .tbn{font-size:10px;color:var(--mu);padding:3px 8px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.tbx .tbr2{display:flex;align-items:center;gap:6px;padding:4px 8px;font-size:13px;line-height:1.25}.tbx .tbr2+.tbr2{border-top:1px solid var(--bd)}' +
    '.tbx .tbr2>span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tbx .tbr2 b{font-family:var(--num);font-size:15px;min-width:16px;text-align:right}' +
    '.tbx .tph{color:var(--mu);font-style:italic;font-size:12px}.tbx .tw>span{font-weight:800}.tbx .tlo{opacity:.55}.tbx .tmine>span{color:var(--acf);font-weight:800}.tbx .tpk{font-size:11px;color:var(--mu);font-weight:400}' +
    '.tbg{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;margin-bottom:6px}' +
    '.tbd{margin-top:4px}.tbd .trk{border-bottom:0;padding:0}' +
    // tappe del torneo nel riquadro della Home e fascia "Siete qui" nel tabellone
    '.tstp{display:flex;align-items:flex-start;margin:4px 0 12px}.tstp .st{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center}' +
    '.tstp .d{width:24px;height:24px;border-radius:50%;box-sizing:border-box;border:2px solid var(--bd);background:var(--bg);display:grid;place-items:center}.tstp .d .ic{width:14px;height:14px;stroke-width:3}' +
    '.tstp .ok .d{background:var(--acf);border-color:var(--acf);color:var(--on)}.tstp .now .d{border:3px solid var(--acf);background:var(--sf)}' +
    '.tstp .st span{font-size:11px;font-weight:700;color:var(--mu);white-space:nowrap}.tstp .ok span{color:var(--tx)}.tstp .now span{color:var(--acf);font-weight:800}' +
    '.tstp .ln{flex:0 0 10px;height:2px;margin-top:11px;background:var(--bd)}.tstp .ln.ok{background:var(--acf)}' +
    '.thc{display:block;width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer;padding:14px 14px 12px;margin-top:14px}.thc .thh{display:flex;align-items:center;gap:10px}.thc .thh>span{flex:1;min-width:0;display:flex;flex-direction:column}' +
    '.thc .thk{font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--mu)}.thc b{font-size:17px;font-weight:800}.thc .thh .ic{color:var(--mu)}.thc .tstp{margin:12px 0 8px}' +
    '.thc .ths{display:block;font-size:13px;color:var(--mu);white-space:normal}.thc .ths.tho{margin-top:2px;font-size:15px;font-weight:700;color:var(--tx);overflow-wrap:anywhere}' +
    // selettore delle competizioni, linguette e zone di classifica (look Matchday)
    '.tcps{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:0 -14px 12px;padding:0 14px}.tcps::-webkit-scrollbar{display:none}' +
    '.tcp{flex:0 0 auto;max-width:230px;min-height:66px;display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;padding:10px 14px;border-radius:16px;border:1.5px solid var(--bd);background:var(--sf);color:var(--tx);font:inherit}' +
    '.tcp b{font-size:15px;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tcp>span:last-child{font-size:12px;color:var(--mu)}' +
    '.tcpk{display:flex;align-items:center;gap:5px;font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--mu);max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tcpk .ic{width:13px;height:13px}' +
    '.tcp.on{background:var(--acf);border-color:var(--acf);color:var(--on)}.tcp.on>span:last-child,.tcp.on .tcpk{color:color-mix(in srgb,var(--on) 80%,transparent)}' +
    '.tcp.add{justify-content:center;align-items:center;flex-direction:row;gap:6px;border-style:dashed;color:var(--ac)}' +
    '.tseg{margin-bottom:12px}.tseg .tgear{flex:0 0 46px}.tseg .tgear .ic{width:18px;height:18px}' +
    '.trt .tz{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:6px;font-weight:700;font-size:12px}' +
    '.trt th:first-child{width:30px}.trt td.l,.trt th.l{padding-left:10px}'+
    '.tz.z1{background:#c9a227;color:#14171f}.tz.z2{background:#a0643c;color:#fff}.tz.z3{background:#3b82c4;color:#fff}.tz.z4{background:#7c5cc4;color:#fff}' +
    '.tzl{display:flex;flex-wrap:wrap;gap:6px 14px;margin:2px 4px 10px;font-size:12px;color:var(--mu)}.tzl span{display:flex;align-items:center;gap:6px}.tzl .tz{display:inline-block;width:10px;height:10px;border-radius:3px}' +
    '.tqui{display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:14px;background:var(--ac2,rgba(11,122,67,.12));margin:8px 0 4px;white-space:normal}.tqui .ic{flex:none;color:var(--acf)}' +
    // stemmi nei tornei: logo vero se c'è, altrimenti iniziali su un colore fisso per nome
    '.tcr{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font:700 11px/1 var(--num);color:#fff;letter-spacing:.02em;overflow:hidden}img.tcr{object-fit:contain;background:#fff;padding:2px;box-sizing:border-box}' +
    // Partite "Tabellino": casa a sinistra, ospite a destra, punteggio al centro (dic 2026, scelta di Manu)
    '.tsb{display:grid;grid-template-columns:minmax(0,1fr) 30px 74px 30px minmax(0,1fr);align-items:center;gap:6px;padding:11px 0;border-bottom:1px solid var(--bd)}.tsb:last-child{border-bottom:0}' +
    '.tsb .n{font-weight:600;font-size:13.5px;line-height:1.15;overflow-wrap:anywhere}.tsb .n.h{text-align:right}.tsb .n.w{font-weight:800}.tsb .n.l{color:var(--mu)}' +
    '.tsb .sc{font:700 21px/1.2 var(--num);text-align:center;background:var(--bg);border:1px solid var(--bd);border-radius:10px;padding:3px 0;letter-spacing:.06em;white-space:nowrap}.tsb .sc.tbd2{font-size:14px;color:var(--mu);letter-spacing:0}' +
    '.tsb.me{background:linear-gradient(90deg,color-mix(in srgb,var(--acf) 14%,transparent),transparent 60%);margin:0 -14px;padding:11px 14px 11px 11px;border-left:3px solid var(--acf)}' +
    '.tsb .sbd{grid-column:1/-1;display:flex;justify-content:center;align-items:center;gap:6px;flex-wrap:wrap;color:var(--mu);font-size:11.5px;text-align:center}.tsb .sbd{margin-top:2px}.tsb .sbd button{min-height:32px;padding:4px 12px;font-size:12px;border-radius:9px}' +
    '@media (max-width:360px){.tsb{grid-template-columns:minmax(0,1fr) 24px 62px 24px minmax(0,1fr);gap:4px}.tsb .tcr{width:24px;height:24px;font-size:9px}.tsb .sc{font-size:18px}}' +
    '.tdh{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:12px 0 6px;border-bottom:1px solid var(--bd)}.tdh b{font:italic 700 15px var(--num);text-transform:uppercase;letter-spacing:.05em}' +
    '.tpill{flex:none;font-size:11px;font-weight:700;padding:2px 8px;border-radius:99px;background:color-mix(in srgb,#34d399 18%,transparent);color:#10b981}.tpill.no{background:color-mix(in srgb,var(--dg) 18%,transparent);color:var(--dg)}' +
    '.tups{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:0 -14px 4px;padding:0 14px 6px}.tups::-webkit-scrollbar{display:none}' +
    '.tup{flex:0 0 180px;background:var(--sf);border:1px solid var(--bd);border-radius:16px;padding:10px 12px;display:flex;flex-direction:column;gap:5px}.tup .t{font:700 11px var(--num);letter-spacing:.08em;text-transform:uppercase;color:var(--mu)}' +
    '.tup .r{display:flex;align-items:center;gap:8px;font-weight:700;font-size:14px;min-width:0}.tup .r span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tup .tcr{width:24px;height:24px;font-size:9px}.tup .vs{font:italic 700 11px var(--num);opacity:.6;padding-left:32px}' +
    '.tup.me{background:linear-gradient(160deg,color-mix(in srgb,var(--acf) 90%,#fff),color-mix(in srgb,var(--acf) 70%,#000));color:var(--on);border-color:transparent}.tup.me .t{color:inherit;opacity:.75}' +
    // Tabellone "TV": stemmi, gol del vincente evidenziati, percorso della propria squadra colorato, finale con coppa
    '.tbc{width:188px}.tbx{background:linear-gradient(180deg,color-mix(in srgb,var(--tx) 3%,var(--sf)),var(--sf));border-radius:14px;box-shadow:0 10px 24px -16px rgba(0,0,0,.6)}' +
    '.tbx .tbr2{padding:6px 8px;gap:7px}.tbx .tbr2>.tcr{flex:none;width:20px;height:20px;font-size:8px}.tbx .tbr2 b{font-size:16px;min-width:22px;text-align:center;border-radius:6px;padding:0 3px}' +
    '.tbx .tw{background:color-mix(in srgb,var(--acf) 8%,transparent)}.tbx .tw b{background:var(--acf);color:var(--on)}.tbx .tpe{font-size:10px;color:var(--mu);text-align:center;padding:2px 6px 3px;border-top:1px solid var(--bd)}' +
    '.tbc .tbt{font:italic 700 13px var(--num);letter-spacing:.1em}' +
    '.tbc:not(:last-child) .tbm.go::after,.tbc:not(:first-child) .tbm.gi::before{border-color:var(--acf);opacity:1}' +
    '.tbx.cup{border-color:var(--acf);box-shadow:0 0 30px -8px color-mix(in srgb,var(--acf) 70%,transparent)}.tbc .tbt.tcup{color:var(--acf);display:flex;align-items:center;justify-content:center;gap:5px}.tcup .ic{width:15px;height:15px}';
  document.head.appendChild(css);

  // zona di arrivo in classifica: Memorial 1ª–4ª Gold-Silver, 5ª–8ª Bronze-Copper; negli altri tornei le qualificate
  // Più fasi a gironi: colore del girone della fase dopo in cui va ogni squadra (se la fase dopo c'è già, i gironi veri;
  // se no, con tutte che passano, la previsione «per classifica»: prima metà delle posizioni nel girone A, il resto nel B)
  function nxZones(o) {
    if (o.__ph == null || !o.__nx || !o.__root) return null;
    const nx = (o.__root.fasi || [])[o.__ph];
    if (nx && nx.groups) {
      const v = phView(o.__root, o.__ph + 1), gl = GLn(v), by = {};
      if (gl.length < 2) return null;
      gl.forEach((g, k) => v.groups[g].forEach(n => { by[nn(n)] = ' z' + Math.min(4, k + 1); }));
      return { by, leg: gl.slice(0, 4).map((g, k) => ({ z: ' z' + (k + 1), t: (gCus(v, g) || 'Girone ' + g) + ' ' + phNella(o, o.__ph + 1).replace(/^nella /, 'della ').replace(/^in /, 'di ') })) };
    }
    if (qOf(o)) return null;
    const max = Math.max(0, ...GLn(o).map(g => o.groups[g].length)), per = Math.ceil(max / 2);
    if (max < 2) return null;
    return { pos: per, leg: [{ z: ' z1', t: 'Dalla 1ª alla ' + per + 'ª: girone A ' + phNella(o, o.__ph + 1).replace(/^nella /, 'della ').replace(/^in /, 'di ') }, { z: ' z2', t: 'Dalla ' + (per + 1) + 'ª in giù: girone B' }] };
  }
  const zone = (o, i, n, nz) => fmtOf(o) === 'memorial' ? (i < 4 ? ' z1' : i < 8 ? ' z2' : '')
    : nz ? (nz.by ? (nz.by[nn(n)] || '') : (i < nz.pos ? ' z1' : ' z2'))
    : (qOf(o) && i < qOf(o) ? ' z1' : '');
  const stRows = (o, g, full) => {
    const rows = standings(o, g), nz = nxZones(o), cut = fmtOf(o) === 'memorial' ? 4 : nz && nz.pos ? nz.pos : qOf(o), lk = shLinked(o);
    return '<table class="trt"><thead><tr><th>#</th><th class="l">Squadra</th><th>G</th><th>V</th><th>N</th><th>P</th>' + (full ? '<th class="w x">GF</th><th class="w x">GS</th>' : '') + '<th class="w">DR</th><th class="w">Pt</th></tr></thead><tbody>' +
      rows.map((r, i) => '<tr class="' + (norm(r.n) === norm(o.mine) ? 'me' : '') + (cut && i === cut - 1 && i < rows.length - 1 ? ' cut' : '') + '"><td><span class="tz' + zone(o, i, r.n, nz) + '">' + (i + 1) + '</span></td><td class="l">' + E(r.n) + (lk[norm(r.n)] ? ' <span title="Squadra registrata nell’app" style="color:var(--acf)">●</span>' : '') + '</td><td>' + r.g + '</td><td>' + r.v + '</td><td>' + r.p + '</td><td>' + r.s + '</td>' +
        (full ? '<td class="x">' + r.gf + '</td><td class="x">' + r.ga + '</td>' : '') + '<td>' + (r.gf - r.ga > 0 ? '+' : '') + (r.gf - r.ga) + '</td><td><b>' + r.pt + '</b></td></tr>').join('') + '</tbody></table>';
  };

  // la fase più avanzata (fino a quella in corso) in cui c'è la mia squadra
  function mineView(o) {
    const me = norm(o.mine); if (!me) return null;
    for (let i = phView(o).__ph; i >= 0; i--) { const v = phView(o, i); if (GL(v).some(g => (v.groups[g] || []).some(y => norm(y) === me))) return v; }
    return null;
  }
  // classifiche dei miei gironi, per la scheda "Classifiche" (in cima alla vista "Squadra")
  window.trClsPick = id => { st().cls = id; R(); };
  window.torneoClassifica = function () {
    if (X()) return '';
    const items = tourList().map(o0 => {
      if (!o0.mine) return null;
      const o = mineView(o0); if (!o) return null;
      const g = GL(o).find(x => o.groups && o.groups[x] && o.groups[x].some(y => norm(y) === norm(o.mine))); return g ? { o, g } : null;
    }).filter(Boolean);
    if (!items.length) return '';
    const cur = items.find(i => i.o.id === st().cls) || items[0], o = cur.o, g = cur.g;
    const chips = items.length > 1 ? '<select aria-label="Scegli il torneo" style="width:100%;margin-bottom:8px" onchange="trClsPick(this.value)">' + items.map(i => '<option value="' + E(i.o.id) + '"' + (i === cur ? ' selected' : '') + '>' + E(i.o.name) + '</option>').join('') + '</select>' : '';
    return chips + '<div class="card" style="padding:10px 10px 6px"><b>' + E(o.name) + (o.__nf > 1 ? ' · ' + E(phName(o.__ph, o)) : '') + (GLn(o).length > 1 ? ' · ' + E(gL(o, g)) : '') + '</b><div style="overflow-x:auto">' + stRows(o, g, false) +
      '</div><p style="margin:8px 0 4px"><button class="s" onclick="trOpen();trPick(\'' + E(o.id) + '\')">' + ic('trophy') + ' Apri il torneo</button></p></div>';
  };

  // ---------- riquadro nella pagina principale (solo con un torneo in corso) ----------
  const myCat = k => { const m = /^(?:Q|S|F)(GOLD|SILVER|BRONZE|COPPER)/.exec(k); return m ? m[1] : null; };
  function homeItem(o) {
    if (!o.mine) return null;
    const root = o; o = phView(o);
    const me = norm(o.mine), inN = n => n && ((n.h && norm(n.h) === me) || (n.a && norm(n.a) === me));
    const apps = (S.matches || []).filter(m => m.tid === S.tid && norm(m.tourn) === norm(o.name));
    const anyRes = (root.res || []).length || (root.fasi || []).length || Object.keys(o.ko || {}).length || apps.length;
    if (!anyRes) return null;                                            // non ancora iniziato
    if (apps.length) {                                                   // nessuna partita nell'ultimo mese e niente in programma: torneo lasciato a metà
      const lim = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
      if (!apps.some(m => !m.played || (m.date || '') >= lim)) return null;
    }
    const gl = GLn(o), myG = gl.find(g => o.groups[g].some(y => norm(y) === me));
    const groupsOpen = gl.length && gl.some(g => !gdone(o, g));
    if (groupsOpen || !hasKo(o)) {
      if (!myG) return null;
      if (!hasKo(o) && !groupsOpen && !o.__nx) return null;              // campionato concluso (con un'altra fase in arrivo resta visibile)
      return { o, ph: 'g', g: myG };
    }
    let N, keys, finals;
    if (fmtOf(o) === 'memorial') { N = bracketMemorial(o); keys = Object.keys(N); finals = keys.filter(k => k[0] === 'F'); }
    else { const B = bracketGeneric(o); if (!B.rounds.length) return null; N = B.N; keys = B.rounds.flatMap(r => r.keys); finals = B.rounds[B.rounds.length - 1].keys; }
    if (finals.every(k => N[k] && N[k].w)) return null;                 // tutte le finali giocate: torneo finito
    const mine = keys.filter(k => inN(N[k]));
    return { o, ph: 'b', N, last: mine.length ? mine[mine.length - 1] : null };
  }
  // Tappe del torneo: fatte (spunta), quella in corso (cerchio verde) e quelle future
  function stepsHtml(names, cur, curDone) {
    return '<div class="tstp" role="list" aria-label="Tappe del torneo">' + names.map((n, i) => {
      const st = i < cur || (i === cur && curDone) ? 'ok' : i === cur ? 'now' : '';
      return (i ? '<i class="ln' + (i <= cur ? ' ok' : '') + '"></i>' : '') + '<div class="st ' + st + '" role="listitem"' + (st === 'now' ? ' aria-current="step"' : '') + '><i class="d">' + (st === 'ok' ? ic('check') : '') + '</i><span>' + E(n) + '</span></div>';
    }).join('') + '</div>';
  }
  function tourSteps(o, it) {
    if (fmtOf(o) === 'memorial') {
      const names = ['Gironi', 'Ottavi', 'Quarti', 'Semi', 'Finale'];
      if (it.ph === 'g') return stepsHtml(names, 0, false);
      const k = it.last || '', n = k ? it.N[k] : null, cur = /^O/.test(k) ? 1 : /^Q/.test(k) ? 2 : /^S/.test(k) ? 3 : /^F/.test(k) ? 4 : 1;
      return stepsHtml(names, cur, !!(n && n.w));
    }
    const B = it.ph === 'g' || !hasKo(o) ? null : bracketGeneric(o);
    const rn = B ? B.rounds.map(r => String(r.title).replace(/ di finale$/, '').replace(/^Semifinali$/, 'Semi')) : [];
    const gn = !hasGroups(o) ? [] : o.__nf > 1 ? Array.from({ length: o.__nf }, (_, i) => phName(i, o)) : ['Gironi'];
    const names = gn.concat(rn.length ? rn : hasKo(o) ? ['Fase finale'] : []);
    if (names.length < 2) return '';
    if (it.ph === 'g') return stepsHtml(names, o.__ph || 0, false);
    const ri = B ? B.rounds.findIndex(r => r.keys.includes(it.last)) : -1, off = gn.length, n = it.last ? it.N[it.last] : null;
    return stepsHtml(names, Math.max(off, ri + off), !!(n && n.w));
  }
  // Palmarès per la carta dei dirigenti: i tornei conclusi e come è andata la propria squadra
  window.trPalmares = tid => {
    if (tid !== S.tid) return [];
    const out = [];
    tourList().forEach(o => {
      try {
        if (!o.mine) return;
        const me = norm(o.mine), root = o;
        o = lastV(o);
        if (o.__nx) return;                                             // mancano ancora fasi a gironi
        if (hasKo(o)) {
          let N, keys, finals;
          if (fmtOf(o) === 'memorial') { N = bracketMemorial(o); keys = Object.keys(N); finals = keys.filter(k => k[0] === 'F'); }
          else { const B = bracketGeneric(o); if (!B.rounds.length) return; N = B.N; keys = B.rounds.flatMap(r => r.keys); finals = B.rounds[B.rounds.length - 1].keys; }
          if (!finals.every(k => N[k] && N[k].w)) return;
          const mine = keys.filter(k => N[k] && ((N[k].h && norm(N[k].h) === me) || (N[k].a && norm(N[k].a) === me)));
          if (!mine.length) return;
          const k = mine[mine.length - 1], n = N[k], won = n.w && norm(n.w) === me;
          out.push({ name: o.name, txt: finals.includes(k) ? (won ? 'Vinto: ' : 'Finale persa: ') + n.title : 'Fuori: ' + n.title });
        } else if (hasGroups(o)) {
          if (GLn(o).some(x => !gdone(o, x))) return;
          const v = mineView(root) || o, gl = GLn(v), g = gl.find(x => v.groups[x].some(y => norm(y) === me));
          if (!g) return;
          const pos = standings(v, g).findIndex(r => norm(r.n) === me) + 1;
          if (pos) out.push({ name: o.name, txt: pos + 'º posto' + (gl.length > 1 ? ' · ' + gL(v, g) : '') + (v.__nf > 1 ? ' (' + phName(v.__ph, v) + ')' : '') });
        }
      } catch (e) {}
    });
    return out;
  };
  window.trHomeGo = (id, v, c, sel) => { trOpen(); const s = st(); const same = s.id === id; s.id = id; s.v = v; s.ph = null; if (!same) s.g = null; s.c = c || null; s.sel = sel || null; s.sx = {}; R(); };
  window.torneoHome = function () {
    if (X()) return '';
    let items = [];
    try { siteAuto(tourList()); } catch (e) { console.error(e); }
    try { items = tourList().map(o => { try { return homeItem(o); } catch (e) { console.error(e); return null; } }).filter(Boolean); } catch (e) { return ''; }
    return items.map(it => { try { return homeCard(it); } catch (e) { console.error(e); return ''; } }).join('');
  };
  function homeCard(it) {
    {
      const o = it.o, id = E(o.id), me = norm(o.mine);
      // Riquadro compatto: nome, tappe del torneo e una riga sulla propria squadra; il tabellone completo si apre toccandolo
      const card = (sub, v, c, opp2) => '<button class="card thc" onclick="trHomeGo(\'' + id + '\',\'' + v + '\',\'' + (c || '') + '\')">' +
        '<span class="thh"><span><span class="thk">Torneo in corso</span><b>' + E(o.name) + '</b></span>' + ic('chev') + '</span>' + tourSteps(o, it) +
        '<span class="ths">' + E(sub) + '</span>' + (opp2 ? '<span class="ths tho">' + E(opp2) + '</span>' : '') + '</button>';
      const head = (sub, v, c) => '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><div style="flex:1;min-width:0"><b>' + E(o.name) + '</b><div class="mu" style="white-space:normal">' + sub + '</div></div>' +
        '<button class="s" onclick="trHomeGo(\'' + id + '\',\'' + v + '\',\'' + (c || '') + '\')">' + ic('trophy') + ' Apri</button></div>';
      if (it.ph === 'g') {
        const rows = standings(o, it.g), pos = rows.findIndex(r => norm(r.n) === me) + 1, r = rows[pos - 1];
        const sub = (o.__nf > 1 ? phName(o.__ph, o) + (GLn(o).length > 1 ? ' · ' + gL(o, it.g) : '') : GLn(o).length > 1 ? 'Fase a gironi · ' + gL(o, it.g) : 'Classifica') + ' · ' + pos + 'ª su ' + rows.length + ' · ' + r.pt + ' pt in ' + r.g + (r.g === 1 ? ' partita' : ' partite');
        return card(sub, 'g', null);
      }
      const N = it.N, k = it.last, n = k ? N[k] : null;
      let sub = 'Fase finale', cols = null, extra = '', c = null, opp2 = '';
      if (n) {
        const opp = norm(n.h) === me ? n.a : n.h;
        if (n.w) sub = (norm(n.w) === me ? 'Vinta: ' : 'Persa: ') + n.title;
        else if (opp) { sub = n.title + (n.two ? (n.r ? ' · ritorno' : ' · andata') : '') + ' · contro'; opp2 = opp; }   // l'avversaria va a capo, così un nome lungo resta intero
        else sub = n.title + ' · avversaria da decidere';
      }
      if (fmtOf(o) === 'memorial') {
        c = k ? myCat(k) : null;
        if (c) {
          const q = 'Q' + c, out = /out/.test(k);
          cols = out ? [{ t: 'Semifinali', keys: ['S' + c + 'out1', 'S' + c + 'out2'] }, { t: 'Finale', keys: ['F' + c + 'out'] }]
            : [{ t: 'Quarti', keys: [q + '1', q + '4', q + '2', q + '3'] }, { t: 'Semifinali', keys: ['S' + c + 'off1', 'S' + c + 'off2'] }, { t: 'Finale', keys: ['F' + c + 'off'] }];
        } else if (n) {
          const gs = /^OGS/.test(k);
          extra = '<div style="max-width:260px">' + boxHtml(n, o, 'trHomeSel', true) + '</div><p class="mu" style="white-space:normal;margin:6px 0 4px">' + (gs ? 'Chi vince va nel tabellone Gold, chi perde nel Silver.' : 'Chi vince va nel tabellone Bronze, chi perde nel Copper.') + '</p>';
          c = 'OT';
        }
      } else {
        const B = bracketGeneric(o); cols = B.rounds.map(rd => ({ t: rd.title, keys: rd.keys }));
      }
      return card(sub, 'b', c, opp2);
    }
  }

  window.torneoBtn = function (t, mgr) {
    const n = tourList().length;
    if (!n && !mgr) return '';
    return '<button class="s plus" onclick="trOpen()" aria-label="Tornei">' + ic('trophy') + ' Torneo</button>';
  };

  function listView(list, mgr) {
    return '<h2 style="margin-top:4px">Tornei e campionati</h2>' + (list.length ? list.map(o => {
      const nres = (o.res || []).length;
      return '<div class="card tcard" style="cursor:pointer;display:flex;align-items:center;gap:12px" onclick="trPick(\'' + E(o.id) + '\')"><div class="crest">' + ic('trophy') + '</div><div class="mid"><b class="hd" style="font-size:20px">' + E(o.name) + '</b><div class="mu" style="white-space:normal">' + E(fmtText(o)) + (nres ? ' · ' + nres + ' risultati' : '') + '</div></div>' + ic('chev') + '</div>';
    }).join('') : '<div class="card mu">Nessun torneo.</div>') +
      (mgr ? '<p><button class="p plus" onclick="trNew()">' + ic('plus') + ' Nuovo torneo</button></p>' : '');
  }

  // formato del torneo: calcio a 5, 7, 8 o 11 e minuti per tempo (vuoto = 25, 45 nel calcio a 11)
  function sizeFields(cur, half, onSize, onHalf, hid) {
    // pallanuoto: niente scelta del formato (si gioca sempre in 7), 4 tempi da 8 minuti se non indicato
    if (SPORT === 'pallanuoto') return '<p class="mu" style="white-space:normal">Pallanuoto: 7 in acqua (portiere + 6), 4 tempi.</p>' +
      '<label for="' + hid + '">Minuti per tempo (facoltativo)</label><input id="' + hid + '" type="number" min="1" max="60" inputmode="numeric" placeholder="8" value="' + E(half || '') + '"' + (onHalf ? ' oninput="' + onHalf + '"' : '') + '>';
    return '<label>Si gioca a</label><div class="seg" role="radiogroup" id="' + hid + '-sz">' + SIZES.map(n => '<button type="button" role="radio" data-n="' + n + '" aria-checked="' + (n === cur) + '" class="' + (n === cur ? 'on' : '') + '" onclick="' + onSize + '">' + n + '</button>').join('') + '</div>' +
      '<p class="mu" style="white-space:normal">Le partite di questo torneo useranno da sole i moduli, la formazione e il campo del calcio a ' + cur + '.</p>' +
      '<label for="' + hid + '">Minuti per tempo (facoltativo)</label><input id="' + hid + '" type="number" min="1" max="60" inputmode="numeric" placeholder="' + (cur === 11 ? 45 : 25) + '" value="' + E(half || '') + '"' + (onHalf ? ' oninput="' + onHalf + '"' : '') + '>';
  }
  window.trSetSz = n => { const cur = T(); if (!cur || !sizeOk(n)) return; st().sz = +n; document.querySelectorAll('#tr-shm-sz button').forEach(b => { const on = +b.dataset.n === +n; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); };
  function setupView(canBack) {
    const w = sw(), fm = w.fm;
    const chip = (k, n) => '<button class="chip' + (fm === k ? ' on' : '') + '" onclick="trSwFm(\'' + k + '\')">' + n + '</button>';
    const ta = (g, ph) => '<label for="tr-g' + g + '">' + ph + '</label><textarea id="tr-g' + g + '" rows="5" style="width:100%" oninput="trSwG(\'' + g + '\',this.value)">' + E(w.tg[g] || '') + '</textarea>';
    const desc = { league: 'Un solo girone con tutte le squadre. Classifica a punti, con la possibilità di altre fasi a gironi e di una fase finale.', groups: 'Più gironi, con la possibilità di altre fasi a gironi e di una fase finale a eliminazione diretta.', ko: 'Solo eliminazione diretta, senza gironi: gli accoppiamenti seguono l’ordine delle teste di serie.', memorial: 'Quattro gironi da otto, poi ottavi, quarti, semifinali Play Off/Play Out e finali nelle categorie Gold, Silver, Bronze e Copper.' }[fm];
    const ng = fm === 'league' ? 1 : fm === 'memorial' ? 4 : Math.min(8, Math.max(2, +w.ng || 2));
    let body = '';
    if (fm === 'ko') body = '<label for="tr-list">Squadre (una per riga, la prima è la testa di serie n. 1)</label><textarea id="tr-list" rows="8" style="width:100%" oninput="trSw(\'list\',this.value)">' + E(w.list || '') + '</textarea>';
    else {
      if (fm === 'memorial') body += '<p><button class="s" onclick="trPreset()">Compila con il Memorial Stefanelli 2026</button></p>';
      if (fm === 'groups') body += '<label for="tr-ng">Numero di gironi</label><select id="tr-ng" onchange="trSwR(\'ng\',this.value)">' + [2, 3, 4, 5, 6, 7, 8].map(n => '<option' + (n === ng ? ' selected' : '') + '>' + n + '</option>').join('') + '</select>';
      if (fm !== 'memorial') {
        const nf = Math.min(4, Math.max(1, +w.nf || 1));
        body += '<label for="tr-nf">Fasi a gironi</label><select id="tr-nf" onchange="trSwR(\'nf\',this.value)">' + [1, 2, 3, 4].map(n => '<option value="' + n + '"' + (n === nf ? ' selected' : '') + '>' + (n === 1 ? 'Una sola fase' : n + ' fasi') + '</option>').join('') + '</select>' +
          (nf > 1 ? '<p class="mu" style="white-space:normal">Qui sotto scrivi le squadre della 1ª fase. Quando è finita, dal torneo prepari la 2ª fase: l’app ti propone già le squadre qualificate da mettere nei nuovi gironi. Dopo l’ultima fase puoi fare l’eliminazione diretta.</p>' : '');
        body += '<label for="tr-lg">Partite tra le squadre dello stesso girone</label><select id="tr-lg" onchange="trSwR(\'legs\',this.value)"><option value="1"' + (+w.legs !== 2 ? ' selected' : '') + '>Solo andata</option><option value="2"' + (+w.legs === 2 ? ' selected' : '') + '>Andata e ritorno</option></select>' +
          '<label for="tr-q">' + (+w.nf > 1 ? (fm === 'league' ? 'Quante squadre passano alla 2ª fase (0 = tutte)' : 'Quante squadre per girone passano alla 2ª fase (0 = tutte)') : fm === 'league' ? 'Quante squadre passano alla fase finale (0 = nessuna, è solo un campionato)' : 'Quante squadre per girone passano alla fase finale a eliminazione diretta (0 = nessuna)') + '</label><input id="tr-q" type="number" min="0" max="16" inputmode="numeric" value="' + E(w.q || 0) + '" oninput="trSw(\'q\',this.value)">';
      }
      for (let i = 0; i < ng; i++) body += ta(LET[i], ng === 1 ? 'Squadre (una per riga)' : 'Girone ' + LET[i] + ' (una squadra per riga)');
    }
    return joinCard() + siteNewCard() + '<div class="card"><h3>Nuovo torneo</h3><div class="csl">' + chip('league', 'Campionato') + chip('groups', 'Più gironi') + chip('ko', 'Eliminazione diretta') + chip('memorial', 'Memorial') + '</div>' +
      '<p class="mu" style="white-space:normal">' + desc + '</p>' +
      '<label for="tr-name">Nome del torneo</label><input id="tr-name" maxlength="80" placeholder="es. Campionato CSI 2026/27" value="' + E(w.name || '') + '" oninput="trSw(\'name\',this.value)">' +
      sizeFields(sizeOk(w.size) || teamSize(team()), w.half, 'trSwSz(this.dataset.n)', 'trSw(\'half\',this.value)', 'tr-hm') +
      '<p class="mu" style="white-space:normal">Per far entrare da sole le partite della tua squadra, usa questo stesso nome nel campo «Torneo / campionato» quando crei le partite. Le squadre si possono aggiungere o correggere più avanti, in Impostazioni.</p>' +
      body + '<p style="margin-top:12px"><button class="p" onclick="trCreate()">Crea il torneo</button>' + (canBack ? ' <button class="s" onclick="trList()">Annulla</button>' : '') + '</p></div>';
  }

  // ---------- fase successiva a gironi ----------
  // squadre proposte: le prime q di ogni girone (0 = tutte). Da un girone unico si va a blocchi (1ª-4ª nel girone A, 5ª-8ª nel B…),
  // da più gironi "a serpentina", così le squadre dello stesso girone finiscono in gironi diversi.
  // mode 'blk' = per posizione: le migliori nel girone A, le successive nel B… (con più gironi: prima tutte le prime, poi le seconde…,
  // a pari posizione conta chi ha più punti, poi differenza reti e gol fatti); 'snk' = a serpentina, gironi mischiati
  function propose(o, ng, mode) {
    const gl = GLn(o), q = qOf(o), seeds = [], out = {};
    const tabs = gl.map(g => standings(o, g));
    const max = Math.max(0, ...tabs.map(t => t.length)), lim = q > 0 ? q : max;
    const posOf = {};
    for (let pos = 0; pos < lim; pos++) tabs.map(t => t[pos]).filter(Boolean).sort((x, y) => y.pt - x.pt || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf).forEach(r => { seeds.push(r.n); posOf[r.n] = pos; });
    for (let i = 0; i < ng; i++) out[LET[i]] = [];
    if ((mode || (gl.length === 1 ? 'blk' : 'snk')) === 'blk') {
      // girone unico prima: a blocchi in ordine di classifica. Più gironi prima: per posizione, così tutte le quinte stanno
      // insieme (con 10, 9 e 9 squadre: dalla 1ª alla 5ª di ogni girone nel girone A, dalla 6ª in giù nel B)
      if (gl.length === 1) { const per = Math.ceil(seeds.length / ng); seeds.forEach((n, i) => out[LET[Math.min(ng - 1, Math.floor(i / per))]].push(n)); }
      else { const per = Math.ceil(lim / ng); seeds.forEach(n => out[LET[Math.min(ng - 1, Math.floor(posOf[n] / per))]].push(n)); }
    }
    else seeds.forEach((n, i) => { const row = Math.floor(i / ng), c = i % ng; out[LET[row % 2 ? ng - 1 - c : c]].push(n); });
    Object.keys(out).forEach(g => { out[g] = out[g].join('\n'); });
    return out;
  }
  window.trNxOpen = () => {
    const o = T(); if (!o) return;
    const pg = GLn(o).length, ng = pg > 3 ? Math.floor(pg / 2) : 2;
    const mode = pg > 1 ? 'snk' : 'blk';
    st().nx = { ng, legs: legsOf(o), q: 0, mode, name: phCus(o.__ph + 1, o), tg: propose(o, ng, mode) }; R();
  };
  window.trNxClose = () => { st().nx = null; R(); };
  window.trNxR = (f, v) => {
    const w = st().nx; if (!w) return;
    if (f === 'ng') { w.ng = Math.min(8, Math.max(1, +v || 1)); w.tg = propose(T(), w.ng, w.mode); R(); }
    else if (f === 'mode') { w.mode = v === 'blk' ? 'blk' : 'snk'; w.tg = propose(T(), w.ng, w.mode); R(); }
    else w[f] = f === 'name' ? v : (+v || 0);
  };
  window.trNxGn = (g, v) => { const w = st().nx; if (w) (w.gn = w.gn || {})[g] = v; };
  window.trNxG = (g, v) => { const w = st().nx; if (w) w.tg[g] = v; };
  window.trNxCreate = () => {
    const v = T(), w = st().nx; if (!v || !w) return;
    const groups = {};
    for (let i = 0; i < w.ng; i++) { const g = LET[i], l = lines(w.tg[g]); if (l.length < 2) return toast((w.ng > 1 ? 'Il girone ' + g : 'Il girone') + ' deve avere almeno 2 squadre (una per riga).'); groups[g] = l; }
    const all = Object.values(groups).flat().map(norm);
    if (new Set(all).size !== all.length) return toast('Una squadra compare due volte.');
    const known = new Set(allTeams(v).map(norm)), alien = Object.values(groups).flat().filter(n => !known.has(norm(n)));
    if (alien.length) return toast('Queste squadre non sono ' + phNella(v, v.__ph) + ': ' + alien.join(', ') + '. Controlla i nomi.');
    const minSize = Math.min(...Object.values(groups).map(l => l.length));
    const q = Math.min(Math.max(0, +w.q || 0), minSize);
    const d = new Date(), from = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const root = clone(Tr()); const gn = {}; if (w.ng > 1) Object.keys(groups).forEach(g => { const n = fnClean((w.gn || {})[g]).slice(0, 30); if (n) gn[g] = n; });
    root.fasi = (root.fasi || []).concat([{ groups, res: [], force: {}, legs: +w.legs === 2 ? 2 : 1, q, gn, from }]);
    root.nf = Math.max(nfOf(root), root.fasi.length + 1);
    { const nm = fnClean(w.name), a = (root.fnames || []).slice(); a[root.fasi.length] = nm; for (let i = 0; i < a.length; i++) a[i] = a[i] || ''; if (a.some(Boolean)) root.fnames = a; else delete root.fnames; }
    const s = st(); s.nx = null; s.ph = root.fasi.length; s.g = null; s.gd = null; s.dn = null; s.v = 'g';
    save(root);
    toast(cap(phLa(root, root.fasi.length)) + ' creata', true);
  };
  window.trDelPh = () => {
    const v = T(); if (!v || !v.__ph || v.__ph !== v.__n - 1) return;
    ask({ title: 'Eliminare ' + phLa(v, v.__ph) + '?', msg: 'Spariscono i suoi gironi e i risultati inseriti. Le fasi precedenti restano come sono.', ok: 'Elimina', danger: 1, fn: () => {
      const root = clone(Tr()); root.fasi = (root.fasi || []).slice(0, v.__ph - 1);
      const s = st(); s.ph = null; s.g = null; s.v = 'g';
      save(root);
    } });
  };
  function nextCard(o) {
    if (!o.__nx || o.__ph !== o.__n - 1) return '';
    const nx = phName(o.__ph + 1, o), nxLa = phLa(o, o.__ph + 1), w = st().nx, done = GLn(o).every(g => gdone(o, g)), last = o.__ph + 1 === o.__nf - 1;
    if (!w) return '<div class="card"><h3>' + E(phCus(o.__ph + 1, o) || nx + ' a gironi') + '</h3><p class="mu" style="white-space:normal">' +
      (done ? cap(phLa(o, o.__ph)) + ' è conclusa: prepara ' + nxLa + ' con le squadre qualificate.' : 'Quando ' + phLa(o, o.__ph) + ' è finita, prepara qui ' + nxLa + ': ti propongo già le squadre qualificate, divise nei nuovi gironi.') +
      '</p><p style="margin:0"><button class="' + (done ? 'p' : 's') + '" onclick="trNxOpen()">' + ic('plus') + ' Prepara ' + nxLa + '</button></p></div>';
    const ta = g => (w.ng > 1 ? '<label for="tr-ngn' + g + '">Nome del girone ' + g + ' (facoltativo)</label><input id="tr-ngn' + g + '" maxlength="30" placeholder="Girone ' + g + ', es. ' + (g === 'A' ? 'Gold' : g === 'B' ? 'Silver' : 'Bronze') + '" value="' + E((w.gn || {})[g] || '') + '" oninput="trNxGn(\'' + g + '\',this.value)">' : '') +
      '<label for="tr-n' + g + '">' + (w.ng > 1 ? 'Squadre del girone ' + g + ' (una per riga)' : 'Squadre (una per riga)') + '</label><textarea id="tr-n' + g + '" rows="5" style="width:100%" oninput="trNxG(\'' + g + '\',this.value)">' + E(w.tg[g] || '') + '</textarea>';
    let tas = ''; for (let i = 0; i < w.ng; i++) tas += ta(LET[i]);
    return '<div class="card" id="tr-nx"><h3>Prepara ' + nxLa + '</h3>' +
      (done ? '' : '<p style="white-space:normal;color:var(--dg)"><b>Attenzione:</b> ' + phLa(o, o.__ph) + ' non è ancora conclusa, le squadre proposte seguono la classifica di adesso.</p>') +
      '<label for="tr-nnm">Nome della fase (facoltativo)</label><input id="tr-nnm" maxlength="40" placeholder="' + (o.__ph + 2) + 'ª fase, es. Poule scudetto" value="' + E(w.name || '') + '" oninput="trNxR(\'name\',this.value)">' +
      '<label for="tr-nng">Numero di gironi</label><select id="tr-nng" onchange="trNxR(\'ng\',this.value)">' + [1, 2, 3, 4, 5, 6, 7, 8].map(n => '<option value="' + n + '"' + (n === w.ng ? ' selected' : '') + '>' + (n === 1 ? 'Girone unico' : n + ' gironi') + '</option>').join('') + '</select>' +
      (w.ng > 1 ? '<label for="tr-nmd">Come dividere le squadre</label><select id="tr-nmd" onchange="trNxR(\'mode\',this.value)"><option value="blk"' + (w.mode === 'blk' ? ' selected' : '') + '>Per classifica (le prime nel girone A)</option><option value="snk"' + (w.mode !== 'blk' ? ' selected' : '') + '>Mischiate (a serpentina)</option></select>' : '') +
      '<label for="tr-nlg">Partite tra le squadre dello stesso girone</label><select id="tr-nlg" onchange="trNxR(\'legs\',this.value)"><option value="1"' + (+w.legs !== 2 ? ' selected' : '') + '>Solo andata</option><option value="2"' + (+w.legs === 2 ? ' selected' : '') + '>Andata e ritorno</option></select>' +
      '<label for="tr-nq">' + (last ? 'Quante squadre per girone passano poi alla fase finale a eliminazione diretta (0 = nessuna)' : 'Quante squadre per girone passano poi ' + phAlla(o, o.__ph + 2) + ' (0 = tutte)') + '</label><input id="tr-nq" type="number" min="0" max="16" inputmode="numeric" value="' + E(w.q || 0) + '" oninput="trNxR(\'q\',this.value)">' +
      '<p class="mu" style="white-space:normal">Ho messo le squadre qualificate' + (qOf(o) ? ' (le prime ' + qOf(o) + (GLn(o).length > 1 ? ' di ogni girone' : '') + ')' : '') + ' nei nuovi gironi. Puoi spostarle tra un girone e l’altro cambiando le righe.</p>' + tas +
      '<p style="margin-top:12px"><button class="p" onclick="trNxCreate()">Crea ' + nxLa + '</button> <button class="s" onclick="trNxClose()">Annulla</button></p></div>';
  }

  function groupsView(o, mgr, part) {
    lgFor(o);
    const gl = GLn(o), s = st(), g = gl.includes(s.g) ? s.g : (gl[0] || 'A'), done = gdone(o, g), multi = gl.length > 1, two = legsOf(o) === 2;
    const meN = nn(o.mine || (team() && team().name)), isMe = r => !!meN && (nn(r.h) === meN || nn(r.a) === meN);
    const chips = multi ? '<div class="csl">' + gl.map(x => '<button class="chip' + (x === g ? ' on' : '') + '" onclick="trGo(null,\'' + x + '\')">' + E(gL(o, x)) + '</button>').join('') + '</div>' : '';
    const nxt = o.__nx ? phAlla(o, o.__ph + 1) : 'alla fase finale', goOn = hasKo(o) || o.__nx;
    const cut = fmtOf(o) === 'memorial' ? 'Le prime 4 vanno agli ottavi Gold-Silver, dalla 5ª all’8ª agli ottavi Bronze-Copper. ' : (qOf(o) ? 'Le prime ' + qOf(o) + ' passano ' + nxt + '. ' : '');
    const tbl = '<div class="card" style="padding:6px 10px;overflow-x:auto">' + stRows(o, g, true) + '</div><p class="mu" style="white-space:normal">' + (o.sh && Object.keys(shLinked(o)).length ? '<span style="color:var(--acf)">●</span> = squadra registrata nell’app, le sue partite entrano da sole. ' : '') + cut + 'A parità di punti: differenza reti, poi gol fatti. ' +
      (o.__nx ? (done ? 'Girone concluso.' : '') : hasKo(o) ? (done ? 'Girone concluso.' : 'Il tabellone usa questo girone solo quando tutte le partite sono inserite' + (mgr ? ', oppure se lo segni come concluso.' : '.')) : '') + '</p>';
    const force = mgr && goOn ? '<p><button class="s" onclick="trForce(\'' + g + '\')">' + ((o.force && o.force[g]) ? 'Riapri il girone' : 'Segna il girone come concluso') + '</button></p>' : '';
    const mine = mgr && !o.mine ? '<div class="card"><b>Qual è la tua squadra?</b><p class="mu" style="white-space:normal">Scegliila: le tue partite registrate nell’app con il nome «' + E(o.name) + '» entreranno da sole nelle classifiche.</p><select onchange="trMine(this.value)"><option value="">Scegli…</option>' +
      gl.map(x => '<optgroup label="' + (multi ? E(gL(o, x)) : 'Squadre') + '">' + o.groups[x].map(n => '<option>' + E(n) + '</option>').join('') + '</optgroup>').join('') + '</select></div>' : '';
    const names = o.groups[g], man0 = o.res || [], inGr = n => names.some(x => norm(x) === norm(n));
    const ed = Number.isInteger(s.ed) && man0[s.ed] && inGr(man0[s.ed].h) && inGr(man0[s.ed].a) ? man0[s.ed] : null;
    const fv = s.fd && s.fd.k === dayKey(o, g) + '|' + (ed ? s.ed : '') ? s.fd.v : ed;   // quello che si sta scrivendo, altrimenti il risultato da modificare
    const opts = cur => names.map(n => '<option' + (cur && norm(cur) === norm(n) ? ' selected' : '') + '>' + E(n) + '</option>').join(''), iv = f => fv && fv[f] != null && fv[f] !== '' ? ' value="' + E(fv[f]) + '"' : '';
    const form = mgr ? '<div class="card" id="tr-form" oninput="trFormIn(\'' + g + '\')"' + (ed ? ' style="outline:2px solid var(--acf)"' : '') + '><h3>' + (ed ? 'Modifica il risultato' : 'Inserisci un risultato') + (multi ? ' · ' + E(gL(o, g)) : '') + '</h3>' + (ed ? '<input type="hidden" id="tr-ed" value="' + s.ed + '">' : '') +
      '<div class="row"><select id="tr-h"><option value="">Casa</option>' + opts(fv && fv.h) + '</select><select id="tr-a"><option value="">Ospite</option>' + opts(fv && fv.a) + '</select></div>' +
      '<div class="row" style="margin-top:8px"><input id="tr-gh" type="number" min="0" max="99" inputmode="numeric" placeholder="Gol casa"' + iv('gh') + '><input id="tr-ga" type="number" min="0" max="99" inputmode="numeric" placeholder="Gol ospite"' + iv('ga') + '></div>' +
      '<div class="row" style="margin-top:8px"><input id="tr-dn" type="number" min="1" max="99" inputmode="numeric" placeholder="Giornata (facoltativa)"' + iv('dn') + '></div>' +
      '<div class="row" style="margin-top:8px"><input id="tr-dt" type="date" aria-label="Giorno (facoltativo)"' + iv('date') + '><input id="tr-tm" type="time" aria-label="Ora (facoltativa)"' + iv('time') + '></div><p style="margin:10px 0 0"><button class="p" onclick="trAddRes()">' + (ed ? 'Salva modifica' : 'Salva risultato') + '</button>' + (ed ? ' <button class="s" onclick="trEdCancel()">Annulla</button>' : '') + '</p>' +
      '<p class="mu" style="white-space:normal">' + (ed ? '' : 'Partita ancora da giocare? Lascia vuoti i gol e metti giorno e ora: comparirà in «Prossime partite». ') + (two ? 'Andata e ritorno: la stessa coppia con casa e ospite invertiti è un’altra partita; se esiste già lo stesso incontro, viene sostituito.' : 'Se esiste già il risultato di quella coppia, viene sostituito (si gioca solo l’andata).') + '</p></div>' : '';
    const upApp = appList(o).filter(r => !r.played && r.g === g), cal = calOf(o, g);
    const up = upApp.concat(cal.filter(r => !upApp.some(x => pairKey(o, x) === pairKey(o, r) && legsOf(o) === 1 || sameGame(o, x, r)))).sort((p, q) => upKey(p) < upKey(q) ? -1 : 1);
    const upH = up.length ? '<h2>Prossime partite' + (multi ? ' · ' + E(gL(o, g)) : '') + '</h2><div class="tups">' + up.map(r => '<div class="tup' + (isMe(r) ? ' me' : '') + '"' + (mgr && r.dn && !r.auto ? ' role="button" tabindex="0" style="cursor:pointer" onclick="trGd(\'' + g + '\',' + r.dn + ')"' : '') + '><span class="t">' + E(whenOf(r) || 'data da definire') + '</span>' +
      '<span class="r">' + tCr(r.h) + '<span>' + E(r.h) + '</span></span><span class="vs">vs</span><span class="r">' + tCr(r.a) + '<span>' + E(r.a) + '</span></span></div>').join('') + '</div>' : '';
    const list = gres(o, g).sort((p, q) => (q.date || '') < (p.date || '') ? -1 : (q.date || '') > (p.date || '') ? 1 : 0), man = o.res || [];
    const per = Math.max(1, Math.floor(names.length / 2));
    const rowH = r => {
      const i = r.auto ? -1 : man.findIndex(x => x.h === r.h && x.a === r.a && x.gh === r.gh && x.ga === r.ga);
      const cl = (x, y) => x > y ? ' w' : x < y ? ' l' : '';
      const sub = r.auto ? '<span>' + (r.date ? dmy(r.date) + ' · ' : '') + 'dalle partite dell’app</span>' : (mgr && i >= 0 ? '<button class="s" onclick="trEditRes(' + i + ')">Modifica</button><button class="s" onclick="trDelRes(' + i + ')">Elimina</button>' : (r.date ? '<span>' + dmy(r.date) + '</span>' : ''));
      return '<div class="tsb' + (isMe(r) ? ' me' : '') + '"><span class="n h' + cl(r.gh, r.ga) + '">' + E(r.h) + '</span>' + tCr(r.h) + '<span class="sc">' + r.gh + ' – ' + r.ga + '</span>' + tCr(r.a) + '<span class="n' + cl(r.ga, r.gh) + '">' + E(r.a) + '</span>' +
        (sub ? '<div class="sbd">' + sub + '</div>' : '') + '</div>';
    };
    const byDn = {}; list.forEach(r => { (byDn[r.dn || 0] = byDn[r.dn || 0] || []).push(r); });
    const calDn = {}; cal.forEach(r => { (calDn[r.dn || 0] = calDn[r.dn || 0] || []).push(r); });
    const calH = r => '<div class="tsb' + (isMe(r) ? ' me' : '') + '"><span class="n h">' + E(r.h) + '</span>' + tCr(r.h) + '<span class="sc" style="opacity:.6">' + E(r.time || 'vs') + '</span>' + tCr(r.a) + '<span class="n">' + E(r.a) + '</span>' +
      '<div class="sbd"><span>Da giocare' + (r.date ? ' · ' + dmy(r.date) : '') + '</span>' + (mgr ? '<button class="s" onclick="trDelCal(' + r.i + ')">Togli</button>' : '') + '</div></div>';
    const maxDn = Math.max(0, ...Object.keys(byDn).map(Number), ...Object.keys(calDn).map(Number));
    const dkeys = []; for (let d = 1; d <= maxDn; d++) dkeys.push(d); if (((byDn[0] || []).length || (calDn[0] || []).length) && maxDn) dkeys.push(0);
    const maxRes = Math.max(0, ...Object.keys(byDn).map(Number)), firstCal = Math.min(...Object.keys(calDn).map(Number).filter(d => d > 0));
    const sel = s.dn === 'all' ? 'all' : (dkeys.includes(s.dn) ? s.dn : (maxRes || (isFinite(firstCal) ? firstCal : 0) || 'all'));
    const incomplete = d => d > 0 && d <= maxRes && (byDn[d] || []).length + (calDn[d] || []).length < per;
    const dchips = dkeys.length ? '<div class="csl">' + ['all'].concat(dkeys).map(k => '<button class="chip' + (k === sel ? ' on' : '') + '" onclick="trDn(\'' + k + '\')">' + (k === 'all' ? 'Tutte' : (k === 0 ? 'Senza n.' : 'G' + k + (incomplete(k) ? ' !' : ''))) + '</button>').join('') + '</div>' : '';
    const dayBlock = d => {
      const arr = byDn[d] || [];
      const cs = (calDn[d] || []).map(calH).join('');
      if (d === 0) return arr.length || cs ? '<div class="tdh"><b>' + (maxDn ? 'Senza giornata' : 'Partite') + '</b><span class="mu">' + (arr.length + (calDn[0] || []).length) + ' partite</span></div>' + arr.map(rowH).join('') + cs : '';
      const miss = arr.length + (calDn[d] || []).length < per, senza = names.filter(n => !arr.some(r => nn(r.h) === nn(n) || nn(r.a) === nn(n)));
      return '<div class="tdh"><b>Giornata ' + d + '</b><span class="tpill' + (miss ? ' no' : '') + '">' + arr.length + '/' + per + (arr.length >= per ? ' ✓' : '') + '</span></div>' +
        (miss && !cs && senza.length && senza.length < names.length ? '<div class="mu" style="white-space:normal;padding-top:6px">Senza risultato: ' + senza.map(E).join(', ') + '</div>' : '') + arr.map(rowH).join('') + cs;
    };
    const shown = !dkeys.length ? [0] : (sel === 'all' ? dkeys : [sel]);
    const lstBody = shown.map(dayBlock).join('');
    const lst = list.length || cal.length ? '<h2>' + (list.length ? 'Risultati inseriti (' + list.length + ')' : 'Calendario') + '</h2>' + dchips + '<div class="card">' + lstBody + '</div>' : '';
    const imp = mgr ? pasteCard(o) : '';
    const nxZ = nxZones(o), legend = fmtOf(o) === 'memorial' ? '<div class="tzl"><span><i class="tz z1"></i>1ª–4ª: ottavi Gold-Silver</span><span><i class="tz z2"></i>5ª–8ª: ottavi Bronze-Copper</span></div>'
      : nxZ ? '<div class="tzl">' + nxZ.leg.map(l => '<span><i class="tz' + l.z + '"></i>' + E(l.t) + '</span>').join('') + '</div>'
      : (qOf(o) && goOn ? '<div class="tzl"><span><i class="tz z1"></i>Qualificate ' + nxt + '</span></div>' : '');
    if (part === 'p') return chips + (mgr ? (o.auto ? siteCard(o) : '') + lostCard(o) + dayCard(o, g, multi) + imp : '') + (upH || '') + (lst || (upH ? '' : '<div class="card mu">Ancora nessun risultato in questo girone.</div>')) + form;
    // legenda delle zone subito sotto la tabella, prima delle note
    return chips + tbl.replace('</div><p class="mu"', '</div>' + legend + '<p class="mu"') + force + mine + (mgr ? nextCard(o) : '');
  }

  function node2Html(n, mgr, close) {
    const ready = n.h && n.a, r = n.r, L = r ? r.legs : [null, null], k = n.key;
    const nm = (x, lab, win) => '<span class="' + (x ? (win ? 'w' : '') : 'ph') + '">' + E(x || lab) + '</span>';
    const leg = (i, t) => { const x = L[i]; return '<div class="mu" style="font-size:12px;margin-top:4px">' + t + ': ' + (x ? x.gh + '–' + x.ga + (x.ph != null ? ' (rigori ' + x.ph + '–' + x.pa + ')' : '') + (x.auto ? ' · dalla partita nell’app' : '') : 'da giocare') + '</div>'; };
    let h = '<div class="trk"><div class="mu" style="font-size:12px">' + E(n.title) + ' · andata e ritorno</div>' +
      '<div class="tm">' + nm(n.h, n.hl, n.w && n.w === n.h) + '<b>' + (r ? r.gh : '–') + (r && r.ph != null ? ' (' + r.ph + ')' : '') + '</b></div>' +
      '<div class="tm">' + nm(n.a, n.al, n.w && n.w === n.a) + '<b>' + (r ? r.ga : '–') + (r && r.pa != null ? ' (' + r.pa + ')' : '') + '</b></div>' +
      (r ? leg(0, 'Andata') + leg(1, 'Ritorno') : '') +
      '<p class="mu" style="white-space:normal;margin:6px 0 0">Conta la somma dei gol delle due partite; se è in parità, rigori alla fine del ritorno.</p>';
    if (mgr && ready) {
      const v = (x, f) => x && x[f] != null ? ' value="' + x[f] + '"' : '', inp = (l, f, x, ph, lab) => '<input id="k-' + k + '-' + l + f + '" type="number" min="0" max="99" inputmode="numeric" placeholder="' + ph + '"' + v(x, f) + ' aria-label="' + E(lab) + '">';
      h += '<div class="ir"><span class="mu">Andata</span>' + inp('a', 'gh', L[0], 'Gol', 'Andata gol ' + n.h) + '<span>–</span>' + inp('a', 'ga', L[0], 'Gol', 'Andata gol ' + n.a) + '</div>' +
        '<div class="ir"><span class="mu">Ritorno</span>' + inp('r', 'gh', L[1], 'Gol', 'Ritorno gol ' + n.h) + '<span>–</span>' + inp('r', 'ga', L[1], 'Gol', 'Ritorno gol ' + n.a) + '</div>' +
        '<div class="ir irp"' + (L[0] && L[1] && L[0].gh + L[1].gh === L[0].ga + L[1].ga ? '' : ' hidden') + '><span class="mu">Rigori</span>' + inp('r', 'ph', L[1], '–', 'Rigori ' + n.h) + '<span>–</span>' + inp('r', 'pa', L[1], '–', 'Rigori ' + n.a) + '</div>' +
        '<div class="ir">' + '<button class="s" onclick="trSaveKo2(\'' + k + '\')">Salva</button>' + (r && !r.auto ? '<button class="s" onclick="trClearKo(\'' + k + '\')">Azzera</button>' : '') + (close || '') + '</div>';
    }
    return h + '</div>';
  }
  function nodeHtml(n, mgr, first, allNames, close) {
    if (n.two) return node2Html(n, mgr, close);
    const ready = n.h && n.a && !n.bye, r = n.r;
    const nm = (x, lab, win) => '<span class="' + (x ? (win ? 'w' : '') : 'ph') + '">' + E(x || lab) + '</span>';
    const sc = r ? [r.gh, r.ga] : ['–', '–'];
    let h = '<div class="trk"><div class="mu" style="font-size:12px">' + E(n.title) + '</div>' +
      '<div class="tm">' + nm(n.h, n.hl, n.w && n.w === n.h) + '<b>' + (n.bye ? '' : sc[0]) + (r && r.ph != null ? ' (' + r.ph + ')' : '') + '</b></div>' +
      '<div class="tm">' + nm(n.a, n.al, n.w && n.w === n.a) + '<b>' + (n.bye ? '' : sc[1]) + (r && r.pa != null ? ' (' + r.pa + ')' : '') + '</b></div>';
    if (mgr && ready) {
      const k = n.key, v = (x, f) => x && x[f] != null ? ' value="' + x[f] + '"' : '';
      h += '<div class="ir"><span class="mu">Gol</span><input id="k-' + k + '-gh" type="number" min="0" max="99" inputmode="numeric" placeholder="Gol"' + v(r, 'gh') + ' aria-label="Gol ' + E(n.h) + '"><span>–</span><input id="k-' + k + '-ga" type="number" min="0" max="99" inputmode="numeric" placeholder="Gol"' + v(r, 'ga') + ' aria-label="Gol ' + E(n.a) + '"></div>' +
        '<div class="ir irp"' + (r && r.gh === r.ga ? '' : ' hidden') + '><span class="mu">Rigori</span><input id="k-' + k + '-ph" type="number" min="0" max="99" inputmode="numeric" placeholder="–"' + v(r, 'ph') + ' aria-label="Rigori ' + E(n.h) + '"><span>–</span><input id="k-' + k + '-pa" type="number" min="0" max="99" inputmode="numeric" placeholder="–"' + v(r, 'pa') + ' aria-label="Rigori ' + E(n.a) + '"></div>' +
        '<div class="ir"><button class="s" onclick="trSaveKo(\'' + k + '\')">Salva</button>' + (r && !r.auto ? '<button class="s" onclick="trClearKo(\'' + k + '\')">Azzera</button>' : '') + (close || '') + '</div>';
    }
    if (r && r.auto) h += '<p class="mu" style="white-space:normal;margin:6px 0 0">Risultato preso dalla partita registrata nell’app' + (r.date ? ' (' + dmy(r.date) + ')' : '') + '.' +
      (r.gh === r.ga ? (mgr ? ' È finita in parità: aggiungi i rigori e salva per decidere chi passa.' : ' È finita in parità: chi passa si decide ai rigori.') : (mgr ? ' Se serve correggerlo, inserisci qui il risultato giusto.' : '')) + '</p>';
    if (mgr && first && allNames) {
      const k = n.key, sel = (side, cur) => '<select onchange="trOv(\'' + k + '\',\'' + side + '\',this.value)" aria-label="Squadra ' + (side === 'h' ? 'casa' : 'ospite') + '"><option value="">' + (side === 'h' ? 'Casa' : 'Ospite') + ': automatica</option>' + allNames.map(x => '<option' + (cur === x ? ' selected' : '') + '>' + E(x) + '</option>').join('') + '</select>';
      h += '<details><summary class="mu">Cambia le squadre di questa partita</summary><div class="ir">' + sel('h', (st().cur || {})[k + ':h']) + sel('a', (st().cur || {})[k + ':a']) + '</div></details>';
    }
    return h + '</div>';
  }

  window.st_c = c => { const s = st(); s.c = c; s.sel = null; s.sx = {}; R(); };
  window.trSel = k => {
    const s = st(); s.sel = s.sel === k ? null : k; R();
    setTimeout(() => { const d = document.getElementById('tr-brd'); if (d) d.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 80);
  };
  window.trSx = (i, x) => { const s = st(); (s.sx = s.sx || {})[i] = x; };

  // riquadro di una partita nel tabellone
  // il percorso della propria squadra: entra in questa partita (gi) e, se non l'ha persa, esce verso la successiva (go)
  const pathCls = (n, o) => {
    const me = norm(o.mine); if (!n || !me) return '';
    const inM = (n.h && norm(n.h) === me) || (n.a && norm(n.a) === me); if (!inM) return '';
    return ' gi' + (!n.w || norm(n.w) === me ? ' go' : '');
  };
  function boxHtml(n, o, act, ttl, cup) {
    if (!n) return '';
    lgFor(o);
    const r = n.r, sel = st().sel === n.key, me = norm(o.mine);
    // etichette brevi per i posti ancora da decidere (quella completa resta nel tooltip e nel dettaglio)
    const sh = l => String(l || '').replace(/^Vincente /, 'Vinc. ').replace(/^Perdente /, 'Perd. ').replace(/ (Gold|Silver|Bronze|Copper)$/, '').replace(/ (Play Off|Play Out)/, '')
      .replace(/Semifinale (\d)/, 'Semi $1').replace(/° Ottavo .*$/, '° Ottavo').replace(/Quarti di finale · partita /, 'Quarti ').replace(/Ottavi di finale · partita /, 'Ottavi ').replace(/Semifinali · partita /, 'Semi ').replace(/Turno (\d+) · partita /, 'Turno $1 · ');
    const row = (x, lab, g, p) => {
      const win = n.w && x && n.w === x, lose = n.w && x && n.w !== x;
      const cls = (x ? '' : 'tph') + (win ? ' tw' : '') + (lose ? ' tlo' : '') + (x && me && norm(x) === me ? ' tmine' : '');
      return '<div class="tbr2 ' + cls + '">' + tCr(x) + '<span title="' + E(x || lab) + '">' + E(x || sh(lab)) + '</span><b>' + (n.bye ? '' : g == null ? '–' : g) + '</b></div>';
    };
    const pens = r && r.ph != null ? '<div class="tpe">rigori ' + r.ph + '–' + r.pa + '</div>' : '';
    const mine = me && ((n.h && norm(n.h) === me) || (n.a && norm(n.a) === me));
    const tn = ttl ? E(String(n.title).replace(/ (Gold|Silver|Bronze|Copper)$/, '').replace(/ (Play Off|Play Out)/, '').replace(/ (Gold-Silver|Bronze-Copper)$/, '').replace(/^.* · partita /, 'Partita ')) + (n.two ? ' A/R' : '') : (n.two ? 'Andata e ritorno' : '');
    return '<button class="tbx' + (sel ? ' on' : '') + (mine ? ' me' : '') + (cup ? ' cup' : '') + '" onclick="' + (act || 'trSel') + '(\'' + n.key + '\')" aria-label="' + E(n.title) + '">' +
      (tn ? '<div class="tbn">' + tn + '</div>' : '') + row(n.h, n.hl, r ? r.gh : null, r ? r.ph : null) + row(n.a, n.al, r ? r.ga : null, r ? r.pa : null) + pens + '</button>';
  }
  // cols: [{ t: titolo del turno, keys: [...] }], ogni turno ha metà partite del precedente, in ordine (la partita j nasce da 2j e 2j+1)
  let brI = 0;
  function bracketHtml(cols, N, o, act) {
    const i = act ? -1 : brI++;
    const fin = ci => ci === cols.length - 1 && cols[ci].keys.length === 1 && /^Finale/i.test(cols[ci].t || '');
    return '<div class="tbr"' + (act ? '' : ' data-bi="' + i + '" onscroll="trSx(' + i + ',this.scrollLeft)"') + '>' + cols.map((c, ci) => '<div class="tbc"><div class="tbt' + (fin(ci) ? ' tcup' : '') + '">' + (fin(ci) ? ic('trophy') + ' ' : '') + E(c.t) + '</div><div class="tbl' + (c.keys.length === 1 ? ' one' : '') + '">' +
      c.keys.map(k => '<div class="tbm' + pathCls(N[k], o) + '">' + boxHtml(N[k], o, act, false, fin(ci)) + '</div>').join('') + '</div></div>').join('') + '</div>';
  }
  const restoreScroll = () => setTimeout(() => {
    const sx = st().sx || {};
    document.querySelectorAll('.tbr[data-bi]').forEach(el => { const x = sx[el.getAttribute('data-bi')]; if (x) el.scrollLeft = x; });
  }, 0);
  function detailHtml(N, o, mgr, names) {
    const k = st().sel, n = k && N[k];
    if (!n) return mgr ? '<p class="mu" style="white-space:normal">Tocca una partita del tabellone per inserire o correggere il risultato.</p>' : '';
    const first = /^K1-/.test(k);
    const cb = '<button class="s" onclick="trSel(\'' + k + '\')">Chiudi</button>', body = nodeHtml(n, mgr, first, first ? names : null, cb);
    // Chiudi sta sulla stessa riga di Salva quando c'è; altrimenti da solo sotto
    return '<div class="card tbd" id="tr-brd">' + body + (body.includes(cb) ? '' : '<p style="margin:8px 0 0">' + cb + '</p>') + '</div>';
  }

  // "Siete qui": l'ultima partita del tabellone in cui compare la propria squadra
  function quiHtml(o, N, keys) {
    const me = norm(o.mine); if (!me) return '';
    const mine = keys.filter(k => N[k] && ((N[k].h && norm(N[k].h) === me) || (N[k].a && norm(N[k].a) === me)));
    if (!mine.length) return '';
    const n = N[mine[mine.length - 1]], opp = norm(n.h) === me ? n.a : n.h;
    const t = n.w ? (norm(n.w) === me ? 'Avete vinto: ' : 'Avete perso: ') + n.title : n.title + ' · ' + (opp ? 'contro ' + opp : 'avversaria da decidere');
    return '<div class="tqui">' + ic('pin') + '<span><b>Siete qui:</b> ' + E(t) + '</span></div>';
  }
  function bracketView(o, mgr) {
    brI = 0; restoreScroll();
    const pend = GLn(o).filter(g => !gdone(o, g));
    const note = pend.length ? '<p class="mu" style="white-space:normal">Gironi non ancora conclusi: ' + pend.join(', ') + '. Le squadre compaiono qui quando il girone ha tutte le partite inserite.</p>' : '';
    const pen = '<p class="mu" style="white-space:normal">Parità dopo i tempi regolamentari: calci di rigore' + (fmtOf(o) === 'memorial' ? ' (5 a testa). Le semifinali si giocano con andata e ritorno: conta la somma dei gol e, se è in parità, i rigori alla fine del ritorno' : '') + '. I rigori sono scritti sotto la partita.</p>';
    if (fmtOf(o) === 'memorial') {
      const N = bracketMemorial(o), s = st(), c = s.c || 'OT';
      const tabs = [['OT', 'Ottavi'], ...CATS.map(([k, n]) => [k, n])];
      const chips = '<div class="csl">' + tabs.map(([k, n]) => '<button class="chip' + (k === c ? ' on' : '') + '" onclick="st_c(\'' + k + '\')">' + n + '</button>').join('') + '</div>';
      const rg = (p, n) => Array.from({ length: n }, (_, i) => p + (i + 1));
      const grid = (t, keys) => '<h2>' + t + '</h2><div class="tbg">' + keys.map(k => boxHtml(N[k], o, null, true)).join('') + '</div>';
      let body;
      if (c === 'OT') body = quiHtml(o, N, rg('OGS', 8).concat(rg('OBC', 8))) + grid('Ottavi Gold-Silver', rg('OGS', 8)) + '<p class="mu" style="white-space:normal;margin-top:0">Chi vince va nel tabellone Gold, chi perde nel Silver.</p>' +
        grid('Ottavi Bronze-Copper', rg('OBC', 8)) + '<p class="mu" style="white-space:normal;margin-top:0">Chi vince va nel tabellone Bronze, chi perde nel Copper.</p>';
      else {
        const nm = CATS.find(x => x[0] === c)[1], q = 'Q' + c;
        // ordine dei quarti per allineare le semifinali: Semi 1 = Q1–Q4, Semi 2 = Q2–Q3
        const ck = Object.keys(N).filter(k => myCat(k) === c);
        body = quiHtml(o, N, ck) + '<h2>Play Off · ' + nm + '</h2>' + bracketHtml([{ t: 'Quarti', keys: [q + '1', q + '4', q + '2', q + '3'] }, { t: 'Semifinali', keys: ['S' + c + 'off1', 'S' + c + 'off2'] }, { t: 'Finale', keys: ['F' + c + 'off'] }], N, o) +
          '<h2>Play Out · ' + nm + '</h2><p class="mu" style="white-space:normal;margin-top:0">Le perdenti dei quarti.</p>' + bracketHtml([{ t: 'Semifinali', keys: ['S' + c + 'out1', 'S' + c + 'out2'] }, { t: 'Finale', keys: ['F' + c + 'out'] }], N, o);
      }
      return chips + note + body + detailHtml(N, o, mgr, null) + pen;
    }
    const B = bracketGeneric(o);
    if (!B.rounds.length) return '<div class="card mu">La fase finale compare quando ci sono almeno 2 squadre qualificate.</div>';
    st().cur = o.ov || {};
    return note + quiHtml(o, B.N, B.rounds.flatMap(r => r.keys)) + bracketHtml(B.rounds.map(rd => ({ t: rd.title, keys: rd.keys })), B.N, o) + detailHtml(B.N, o, mgr, allTeams(o)) + pen;
  }

  // scheda di una competizione nel selettore in alto
  const compSub = o => hasGroups(o) ? (multiPh(o) ? nfOf(o) + ' fasi a gironi' + (hasKo(o) ? ' · fase finale' : '') : fmtOf(o) === 'memorial' ? GLn(o).length + ' gironi · fasi finali' : GLn(o).length > 1 ? GLn(o).length + ' gironi' + (hasKo(o) ? ' · fase finale' : '') : (hasKo(o) ? 'Girone · fase finale' : 'Campionato')) : 'Eliminazione diretta';
  const compCard = (o, on) => '<button class="tcp' + (on ? ' on' : '') + '" onclick="trPick(\'' + E(o.id) + '\')"><span class="tcpk">' + ic('trophy') + (o.mine ? E(o.mine) : 'Torneo') + '</span><b>' + E(o.name) + '</b><span>' + E(compSub(o) + ' · a ' + (sizeOk(o.size) || teamSize(team()))) + '</span></button>';
  window.torneoView = function (t, mgr) {
    try { return torneoView0(t, mgr); }
    catch (e) { console.error(e); return '<div class="card" style="white-space:normal"><b>Non riesco a mostrare il torneo.</b><p class="mu">Errore: ' + E((e && e.message) || String(e)) + '</p></div>'; }
  };
  function torneoView0(t, mgr) {
    const x = X(), s = st(), list = x ? [] : tourList();
    const toCal = '';   // anche per i tifosi Torneo è una scheda in basso: niente tasto per tornare alle partite
    const back = x ? '<p style="margin:6px 0"><button class="s" onclick="' + (x.back || 'trList()') + '">' + ic('back') + ' Indietro</button></p>' : toCal;
    const hd = '<div class="pg-hd"><div><span class="pg-k">' + E((team() || {}).name || '') + '</span><h1>Tornei e campionati</h1></div></div>';
    if (!x) {
      if (s.v === 'new' && mgr) return toCal + hd + (list.length ? '<div class="tcps">' + list.map(o => compCard(o, false)).join('') + '</div>' : '') + setupView(list.length > 0);
      if (!list.find(q => q.id === s.id)) {
        if (!list.length) { if (mgr) { s.v = 'new'; return toCal + hd + setupView(false); } return toCal + hd + emptyState('trophy', 'Nessun torneo', 'Qui vedrai gironi, classifiche e tabellone dei tornei della squadra.', ''); }
        s.id = list[0].id; s.v = hasGroups(list[0]) ? 'g' : 'b';
      }
    }
    if (!x) siteAuto(list);
    if (!x && mgr) autoShare(list);   // collegamenti e partite dai risultati a mano: li fa il database da solo (stour_sync)
    const comps = x ? '' : '<div class="tcps">' + list.map(o => compCard(o, o.id === s.id)).join('') + (mgr ? '<button class="tcp add" onclick="trNew()">' + ic('plus') + '<b>Nuovo</b></button>' : '') + '</div>';
    const o = T(), root = Tr();
    if (!o) return back + '<div class="card mu">Torneo non disponibile.</div>';
    if (o.sh && !hasGroups(o) && fmtOf(o) !== 'ko') return back + hd + comps + '<div class="card mu" style="white-space:normal">' +
      (o.loading ? 'Carico il torneo condiviso…' : o.gone ? 'Questo torneo condiviso non esiste più.' : 'Non riesco ad aprire il torneo condiviso: ' + E(o.err || 'errore') + '.') + '</div>' +
      (mgr && !o.loading ? '<p><button class="d" onclick="trDelete()">Togli dalla mia squadra</button></p>' : '');
    const L = lastV(root), koOn = hasKo(L);   // il tabellone viene dopo l'ultima fase a gironi
    let v = s.v === 'x' ? 'x' : s.v === 'b' ? 'b' : s.v === 'p' ? 'p' : 'g';
    if (v === 'p' && !hasGroups(o)) v = 'b';
    if (v === 'g' && !hasGroups(o)) v = 'b';
    if (v === 'b' && !koOn) v = 'g';
    if (v === 'x' && !mgr) v = hasGroups(o) ? 'g' : 'b';
    const tab = (k, n) => '<button role="tab" aria-selected="' + (v === k) + '" class="' + (v === k ? 'on' : '') + '" onclick="trGo(\'' + k + '\')">' + n + '</button>';
    const tabs = '<div class="cl-seg tseg" role="tablist">' + (hasGroups(o) ? tab('g', 'Classifica') : '') + (koOn ? tab('b', 'Tabellone') : '') + (hasGroups(o) ? tab('p', 'Partite') : '') + (mgr ? '<button role="tab" aria-label="Impostazioni del torneo" aria-selected="' + (v === 'x') + '" class="tgear' + (v === 'x' ? ' on' : '') + '" onclick="trGo(\'x\')">' + ic('gear') + '</button>' : '') + '</div>';
    // fasi a gironi: 1ª fase, 2ª fase… (quelle non ancora create si vedono spente)
    const phs = o.__nf > 1 && v !== 'b' ? '<div class="csl" role="tablist" aria-label="Fasi">' + Array.from({ length: o.__nf }, (_, i) => i < o.__n
      ? '<button class="chip' + (i === o.__ph ? ' on' : '') + '" role="tab" aria-selected="' + (i === o.__ph) + '" onclick="trPh(' + i + ')">' + E(phName(i, o)) + '</button>'
      : '<button class="chip" disabled style="opacity:.45">' + E(phName(i, o)) + '</button>').join('') + '</div>' : '';
    let body;
    if (v === 'b') body = bracketView(L, mgr);
    else if (v === 'x') {
      const ko = fmtOf(o) === 'ko', gl = GL(o);
      const mineSel = hasGroups(o) ? '<div class="card"><b>La mia squadra nel torneo</b><label>Scegli</label><select onchange="trMine(this.value)"><option value="">Nessuna</option>' +
        gl.map(g => '<optgroup label="' + (gl.length > 1 ? E(gL(o, g)) : 'Squadre') + '">' + o.groups[g].map(n => '<option' + (norm(n) === norm(o.mine) ? ' selected' : '') + '>' + E(n) + '</option>').join('') + '</optgroup>').join('') + '</select>' +
        '<p class="mu" style="white-space:normal">Le partite della tua squadra con torneo «' + E(o.name) + '» entrano da sole nelle classifiche.</p></div>' : '';
      body = '<div class="card"><h3>Modifica il torneo</h3><p class="mu" style="white-space:normal">' + E(fmtText(o)) + '</p><label for="tr-sn">Nome del torneo</label><input id="tr-sn" maxlength="80" value="' + E(o.name) + '">' +
        sizeFields(sizeOk(st().sz) || sizeOk(o.size) || teamSize(team()), o.half, 'trSetSz(this.dataset.n)', '', 'tr-shm') +
        (fmtOf(o) === 'groups' ? '<label for="tr-snf">Fasi a gironi</label><select id="tr-snf">' + [1, 2, 3, 4].filter(n => n >= o.__n).map(n => '<option value="' + n + '"' + (n === o.__nf ? ' selected' : '') + '>' + (n === 1 ? 'Una sola fase' : n + ' fasi') + '</option>').join('') + '</select>' +
          '<p class="mu" style="white-space:normal">Con più fasi, finita una fase prepari la successiva dalla Classifica: le squadre qualificate passano nei nuovi gironi.' + (o.__nf > 1 ? ' Qui sotto modifichi ' + phLa(o, o.__ph) + '.' : '') + '</p>' +
          (o.__nf > 1 ? Array.from({ length: o.__nf }, (_, i) => '<label for="tr-fn' + i + '">Nome della ' + (i + 1) + 'ª fase (facoltativo)</label><input id="tr-fn' + i + '" class="tr-fn" maxlength="40" placeholder="' + (i + 1) + 'ª fase" value="' + E(phCus(i, o)) + '">').join('') : '') : '') +
        (fmtOf(o) === 'groups' ? '<label for="tr-slg">Partite tra le squadre dello stesso girone' + (o.__nf > 1 ? ' (' + E(phName(o.__ph, o)) + ')' : '') + '</label><select id="tr-slg"><option value="1"' + (legsOf(o) === 1 ? ' selected' : '') + '>Solo andata</option><option value="2"' + (legsOf(o) === 2 ? ' selected' : '') + '>Andata e ritorno</option></select>' : '') +
        (fmtOf(o) === 'groups' ? '<label for="tr-sq">' + (o.__nx ? 'Squadre per girone che passano ' + phAlla(o, o.__ph + 1) + ' (0 = tutte)' : 'Squadre per girone che passano alla fase finale (0 = nessuna)') + '</label><input id="tr-sq" type="number" min="0" max="16" inputmode="numeric" value="' + E(o.q || 0) + '">' : '') +
        (ko ? '<label for="tr-sT">Squadre (una per riga, in ordine di testa di serie)</label><textarea id="tr-sT" rows="8" style="width:100%">' + E((o.teams || []).join('\n')) + '</textarea>'
          : gl.map(g => (gl.length > 1 ? '<label for="tr-sgn' + g + '">Nome del girone ' + g + ' (facoltativo)</label><input id="tr-sgn' + g + '" class="tr-sgn" data-g="' + g + '" maxlength="30" placeholder="Girone ' + g + '" value="' + E(gCus(o, g)) + '">' : '') +
            '<label for="tr-s' + g + '">' + (gl.length > 1 ? 'Squadre del girone ' + g + ' (una per riga)' : 'Squadre (una per riga)') + '</label><textarea id="tr-s' + g + '" rows="6" style="width:100%">' + E(o.groups[g].join('\n')) + '</textarea>').join('')) +
        '<p class="mu" style="white-space:normal">Per correggere il nome di una squadra cambia la riga senza spostarla: i suoi risultati restano. Per aggiungere una squadra che si iscrive dopo, aggiungi una riga. Se togli righe, i risultati di quelle squadre vengono eliminati. Se cambi il nome del torneo, ricordati di usare lo stesso nome nelle partite della squadra.</p><p><button class="p" onclick="trSaveSettings()">Salva modifiche</button></p></div>' +
        mineSel + (o.__ph > 0 && o.__ph === o.__n - 1 ? '<div class="card"><p style="margin:0"><button class="d" onclick="trDelPh()">Elimina ' + phLa(o, o.__ph) + '</button></p></div>' : '') +
        siteCard(o, true) + shareCard(o) + admLinkCard(o) + '<div class="card"><p style="margin:0"><button class="d" onclick="trDelete()">' + (o.sh ? 'Esci dal torneo condiviso' : 'Elimina il torneo') + '</button></p></div>';
    } else body = groupsView(o, mgr, v);
    return back + (x ? '<h1 style="margin:4px 2px 12px">' + E(o.name) + '</h1>' : hd + comps) + tabs + phs + body;
  }
})();
