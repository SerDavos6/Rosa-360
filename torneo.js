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
  const hasKo = o => fmtOf(o) === 'memorial' || fmtOf(o) === 'ko' || (+o.q > 0 && hasGroups(o));
  const allTeams = o => (fmtOf(o) === 'ko' ? (o.teams || []) : GL(o).flatMap(g => o.groups[g]));
  const isTour = q => q && typeof q === 'object' && q.name;
  function tourList() {
    const t = team(), out = []; if (!t) return out;
    if (isTour(t.tourn)) out.push(Object.assign({ id: 'legacy', fmt: 'memorial' }, clone(t.tourn)));
    Object.keys(t.tourns || {}).forEach(id => { if (isTour(t.tourns[id])) out.push(Object.assign({}, clone(t.tourns[id]), { id })); });
    return out;
  }
  const T = () => {
    const x = X(); if (x) return isTour(x.o) ? x.o : null;
    const id = st().id; return tourList().find(o => o.id === id) || null;
  };
  function fmtText(o) {
    return sizeLbl(sizeOk(o.size) || teamSize(team())) + ' · ' + fmtText0(o);
  }
  function fmtText0(o) {
    const f = fmtOf(o), ng = GLn(o).length;
    if (f === 'memorial') return '4 gironi + Gold, Silver, Bronze, Copper';
    if (f === 'ko') return 'Eliminazione diretta · ' + (o.teams || []).length + ' squadre';
    return (ng === 1 ? 'Campionato' : ng + ' gironi') + ' · ' + (legsOf(o) === 2 ? 'andata e ritorno' : 'solo andata') + (+o.q > 0 ? ' · poi eliminazione diretta (primi ' + o.q + (ng > 1 ? ' per girone' : '') + ')' : '');
  }

  function save(o) {
    const t = team(); if (!t) return;
    delete st().ed;   // qualsiasi salvataggio chiude la modifica in corso (gli indici dei risultati possono cambiare)
    const cl = clone(o), patch = {};
    if (cl.id === 'legacy') { cl.id = newId(); st().id = cl.id; patch.tourn = null; t.tourn = null; }
    t.tourns = Object.assign({}, t.tourns || {}, { [cl.id]: cl }); patch.tourns = t.tourns;
    Promise.resolve(S.db.doc('teams/' + t.id).update(patch)).catch(e => toast('Salvataggio non riuscito: ' + ((e && (e.message || e.code)) || 'errore')));
    R();
  }

  // ---------- calcoli ----------
  const dmy = d => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? m[3] + '/' + m[2] : ''; };
  const pairKey = (o, r) => legsOf(o) === 2 ? norm(r.h) + '>' + norm(r.a) : [norm(r.h), norm(r.a)].sort().join('|');
  // Partite registrate nell'app che riguardano due squadre dello stesso girone (con lo stesso nome di torneo).
  // Dal dirigente/giocatori: quelle della propria squadra; dai tifosi (ricerca per torneo): quelle di tutte le squadre iscritte.
  function appList(o) {
    const x = X(), out = [], seen = new Set();
    if (!hasGroups(o)) return out;
    const gName = n => { for (const g of GL(o)) { const f = o.groups[g].find(y => nn(y) === nn(n)); if (f) return f; } return null; };
    const gOf = n => GL(o).find(g => o.groups[g].some(y => nn(y) === nn(n)));
    const nameOf = tid => {
      if (tid === (x ? x.tid : S.tid) && o.mine) return o.mine;
      if (!x) return null;
      const t = (x.teams || []).find(q => q.id === tid);
      return t && t.name ? gName(t.name) : null;
    };
    ((x ? x.matches : S.matches) || []).forEach(m => {
      if (!x && (m.tid !== S.tid || norm(m.tourn) !== norm(o.name))) return;
      if (m.ph && m.ph !== 'G') return;   // ottavi, quarti, finali…: non contano nella classifica del girone
      const h = nameOf(m.tid), a = gName(m.opp);
      if (!h || !a || nn(h) === nn(a) || gOf(h) !== gOf(a)) return;
      const key = [nn(h), nn(a)].sort().join('|') + '|' + (m.date || '');
      if (seen.has(key)) return; seen.add(key);
      out.push({ h, a, gh: +m.gf || 0, ga: +m.ga || 0, played: !!m.played, date: m.date || '', time: m.time || '', g: gOf(h), auto: true, dn: m.ph === 'G' ? (+m.dn || 0) : 0 });
    });
    return out;
  }
  const autoRes = o => appList(o).filter(r => r.played);
  function gres(o, g) {
    const names = o.groups[g], inG = n => names.some(x => norm(x) === norm(n));
    const key = r => [norm(r.h), norm(r.a)].sort().join('|');
    const man = (o.res || []).filter(r => inG(r.h) && inG(r.a)), cnt = {}, lim = legsOf(o);
    man.forEach(r => { cnt[key(r)] = (cnt[key(r)] || 0) + 1; });
    const extra = [];
    autoRes(o).forEach(r => { if (!inG(r.h) || !inG(r.a)) return; const k = key(r); if ((cnt[k] || 0) < lim) { cnt[k] = (cnt[k] || 0) + 1; extra.push(r); } });
    return man.concat(extra);
  }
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
    const label = GLn(o).length === 1 ? pos + 'ª classificata' : pos + 'ª Gir. ' + g;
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
    const x = X(), out = [], seen = new Set(), names = allTeams(o);
    const find = n => names.find(y => nn(y) === nn(n)) || null;
    const gOf = n => GL(o).find(g => (o.groups[g] || []).some(y => nn(y) === nn(n)));
    const nameOf = tid => {
      if (tid === (x ? x.tid : S.tid) && o.mine) return find(o.mine);
      if (!x) return null;
      const t = (x.teams || []).find(q => q.id === tid);
      return t && t.name ? find(t.name) : null;
    };
    ((x ? x.matches : S.matches) || []).forEach(m => {
      if (!m.played) return;
      if (!x && m.tid !== S.tid) return;
      if (norm(m.tourn) !== norm(o.name)) return;
      if (m.ph === 'G') return;
      const h = nameOf(m.tid), a = find(m.opp);
      if (!h || !a || nn(h) === nn(a)) return;
      if (!m.ph && hasGroups(o) && gOf(h) === gOf(a)) return;   // senza fase indicata e tra squadre dello stesso girone: è una partita del girone
      const key = [nn(h), nn(a)].sort().join('|') + '|' + (m.date || '');
      if (seen.has(key)) return; seen.add(key);
      const pz = typeof pensOf === 'function' ? pensOf(m) : null;
      out.push({ h, a, gf: +m.gf || 0, ga: +m.ga || 0, pf: pz ? pz.h : null, pa: pz ? pz.a : null, date: m.date || '' });
    });
    // risultati delle fasi finali letti dal sito del torneo (anche tra squadre che non usano l'app)
    (o.xko || []).forEach(m => {
      const h = find(m.h), a = find(m.a); if (!h || !a || nn(h) === nn(a)) return;
      const key = [nn(h), nn(a)].sort().join('|') + '|' + String(m.date || '').slice(0, 10);
      if (seen.has(key)) return; seen.add(key);
      out.push({ h, a, gf: +m.gf || 0, ga: +m.ga || 0, pf: m.pf, pa: m.pa, date: m.date || '' });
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
    if (l.length === 1) { const o = l[0]; return { id: o.id, v: hasKo(o) && !(hasGroups(o) && GLn(o).some(g => !gdone(o, g))) ? 'b' : 'g' }; }
    return null;
  }
  window.trOpen = () => { S.tab = 'trn'; S.tr = { v: 'g', id: null }; try { const a = trAuto(); if (a) Object.assign(S.tr, a); } catch (e) {} R(); };
  window.trBack = () => { S.tab = 'home'; R(); };
  window.trList = () => { const s = st(); s.id = null; s.v = 'g'; s.imp = ''; R(); };
  window.trPick = id => { const s = st(), o = tourList().find(q => q.id === id); if (!o) return; s.id = id; s.v = hasGroups(o) ? 'g' : 'b'; s.g = null; s.imp = ''; s.sz = 0; R(); };
  window.trNew = () => { const s = st(); s.v = 'new'; s.id = null; s.sw = s.sw || swDef(); R(); };
  const swDef = () => ({ fm: 'league', name: '', ng: 2, legs: 1, q: 0, tg: {}, list: '', size: teamSize(team()), half: '' });
  const sw = () => { const s = st(); return s.sw || (s.sw = swDef()); };
  window.trSwFm = fm => { const w = sw(); w.fm = fm; if (fm === 'memorial') { w.ng = 4; w.legs = 1; w.size = 5; } R(); };
  window.trSwSz = n => { const w = sw(); w.size = sizeOk(n) || 5; R(); };
  window.trSwR = (f, v) => { const w = sw(); w[f] = f === 'ng' ? Math.min(8, Math.max(2, +v || 2)) : (+v || 0); R(); };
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
        if (o.q > 0 && o.q * ng < 2) return toast('Per la fase finale servono almeno 2 squadre qualificate in tutto.');
      }
    }
    const all = allTeams(o).map(norm);
    if (new Set(all).size !== all.length) return toast('Ci sono due squadre con lo stesso nome.');
    const s = st(); s.id = o.id; s.v = hasGroups(o) ? 'g' : 'b'; s.g = null; s.sw = null;
    save(o);
    toast('Torneo creato', true);
  };
  window.trMine = n => { const o = T(); if (!o) return; const c = clone(o); c.mine = n; save(c); };
  window.trAddRes = () => {
    const o = clone(T()), h = val('tr-h'), a = val('tr-a'), gh = num(val('tr-gh')), ga = num(val('tr-ga'));
    if (!h || !a || h === a) return toast('Scegli due squadre diverse.');
    if (gh == null || ga == null) return toast('Inserisci i gol di entrambe le squadre.');
    const ei = val('tr-ed') === '' ? -1 : +val('tr-ed');
    o.res = o.res || [];
    if (ei >= 0 && o.res[ei]) o.res.splice(ei, 1);   // modifica: tolgo il risultato originale (anche se sono cambiate le squadre)
    const k = pairKey(o, { h, a });
    o.res = o.res.filter(r => pairKey(o, r) !== k);
    const dn = num(val('tr-dn')); const item = { h, a, gh, ga }; if (dn) item.dn = dn;
    o.res.push(item);
    save(o);
  };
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
    save(o);
  };

  // ---------- collegamento automatico al sito dei risultati (widget Planimm) ----------
  // Molti centri sportivi pubblicano gironi, giornate e risultati con il widget di Planimm. L'app legge gli stessi dati pubblici
  // del widget: squadre, calendario, risultati dei gironi e delle fasi finali, anche delle squadre che non usano l'app.
  // Planimm risponde solo ai siti autorizzati dal centro sportivo: finché il centro non aggiunge rosa-360.vercel.app, la lettura
  // non riesce e l'app lo dice (resta l'importazione manuale).
  const PLM = 'https://www.planimm.com/api/v2/public/widgets/data';
  const SITES = { 'sonetti-sporting.com': 'wgt_-mgfV0YW7SexvytuR0s2876W' };   // Sporting Club Mezzana (Prato): «Giornate di campionato»
  function widOf(link) {
    const t = String(link || '').trim(); if (!t) return null;
    const m = /wgt_[A-Za-z0-9_-]{8,}/.exec(t); if (m) return m[0];
    try { const h = new URL(/^https?:/i.test(t) ? t : 'https://' + t).hostname.replace(/^www\./, '').toLowerCase(); return SITES[h] || null; } catch (e) { return null; }
  }
  const hostOf = u => { try { return new URL(/^https?:/i.test(u) ? u : 'https://' + u).hostname.replace(/^www\./, ''); } catch (e) { return String(u || ''); } };
  async function plmDay(wid, day) {
    const u = PLM + '?widgetId=' + encodeURIComponent(wid) + '&view=matchdays' + (day ? '&day_n=' + day : '');
    let r, j = null;
    try { r = await fetch(u, { credentials: 'omit', cache: 'no-store' }); } catch (e) { const er = new Error('rete'); er.code = 'NET'; throw er; }
    try { j = await r.json(); } catch (e) {}
    if (!r.ok || !j || j.success === false) { const er = new Error((j && j.message) || 'HTTP ' + r.status); er.code = (j && j.code) || 'HTTP' + r.status; throw er; }
    return (j.responseData || {}).dataset || {};
  }
  async function plmAll(wid) {
    const d1 = await plmDay(wid, 0), meta = d1.meta || {}, all = (d1.records || []).slice();
    const days = (meta.available_days || []).map(Number).filter(d => d > 0 && d !== +meta.selected_day_n);
    for (const d of days) { const x = await plmDay(wid, d); all.push(...(x.records || [])); }
    const seen = new Set();
    const recs = all.filter(r => { const k = r.id != null ? 'i' + r.id : r.match_id + ':' + r.serie_id; if (seen.has(k)) return false; seen.add(k); return true; });
    return { recs, series: meta.series || [], two: /double|andata.*ritorno|a_r/i.test(meta.generation_format || '') };
  }
  const romeDate = s => { if (!(+s > 0)) return ''; try { return new Date(+s * 1000).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }); } catch (e) { return ''; } };
  const hhmm = t => { const n = +t; return n > 0 ? String(Math.floor(n / 100)).padStart(2, '0') + ':' + String(n % 100).padStart(2, '0') : ''; };
  const cap = t => { t = String(t || '').toLowerCase(); return t ? t.charAt(0).toUpperCase() + t.slice(1) : ''; };
  const KO_RX = /final|ottav|quart|semi|play/i;
  const sGroup = (o, name) => { const gm = /gir(?:one|\.)?\s*([A-H])\b/i.exec(name || ''); if (gm) return gm[1].toUpperCase(); return KO_RX.test(name || '') ? null : (GL(o).length <= 1 ? (GL(o)[0] || 'A') : null); };
  // Applica al torneo i dati letti dal sito. Torneo senza squadre: gironi presi dal sito. Risultati del sito al posto di quelli
  // inseriti a mano per la stessa coppia (sono quelli ufficiali); le partite ancora da giocare diventano il calendario.
  function siteApply(o, data) {
    const off = new Set((o.auto && o.auto.off) || []), recs = data.recs.filter(r => !off.has(+r.serie_id));
    if (fmtOf(o) !== 'ko') {
      const by = {}, fill = !GL(o).length;
      recs.forEach(r => {
        const g = sGroup(o, r.serie_name); if (!g) return;
        by[g] = by[g] || [];
        [r.team1_name, r.team2_name].forEach(n => { n = String(n || '').trim(); if (n && !by[g].some(y => nn(y) === nn(n))) by[g].push(n); });
      });
      o.groups = o.groups || {};
      Object.keys(by).sort().forEach(g => { if (fill ? LET.includes(g) : (o.groups[g] && !o.groups[g].length)) o.groups[g] = by[g].sort((p, q) => p.localeCompare(q, 'it')); });
    }
    const res = [], cal = [], xko = [], unk = new Set(), names = allTeams(o), findAll = n => names.find(y => nn(y) === nn(n)) || null;
    recs.forEach(r => {
      const m = /^\s*(\d+)\s*[-–:]\s*(\d+)(?:\D+(\d+)\s*[-–:]\s*(\d+))?/.exec(String(r.result == null ? '' : r.result));
      const ok = !!m && (!r.match_status || r.match_status === 'validated');
      const date = romeDate(r.data), time = hhmm(r.time), field = String(r.field_name || ''), g = sGroup(o, r.serie_name);
      if (g && o.groups && o.groups[g]) {
        const find = n => o.groups[g].find(x => nn(x) === nn(n)), h = find(r.team1_name), a = find(r.team2_name);
        if (!h || !a) { if (!h) unk.add(r.team1_name); if (!a) unk.add(r.team2_name); return; }
        if (ok) { const it = { h, a, gh: +m[1], ga: +m[2], site: 1 }; if (+r.day_n > 0) it.dn = +r.day_n; if (date) it.date = date; res.push(it); }
        else cal.push({ h, a, g, date, time, field, dn: +r.day_n || 0 });
      } else if (!g) {
        const h = findAll(r.team1_name), a = findAll(r.team2_name);
        if (!h || !a) return;   // fase finale con squadre non ancora decise sul sito
        if (ok) xko.push({ h, a, gf: +m[1], ga: +m[2], pf: m[3] != null ? +m[3] : null, pa: m[4] != null ? +m[4] : null, date: date + (time ? ' ' + time : '') });
        else cal.push({ h, a, g: '', date, time, field, ph: String(r.serie_name || '').replace(/\s+/g, ' ').trim() });
      }
    });
    o.res = o.res || [];
    let nuove = 0, agg = 0;
    res.forEach(it => {
      const k = pairKey(o, it), i = o.res.findIndex(x => pairKey(o, x) === k);
      if (i < 0) { o.res.push(it); nuove++; return; }
      const p = o.res[i]; if (p.h !== it.h || p.gh !== it.gh || p.ga !== it.ga || p.dn !== it.dn) agg++;
      o.res[i] = it;
    });
    nuove += Math.max(0, xko.length - (o.xko || []).length);
    o.xko = xko.sort((p, q) => (p.date < q.date ? -1 : p.date > q.date ? 1 : 0));
    o.cal = cal;
    if (!o.mine) { const tn = (team() || {}).name, me = tn ? allTeams(o).find(y => nn(y) === nn(tn)) : null; if (me) o.mine = me; }
    return { nuove, agg, unk: [...unk].filter(Boolean) };
  }
  // stato della lettura per torneo, solo in memoria: { busy, err, msg }
  const SYNC = {};
  const lsKey = id => 'trsync:' + (S.tid || '') + ':' + id;
  const lastTry = id => { try { return +localStorage.getItem(lsKey(id)) || 0; } catch (e) { return 0; } };
  const errMsg = e => (e && (e.code === 'NET' || /ORIGIN|FORBIDDEN|HTTP40[13]/i.test(e.code || '')))
    ? 'auth' : 'other';
  const nowHM = () => new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  async function siteSync(id, manual) {
    const cur = tourList().find(q => q.id === id); if (!cur || !cur.auto || !cur.auto.wid) return;
    const s = SYNC[id] = SYNC[id] || {}; if (s.busy) return;
    s.busy = true; if (manual) { s.msg = 'Aggiornamento in corso…'; R(); }
    try { localStorage.setItem(lsKey(id), String(Date.now())); } catch (e) {}
    try {
      const data = await plmAll(cur.auto.wid);
      const now = tourList().find(q => q.id === id); if (!now) return;
      const o = clone(now), snap = x => JSON.stringify([x.groups, x.res, x.xko, x.cal, x.mine, x.auto]);
      o.auto.series = data.series.map(x => ({ id: +x.id, n: String(x.name || '').replace(/\s+/g, ' ').trim() }));
      const r = siteApply(o, data);
      o.auto.unk = r.unk;
      s.err = null;
      s.msg = 'Aggiornato alle ' + nowHM() + (r.nuove || r.agg ? ' · ' + r.nuove + ' risultati nuovi, ' + r.agg + ' aggiornati.' : ' · nessuna novità.');
      if (snap(o) !== snap(now)) save(o); else R();
    } catch (e) {
      s.err = errMsg(e);
      s.msg = s.err === 'auth' ? 'Il sito dei risultati non ha ancora autorizzato Rosa 360.' : 'Lettura non riuscita (' + ((e && e.message) || 'errore') + '). Riprovo più tardi.';
      R();
    } finally { s.busy = false; }
  }
  // lettura in automatico all'apertura del torneo (solo chi può salvare), al massimo ogni 10 minuti
  function siteAuto(o, mgr) {
    if (!mgr || X() || !o || !o.auto || !o.auto.wid) return;
    const s = SYNC[o.id]; if (s && s.busy) return;
    if (Date.now() - lastTry(o.id) < 10 * 60 * 1000) return;
    setTimeout(() => siteSync(o.id), 0);
  }
  window.trSiteSync = () => { const o = T(); if (o) siteSync(o.id, true); };
  window.trSiteLink = () => {
    const cur = T(); if (!cur) return;
    const link = val('tr-site'), wid = widOf(link);
    if (!wid) return toast('Non riconosco questo link. Incolla il link della pagina con le giornate del torneo.');
    const o = clone(cur); o.auto = { url: link, wid, off: [] };
    try { localStorage.setItem(lsKey(o.id), String(Date.now())); } catch (e) {}   // la lettura parte qui sotto: non anche all'apertura
    save(o);
    setTimeout(() => siteSync(o.id, true), 50);
  };
  window.trSiteUnlink = () => { const cur = T(); if (!cur) return; const o = clone(cur); delete o.auto; delete o.cal; delete o.xko; delete SYNC[o.id]; save(o); };
  window.trSiteSer = (sid, on) => {
    const cur = T(); if (!cur || !cur.auto) return;
    const o = clone(cur), off = new Set(o.auto.off || []);
    if (on) off.delete(+sid); else off.add(+sid);
    o.auto.off = [...off];
    try { localStorage.setItem(lsKey(o.id), String(Date.now())); } catch (e) {}
    save(o);
    setTimeout(() => siteSync(o.id, true), 50);
  };
  // squadre dei gironi prese di nuovo dal sito (quando i nomi inseriti a mano non coincidono con quelli del sito)
  window.trSiteTeams = () => {
    const cur = T(); if (!cur || !cur.auto) return;
    const o = clone(cur); GL(o).forEach(g => { o.groups[g] = []; });
    const s = SYNC[o.id] = SYNC[o.id] || {}; if (s.busy) return;
    s.busy = true; s.msg = 'Aggiornamento in corso…'; R();
    plmAll(o.auto.wid).then(data => {
      // i vecchi risultati prendono il nome scritto come sul sito, così non si doppiano con quelli del sito
      const canon = {};
      const r = siteApply(Object.assign(o, { res: [] }), data);
      if (GL(o).some(g => !o.groups[g].length)) { s.msg = 'Sul sito non trovo tutti i gironi di questo torneo: squadre lasciate come prima.'; return R(); }
      allTeams(o).forEach(n => { canon[nn(n)] = n; });
      const keep = (cur.res || []).filter(x => !x.site && canon[nn(x.h)] && canon[nn(x.a)]).map(x => Object.assign({}, x, { h: canon[nn(x.h)], a: canon[nn(x.a)] }));
      keep.forEach(it => { const k = pairKey(o, it); if (!o.res.some(x => pairKey(o, x) === k)) o.res.push(it); });
      const all = new Set(Object.keys(canon));
      o.mine = o.mine && all.has(nn(o.mine)) ? canon[nn(o.mine)] : '';
      o.auto.unk = r.unk; s.err = null; s.msg = 'Squadre prese dal sito alle ' + nowHM() + '.';
      save(o);
    }).catch(e => { s.err = errMsg(e); s.msg = s.err === 'auth' ? 'Il sito dei risultati non ha ancora autorizzato Rosa 360.' : 'Lettura non riuscita.'; R(); })
      .finally(() => { s.busy = false; });
  };
  // torneo nuovo creato direttamente dal sito: formula, gironi e squadre li decide il sito
  window.trCreateSite = async () => {
    const w = sw(), link = val('tr-nsite'), wid = widOf(link);
    if (!wid) return toast('Non riconosco questo link. Incolla il link della pagina con le giornate del torneo.');
    w.site = link; w.siteMsg = 'Leggo il torneo dal sito…'; R();
    let data;
    try { data = await plmAll(wid); } catch (e) {
      w.siteMsg = errMsg(e) === 'auth' ? 'Il sito dei risultati non ha ancora autorizzato Rosa 360: per ora crea il torneo qui sotto e collegalo al sito più avanti, dalle impostazioni del torneo.' : 'Lettura non riuscita: ' + ((e && e.message) || 'errore') + '.';
      return R();
    }
    const sn = data.series.map(x => String(x.name || ''));
    const memo = sn.some(n => /gold/i.test(n)) && sn.some(n => /ottav/i.test(n));
    const base = (sn.find(n => /gir/i.test(n)) || sn[0] || '').replace(/\s*gir(?:one|\.)?\s*[A-H]\b.*$/i, '').replace(/\s+/g, ' ').trim();
    const name = (w.name || '').trim() || (base ? base.charAt(0) + base.slice(1).toLowerCase() : 'Torneo');
    const o = { id: newId(), v: 2, fmt: memo ? 'memorial' : 'groups', name, mine: '', legs: data.two ? 2 : 1, q: 0, groups: {}, res: [], ko: {}, force: {}, ov: {}, size: sizeOk(w.size) || teamSize(team()), auto: { url: link, wid, off: [] } };
    { const h = num(w.half); if (h) o.half = Math.min(h, 60); }
    o.auto.series = data.series.map(x => ({ id: +x.id, n: String(x.name || '').replace(/\s+/g, ' ').trim() }));
    const r = siteApply(o, data);
    if (GLn(o).length === 0) { w.siteMsg = 'Sul sito non ho trovato gironi con squadre. Crea il torneo qui sotto a mano.'; return R(); }
    if (memo && GLn(o).length !== 4) o.fmt = 'groups';
    o.auto.unk = r.unk;
    const s = st(); s.id = o.id; s.v = 'g'; s.g = null; s.sw = null;
    SYNC[o.id] = { msg: 'Aggiornato alle ' + nowHM() + ' · ' + allTeams(o).length + ' squadre, ' + o.res.length + ' risultati.' };
    try { localStorage.setItem(lsKey(o.id), String(Date.now())); } catch (e) {}
    save(o);
  };
  function siteCard(o) {
    const a = o.auto, s = SYNC[o.id] || {};
    if (!a || !a.wid) return '<div class="card"><b>Risultati automatici dal sito</b><p class="mu" style="white-space:normal">Se il torneo ha un sito con giornate e risultati (per esempio quello dello Sporting Club Mezzana), incolla qui il link della pagina: squadre, calendario e risultati di tutte le squadre si aggiornano da soli ogni volta che apri il torneo.</p>' +
      '<input id="tr-site" inputmode="url" placeholder="https://…" style="width:100%"><p style="margin:10px 0 0"><button class="p" onclick="trSiteLink()">Collega il sito</button></p></div>';
    const ser = (a.series || []).length ? '<details style="margin-top:10px"><summary class="mu">Gironi e fasi letti dal sito (' + a.series.length + ')</summary>' +
      a.series.map(x => '<label style="display:flex;gap:8px;align-items:center;font-weight:400;margin:6px 0"><input type="checkbox"' + ((a.off || []).includes(x.id) ? '' : ' checked') + ' onchange="trSiteSer(' + (+x.id) + ',this.checked)">' + E(x.n) + '</label>').join('') +
      '<p class="mu" style="white-space:normal">Togli la spunta a quello che non fa parte di questo torneo.</p></details>' : '';
    const auth = s.err === 'auth' ? '<p style="white-space:normal;color:var(--dg)"><b>Il centro sportivo deve ancora autorizzare l’app.</b> Il sito prende i risultati da Planimm, che li dà solo ai siti scelti dal centro. Chiedi al centro di aggiungere <b>https://rosa-360.vercel.app</b> ai siti autorizzati del widget: da quel momento l’aggiornamento parte da solo. Nel frattempo puoi usare l’importazione manuale nella scheda Partite.</p>' : '';
    const unk = (a.unk || []).length ? '<p style="white-space:normal">Squadre del sito che non trovo nei gironi: <b>' + a.unk.map(E).join(', ') + '</b>. Correggi qui sopra i nomi perché siano uguali a quelli del sito, oppure prendi direttamente le squadre del sito.</p><p style="margin:0 0 6px"><button class="s" onclick="trSiteTeams()">Usa le squadre del sito</button></p>' : '';
    return '<div class="card"><b>Risultati automatici dal sito</b><p class="mu" style="white-space:normal">Collegato a ' + E(hostOf(a.url)) + '. Squadre, calendario e risultati si aggiornano da soli quando apri il torneo.</p>' +
      '<p style="white-space:normal;margin:8px 0"><b>' + E(s.busy ? 'Aggiornamento in corso…' : (s.msg || 'Non ancora aggiornato.')) + '</b></p>' + auth + unk +
      '<p style="margin:10px 0 0"><button class="p" onclick="trSiteSync()"' + (s.busy ? ' disabled' : '') + '>Aggiorna ora</button> <button class="s" onclick="trSiteUnlink()">Scollega</button></p>' + ser + '</div>';
  }
  window.trSaveSettings = () => {
    const cur = T(); if (!cur) return;
    const o = clone(cur), name = val('tr-sn');
    if (!name) return toast('Scrivi il nome del torneo.');
    const ren = {}; let lost = 0;
    const edit = (old, nl) => { if (nl.length === old.length) old.forEach((x, i) => { if (norm(x) !== norm(nl[i])) ren[norm(x)] = nl[i]; }); return nl; };
    if (fmtOf(o) === 'ko') o.teams = edit(o.teams || [], lines(val('tr-sT')));
    else GL(o).forEach(g => { o.groups[g] = edit(o.groups[g], lines(val('tr-s' + g))); });
    const all = allTeams(o).map(norm);
    if (new Set(all).size !== all.length) return toast('Ci sono due squadre con lo stesso nome.');
    const fix = n => ren[norm(n)] || n, has = n => all.includes(norm(n));
    o.name = name;
    { const z = sizeOk(st().sz) || sizeOk(o.size) || teamSize(team()), h = num(val('tr-shm')); o.size = z; if (h) o.half = Math.min(h, 60); else delete o.half; st().sz = 0; }
    if (fmtOf(o) === 'groups' && document.getElementById('tr-sq')) { const mn = Math.min(...GL(o).map(g => o.groups[g].length)); o.q = Math.min(Math.max(0, num(val('tr-sq')) || 0), mn); }
    const before = (o.res || []).length;
    o.res = (o.res || []).map(r => ({ ...r, h: fix(r.h), a: fix(r.a) })).filter(r => has(r.h) && has(r.a));
    lost = before - o.res.length;
    Object.keys(o.ov || {}).forEach(k => { o.ov[k] = fix(o.ov[k]); if (!has(o.ov[k])) delete o.ov[k]; });
    if (o.mine) o.mine = has(fix(o.mine)) ? fix(o.mine) : '';
    st().imp = ''; save(o);
    toast('Torneo aggiornato' + (lost ? ' (' + lost + ' risultati di squadre tolte eliminati)' : ''), true);
  };
  window.trEditRes = i => { st().ed = i; R(); setTimeout(() => { const f = document.getElementById('tr-form'); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60); };
  window.trEdCancel = () => { delete st().ed; R(); };
  window.trDelRes = i => { const o = clone(T()); o.res.splice(i, 1); save(o); };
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
    '.tz.z1{background:#c9a227;color:#14171f}.tz.z2{background:#a0643c;color:#fff}' +
    '.tzl{display:flex;flex-wrap:wrap;gap:6px 14px;margin:2px 4px 10px;font-size:12px;color:var(--mu)}.tzl span{display:flex;align-items:center;gap:6px}.tzl .tz{display:inline-block;width:10px;height:10px;border-radius:3px}' +
    '.tqui{display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:14px;background:var(--ac2,rgba(11,122,67,.12));margin:8px 0 4px;white-space:normal}.tqui .ic{flex:none;color:var(--acf)}';
  document.head.appendChild(css);

  // zona di arrivo in classifica: Memorial 1ª–4ª Gold-Silver, 5ª–8ª Bronze-Copper; negli altri tornei le qualificate
  const zone = (o, i) => fmtOf(o) === 'memorial' ? (i < 4 ? ' z1' : i < 8 ? ' z2' : '') : (qOf(o) && i < qOf(o) ? ' z1' : '');
  const stRows = (o, g, full) => {
    const rows = standings(o, g), cut = fmtOf(o) === 'memorial' ? 4 : qOf(o);
    return '<table class="trt"><thead><tr><th>#</th><th class="l">Squadra</th><th>G</th><th>V</th><th>N</th><th>P</th>' + (full ? '<th class="w x">GF</th><th class="w x">GS</th>' : '') + '<th class="w">DR</th><th class="w">Pt</th></tr></thead><tbody>' +
      rows.map((r, i) => '<tr class="' + (norm(r.n) === norm(o.mine) ? 'me' : '') + (cut && i === cut - 1 && i < rows.length - 1 ? ' cut' : '') + '"><td><span class="tz' + zone(o, i) + '">' + (i + 1) + '</span></td><td class="l">' + E(r.n) + '</td><td>' + r.g + '</td><td>' + r.v + '</td><td>' + r.p + '</td><td>' + r.s + '</td>' +
        (full ? '<td class="x">' + r.gf + '</td><td class="x">' + r.ga + '</td>' : '') + '<td>' + (r.gf - r.ga > 0 ? '+' : '') + (r.gf - r.ga) + '</td><td><b>' + r.pt + '</b></td></tr>').join('') + '</tbody></table>';
  };

  // classifiche dei miei gironi, per la scheda "Classifiche" (in cima alla vista "Squadra")
  window.trClsPick = id => { st().cls = id; R(); };
  window.torneoClassifica = function () {
    if (X()) return '';
    const items = tourList().map(o => {
      if (!o.mine) return null;
      const g = GL(o).find(x => o.groups && o.groups[x] && o.groups[x].some(y => norm(y) === norm(o.mine))); return g ? { o, g } : null;
    }).filter(Boolean);
    if (!items.length) return '';
    const cur = items.find(i => i.o.id === st().cls) || items[0], o = cur.o, g = cur.g;
    const chips = items.length > 1 ? '<select aria-label="Scegli il torneo" style="width:100%;margin-bottom:8px" onchange="trClsPick(this.value)">' + items.map(i => '<option value="' + E(i.o.id) + '"' + (i === cur ? ' selected' : '') + '>' + E(i.o.name) + '</option>').join('') + '</select>' : '';
    return chips + '<div class="card" style="padding:10px 10px 6px"><b>' + E(o.name) + (GLn(o).length > 1 ? ' · Girone ' + g : '') + '</b><div style="overflow-x:auto">' + stRows(o, g, false) +
      '</div><p style="margin:8px 0 4px"><button class="s" onclick="trOpen();trPick(\'' + E(o.id) + '\')">' + ic('trophy') + ' Apri il torneo</button></p></div>';
  };

  // ---------- riquadro nella pagina principale (solo con un torneo in corso) ----------
  const myCat = k => { const m = /^(?:Q|S|F)(GOLD|SILVER|BRONZE|COPPER)/.exec(k); return m ? m[1] : null; };
  function homeItem(o) {
    if (!o.mine) return null;
    const me = norm(o.mine), inN = n => n && ((n.h && norm(n.h) === me) || (n.a && norm(n.a) === me));
    const apps = (S.matches || []).filter(m => m.tid === S.tid && norm(m.tourn) === norm(o.name));
    const anyRes = (o.res || []).length || Object.keys(o.ko || {}).length || apps.length;
    if (!anyRes) return null;                                            // non ancora iniziato
    if (apps.length) {                                                   // nessuna partita nell'ultimo mese e niente in programma: torneo lasciato a metà
      const lim = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
      if (!apps.some(m => !m.played || (m.date || '') >= lim)) return null;
    }
    const gl = GLn(o), myG = gl.find(g => o.groups[g].some(y => norm(y) === me));
    const groupsOpen = gl.length && gl.some(g => !gdone(o, g));
    if (groupsOpen || !hasKo(o)) {
      if (!myG) return null;
      if (!hasKo(o) && !groupsOpen) return null;                         // campionato concluso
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
    const names = (hasGroups(o) ? ['Gironi'] : []).concat(rn.length ? rn : hasKo(o) ? ['Fase finale'] : []);
    if (names.length < 2) return '';
    if (it.ph === 'g') return stepsHtml(names, 0, false);
    const ri = B ? B.rounds.findIndex(r => r.keys.includes(it.last)) : -1, off = hasGroups(o) ? 1 : 0, n = it.last ? it.N[it.last] : null;
    return stepsHtml(names, Math.max(off, ri + off), !!(n && n.w));
  }
  // Palmarès per la carta dei dirigenti: i tornei conclusi e come è andata la propria squadra
  window.trPalmares = tid => {
    if (tid !== S.tid) return [];
    const out = [];
    tourList().forEach(o => {
      try {
        if (!o.mine) return;
        const me = norm(o.mine);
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
          const gl = GLn(o), g = gl.find(x => o.groups[x].some(y => norm(y) === me));
          if (!g || gl.some(x => !gdone(o, x))) return;
          const pos = standings(o, g).findIndex(r => norm(r.n) === me) + 1;
          if (pos) out.push({ name: o.name, txt: pos + 'º posto' + (gl.length > 1 ? ' nel girone ' + g : '') });
        }
      } catch (e) {}
    });
    return out;
  };
  window.trHomeGo = (id, v, c, sel) => { trOpen(); const s = st(); const same = s.id === id; s.id = id; s.v = v; if (!same) s.g = null; s.c = c || null; s.sel = sel || null; s.sx = {}; R(); };
  window.torneoHome = function () {
    if (X()) return '';
    let items = [];
    try { items = tourList().map(homeItem).filter(Boolean); } catch (e) { return ''; }
    return items.map(it => {
      const o = it.o, id = E(o.id), me = norm(o.mine);
      // Riquadro compatto: nome, tappe del torneo e una riga sulla propria squadra; il tabellone completo si apre toccandolo
      const card = (sub, v, c, opp2) => '<button class="card thc" onclick="trHomeGo(\'' + id + '\',\'' + v + '\',\'' + (c || '') + '\')">' +
        '<span class="thh"><span><span class="thk">Torneo in corso</span><b>' + E(o.name) + '</b></span>' + ic('chev') + '</span>' + tourSteps(o, it) +
        '<span class="ths">' + E(sub) + '</span>' + (opp2 ? '<span class="ths tho">' + E(opp2) + '</span>' : '') + '</button>';
      const head = (sub, v, c) => '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><div style="flex:1;min-width:0"><b>' + E(o.name) + '</b><div class="mu" style="white-space:normal">' + sub + '</div></div>' +
        '<button class="s" onclick="trHomeGo(\'' + id + '\',\'' + v + '\',\'' + (c || '') + '\')">' + ic('trophy') + ' Apri</button></div>';
      if (it.ph === 'g') {
        const rows = standings(o, it.g), pos = rows.findIndex(r => norm(r.n) === me) + 1, r = rows[pos - 1];
        const sub = (GLn(o).length > 1 ? 'Fase a gironi · Girone ' + it.g : 'Classifica') + ' · ' + pos + 'ª su ' + rows.length + ' · ' + r.pt + ' pt in ' + r.g + (r.g === 1 ? ' partita' : ' partite');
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
          extra = '<div style="max-width:260px">' + boxHtml(n, o, 'trHomeSel') + '</div><p class="mu" style="white-space:normal;margin:6px 0 4px">' + (gs ? 'Chi vince va nel tabellone Gold, chi perde nel Silver.' : 'Chi vince va nel tabellone Bronze, chi perde nel Copper.') + '</p>';
          c = 'OT';
        }
      } else {
        const B = bracketGeneric(o); cols = B.rounds.map(rd => ({ t: rd.title, keys: rd.keys }));
      }
      return card(sub, 'b', c, opp2);
    }).join('');
  };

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
    return '<label>Si gioca a</label><div class="seg" role="radiogroup" id="' + hid + '-sz">' + SIZES.map(n => '<button type="button" role="radio" data-n="' + n + '" aria-checked="' + (n === cur) + '" class="' + (n === cur ? 'on' : '') + '" onclick="' + onSize + '">' + n + '</button>').join('') + '</div>' +
      '<p class="mu" style="white-space:normal">Le partite di questo torneo useranno da sole i moduli, la formazione e il campo del calcio a ' + cur + '.</p>' +
      '<label for="' + hid + '">Minuti per tempo (facoltativo)</label><input id="' + hid + '" type="number" min="1" max="60" inputmode="numeric" placeholder="' + (cur === 11 ? 45 : 25) + '" value="' + E(half || '') + '"' + (onHalf ? ' oninput="' + onHalf + '"' : '') + '>';
  }
  window.trSetSz = n => { const cur = T(); if (!cur || !sizeOk(n)) return; st().sz = +n; document.querySelectorAll('#tr-shm-sz button').forEach(b => { const on = +b.dataset.n === +n; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); };
  function setupView(canBack) {
    const w = sw(), fm = w.fm;
    const chip = (k, n) => '<button class="chip' + (fm === k ? ' on' : '') + '" onclick="trSwFm(\'' + k + '\')">' + n + '</button>';
    const ta = (g, ph) => '<label for="tr-g' + g + '">' + ph + '</label><textarea id="tr-g' + g + '" rows="5" style="width:100%" oninput="trSwG(\'' + g + '\',this.value)">' + E(w.tg[g] || '') + '</textarea>';
    const desc = { league: 'Un solo girone con tutte le squadre. Classifica a punti, con la possibilità di una fase finale.', groups: 'Più gironi, con la possibilità di una fase finale a eliminazione diretta dei primi di ogni girone.', ko: 'Solo eliminazione diretta, senza gironi: gli accoppiamenti seguono l’ordine delle teste di serie.', memorial: 'Quattro gironi da otto, poi ottavi, quarti, semifinali Play Off/Play Out e finali nelle categorie Gold, Silver, Bronze e Copper.' }[fm];
    const ng = fm === 'league' ? 1 : fm === 'memorial' ? 4 : Math.min(8, Math.max(2, +w.ng || 2));
    let body = '';
    if (fm === 'ko') body = '<label for="tr-list">Squadre (una per riga, la prima è la testa di serie n. 1)</label><textarea id="tr-list" rows="8" style="width:100%" oninput="trSw(\'list\',this.value)">' + E(w.list || '') + '</textarea>';
    else {
      if (fm === 'memorial') body += '<p><button class="s" onclick="trPreset()">Compila con il Memorial Stefanelli 2026</button></p>';
      if (fm === 'groups') body += '<label for="tr-ng">Numero di gironi</label><select id="tr-ng" onchange="trSwR(\'ng\',this.value)">' + [2, 3, 4, 5, 6, 7, 8].map(n => '<option' + (n === ng ? ' selected' : '') + '>' + n + '</option>').join('') + '</select>';
      if (fm !== 'memorial') {
        body += '<label for="tr-lg">Partite tra le squadre dello stesso girone</label><select id="tr-lg" onchange="trSwR(\'legs\',this.value)"><option value="1"' + (+w.legs !== 2 ? ' selected' : '') + '>Solo andata</option><option value="2"' + (+w.legs === 2 ? ' selected' : '') + '>Andata e ritorno</option></select>' +
          '<label for="tr-q">' + (fm === 'league' ? 'Quante squadre passano alla fase finale (0 = nessuna, è solo un campionato)' : 'Quante squadre per girone passano alla fase finale a eliminazione diretta (0 = nessuna)') + '</label><input id="tr-q" type="number" min="0" max="16" inputmode="numeric" value="' + E(w.q || 0) + '" oninput="trSw(\'q\',this.value)">';
      }
      for (let i = 0; i < ng; i++) body += ta(LET[i], ng === 1 ? 'Squadre (una per riga)' : 'Girone ' + LET[i] + ' (una squadra per riga)');
    }
    const fromSite = '<div class="card"><h3>Dal sito del torneo</h3><p class="mu" style="white-space:normal">Il torneo ha un sito con giornate e risultati? Incolla il link della pagina: gironi, squadre, calendario e risultati li prende l’app, e poi si aggiornano da soli.</p>' +
      '<input id="tr-nsite" inputmode="url" placeholder="https://…" style="width:100%" value="' + E(w.site || '') + '"><p style="margin:10px 0 0"><button class="p" onclick="trCreateSite()">Crea dal sito</button></p>' +
      (w.siteMsg ? '<p style="white-space:normal;margin:10px 0 0"><b>' + E(w.siteMsg) + '</b></p>' : '') + '</div>';
    return fromSite + '<div class="card"><h3>' + 'Nuovo torneo a mano' + '</h3><div class="csl">' + chip('league', 'Campionato') + chip('groups', 'Più gironi') + chip('ko', 'Eliminazione diretta') + chip('memorial', 'Memorial') + '</div>' +
      '<p class="mu" style="white-space:normal">' + desc + '</p>' +
      '<label for="tr-name">Nome del torneo</label><input id="tr-name" maxlength="80" placeholder="es. Campionato CSI 2026/27" value="' + E(w.name || '') + '" oninput="trSw(\'name\',this.value)">' +
      sizeFields(sizeOk(w.size) || teamSize(team()), w.half, 'trSwSz(this.dataset.n)', 'trSw(\'half\',this.value)', 'tr-hm') +
      '<p class="mu" style="white-space:normal">Per far entrare da sole le partite della tua squadra, usa questo stesso nome nel campo «Torneo / campionato» quando crei le partite. Le squadre si possono aggiungere o correggere più avanti, in Impostazioni.</p>' +
      body + '<p style="margin-top:12px"><button class="p" onclick="trCreate()">Crea il torneo</button>' + (canBack ? ' <button class="s" onclick="trList()">Annulla</button>' : '') + '</p></div>';
  }

  function groupsView(o, mgr, part) {
    const gl = GLn(o), s = st(), g = gl.includes(s.g) ? s.g : (gl[0] || 'A'), done = gdone(o, g), multi = gl.length > 1, two = legsOf(o) === 2;
    const chips = multi ? '<div class="csl">' + gl.map(x => '<button class="chip' + (x === g ? ' on' : '') + '" onclick="trGo(null,\'' + x + '\')">Girone ' + x + '</button>').join('') + '</div>' : '';
    const cut = fmtOf(o) === 'memorial' ? 'Le prime 4 vanno agli ottavi Gold-Silver, dalla 5ª all’8ª agli ottavi Bronze-Copper. ' : (qOf(o) ? 'Le prime ' + qOf(o) + ' passano alla fase finale. ' : '');
    const tbl = '<div class="card" style="padding:6px 10px;overflow-x:auto">' + stRows(o, g, true) + '</div><p class="mu" style="white-space:normal">' + cut + 'A parità di punti: differenza reti, poi gol fatti. ' +
      (hasKo(o) ? (done ? 'Girone concluso.' : 'Il tabellone usa questo girone solo quando tutte le partite sono inserite' + (mgr ? ', oppure se lo segni come concluso.' : '.')) : '') + '</p>';
    const force = mgr && hasKo(o) ? '<p><button class="s" onclick="trForce(\'' + g + '\')">' + ((o.force && o.force[g]) ? 'Riapri il girone' : 'Segna il girone come concluso') + '</button></p>' : '';
    const mine = mgr && !o.mine ? '<div class="card"><b>Qual è la tua squadra?</b><p class="mu" style="white-space:normal">Scegliila: le tue partite registrate nell’app con il nome «' + E(o.name) + '» entreranno da sole nelle classifiche.</p><select onchange="trMine(this.value)"><option value="">Scegli…</option>' +
      gl.map(x => '<optgroup label="' + (multi ? 'Girone ' + x : 'Squadre') + '">' + o.groups[x].map(n => '<option>' + E(n) + '</option>').join('') + '</optgroup>').join('') + '</select></div>' : '';
    const names = o.groups[g], man0 = o.res || [], inGr = n => names.some(x => norm(x) === norm(n));
    const ed = Number.isInteger(s.ed) && man0[s.ed] && inGr(man0[s.ed].h) && inGr(man0[s.ed].a) ? man0[s.ed] : null;
    const opts = cur => names.map(n => '<option' + (cur && norm(cur) === norm(n) ? ' selected' : '') + '>' + E(n) + '</option>').join(''), iv = f => ed && ed[f] != null ? ' value="' + E(ed[f]) + '"' : '';
    const form = mgr ? '<div class="card" id="tr-form"' + (ed ? ' style="outline:2px solid var(--acf)"' : '') + '><h3>' + (ed ? 'Modifica il risultato' : 'Inserisci un risultato') + (multi ? ' · Girone ' + g : '') + '</h3>' + (ed ? '<input type="hidden" id="tr-ed" value="' + s.ed + '">' : '') +
      '<div class="row"><select id="tr-h"><option value="">Casa</option>' + opts(ed && ed.h) + '</select><select id="tr-a"><option value="">Ospite</option>' + opts(ed && ed.a) + '</select></div>' +
      '<div class="row" style="margin-top:8px"><input id="tr-gh" type="number" min="0" max="99" inputmode="numeric" placeholder="Gol casa"' + iv('gh') + '><input id="tr-ga" type="number" min="0" max="99" inputmode="numeric" placeholder="Gol ospite"' + iv('ga') + '></div>' +
      '<div class="row" style="margin-top:8px"><input id="tr-dn" type="number" min="1" max="99" inputmode="numeric" placeholder="Giornata (facoltativa)"' + iv('dn') + '></div><p style="margin:10px 0 0"><button class="p" onclick="trAddRes()">' + (ed ? 'Salva modifica' : 'Salva risultato') + '</button>' + (ed ? ' <button class="s" onclick="trEdCancel()">Annulla</button>' : '') + '</p>' +
      '<p class="mu" style="white-space:normal">' + (two ? 'Andata e ritorno: la stessa coppia con casa e ospite invertiti è un’altra partita; se esiste già lo stesso incontro, viene sostituito.' : 'Se esiste già il risultato di quella coppia, viene sostituito (si gioca solo l’andata).') + '</p></div>' : '';
    const up = appList(o).filter(r => !r.played && r.g === g);
    // calendario letto dal sito: partite del girone ancora senza risultato (quelle già nell'app non si ripetono)
    (o.cal || []).forEach(c => { if (c.g !== g) return; const k = [nn(c.h), nn(c.a)].sort().join('|'); if (up.some(r => [nn(r.h), nn(r.a)].sort().join('|') === k && (!r.date || !c.date || r.date === c.date))) return; if (gres(o, g).some(r => [nn(r.h), nn(r.a)].sort().join('|') === k && legsOf(o) === 1)) return; up.push(c); });
    up.sort((p, q) => ((p.date || '9') + (p.time || '')) < ((q.date || '9') + (q.time || '')) ? -1 : 1);
    const upH = up.length ? '<h2>Prossime partite' + (multi ? ' · Girone ' + g : '') + '</h2><div class="card">' + up.map(r => '<div class="trk"><div class="tm"><span>' + E(r.h) + '</span></div><div class="tm"><span>' + E(r.a) + '</span></div><span class="mu">' + E([r.dn ? 'Giornata ' + r.dn : '', dmy(r.date), r.time, r.field ? cap(r.field) : ''].filter(Boolean).join(' · ') || 'data da definire') + '</span></div>').join('') + '</div>' : '';
    const list = gres(o, g).sort((p, q) => (q.date || '') < (p.date || '') ? -1 : (q.date || '') > (p.date || '') ? 1 : 0), man = o.res || [];
    const per = Math.max(1, Math.floor(names.length / 2));
    const rowH = r => {
      const i = r.auto ? -1 : man.findIndex(x => x.h === r.h && x.a === r.a && x.gh === r.gh && x.ga === r.ga);
      return '<div class="trk"><div class="tm"><span>' + E(r.h) + '</span><b>' + r.gh + '</b></div><div class="tm"><span>' + E(r.a) + '</span><b>' + r.ga + '</b></div>' +
        (r.auto ? '<span class="mu">' + (r.date ? dmy(r.date) + ' · ' : '') + 'dalle partite dell’app</span>' : (mgr && i >= 0 ? '<span style="display:flex;gap:6px"><button class="s" onclick="trEditRes(' + i + ')">Modifica</button><button class="s" onclick="trDelRes(' + i + ')">Elimina</button></span>' : '')) + '</div>';
    };
    const byDn = {}; list.forEach(r => { (byDn[r.dn || 0] = byDn[r.dn || 0] || []).push(r); });
    const maxDn = Math.max(0, ...Object.keys(byDn).map(Number));
    const dkeys = []; for (let d = 1; d <= maxDn; d++) dkeys.push(d); if ((byDn[0] || []).length && maxDn) dkeys.push(0);
    const sel = s.dn === 'all' ? 'all' : (dkeys.includes(s.dn) ? s.dn : (maxDn || 'all'));
    const incomplete = d => d > 0 && (byDn[d] || []).length < per;
    const dchips = dkeys.length ? '<div class="csl">' + ['all'].concat(dkeys).map(k => '<button class="chip' + (k === sel ? ' on' : '') + '" onclick="trDn(\'' + k + '\')">' + (k === 'all' ? 'Tutte' : (k === 0 ? 'Senza n.' : 'G' + k + (incomplete(k) ? ' !' : ''))) + '</button>').join('') + '</div>' : '';
    const dayBlock = d => {
      const arr = byDn[d] || [];
      if (d === 0) return '<div style="margin-top:10px"><b>' + (maxDn ? 'Senza numero di giornata' : 'Risultati') + '</b> <span class="mu">' + arr.length + ' partite</span></div>' + arr.map(rowH).join('');
      const miss = arr.length < per, senza = names.filter(n => !arr.some(r => nn(r.h) === nn(n) || nn(r.a) === nn(n)));
      return '<div style="margin-top:10px"><b>Giornata ' + d + '</b> <span class="' + (miss ? '' : 'mu') + '" style="' + (miss ? 'color:var(--dg);font-weight:700' : '') + '">' + arr.length + '/' + per + ' partite</span>' +
        (miss && senza.length && senza.length < names.length ? '<div class="mu" style="white-space:normal">Senza risultato: ' + senza.map(E).join(', ') + '</div>' : '') + '</div>' + arr.map(rowH).join('');
    };
    const shown = !dkeys.length ? [0] : (sel === 'all' ? dkeys : [sel]);
    const lstBody = shown.map(dayBlock).join('');
    const lst = list.length ? '<h2>Risultati inseriti (' + list.length + ')</h2>' + dchips + '<div class="card">' + lstBody + '</div>' : '';
    const imp = mgr ? '<div class="card"><b>Importa dal sito dei risultati</b><p class="mu" style="white-space:normal">Sulla pagina delle giornate apri gli strumenti del browser (F12) → Rete → richiesta «data?widgetId…» → scheda Response, copia tutto e incollalo qui. Puoi incollarne più di seguito (una per giornata). Vengono importate solo le partite dei gironi con risultato confermato.</p><textarea id="tr-imp" rows="4" style="width:100%" placeholder="Incolla qui la risposta…"></textarea>' +
      '<p style="margin:10px 0 0"><button class="p" onclick="trImport()">Importa</button></p>' + (st().imp ? '<p style="white-space:normal;margin:10px 0 0"><b>' + E(st().imp) + '</b></p>' : '') + '</div>' : '';
    const legend = fmtOf(o) === 'memorial' ? '<div class="tzl"><span><i class="tz z1"></i>1ª–4ª: ottavi Gold-Silver</span><span><i class="tz z2"></i>5ª–8ª: ottavi Bronze-Copper</span></div>'
      : (qOf(o) && hasKo(o) ? '<div class="tzl"><span><i class="tz z1"></i>Qualificate alla fase finale</span></div>' : '');
    const srcNote = o.auto && o.auto.wid ? '<p class="mu" style="white-space:normal;margin:0 2px 10px">' + ic('refresh') + ' Squadre, calendario e risultati arrivano in automatico da ' + E(hostOf(o.auto.url)) + '.</p>' : '';
    if (part === 'p') return chips + srcNote + (upH || '') + (lst || (upH ? '' : '<div class="card mu">Ancora nessun risultato in questo girone.</div>')) + form + imp;
    // legenda delle zone subito sotto la tabella, prima delle note
    return chips + tbl.replace('</div><p class="mu"', '</div>' + legend + '<p class="mu"') + force + mine;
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
  function boxHtml(n, o, act) {
    if (!n) return '';
    const r = n.r, sel = st().sel === n.key, me = norm(o.mine);
    // etichette brevi per i posti ancora da decidere (quella completa resta nel tooltip e nel dettaglio)
    const sh = l => String(l || '').replace(/^Vincente /, 'Vinc. ').replace(/^Perdente /, 'Perd. ').replace(/ (Gold|Silver|Bronze|Copper)$/, '').replace(/ (Play Off|Play Out)/, '')
      .replace(/Semifinale (\d)/, 'Semi $1').replace(/° Ottavo .*$/, '° Ottavo').replace(/Quarti di finale · partita /, 'Quarti ').replace(/Ottavi di finale · partita /, 'Ottavi ').replace(/Semifinali · partita /, 'Semi ').replace(/Turno (\d+) · partita /, 'Turno $1 · ');
    const row = (x, lab, g, p) => {
      const win = n.w && x && n.w === x, lose = n.w && x && n.w !== x;
      const cls = (x ? '' : 'tph') + (win ? ' tw' : '') + (lose ? ' tlo' : '') + (x && me && norm(x) === me ? ' tmine' : '');
      return '<div class="tbr2 ' + cls + '"><span title="' + E(x || lab) + '">' + E(x || sh(lab)) + '</span><b>' + (n.bye || g == null ? '' : g) + (p != null ? ' <span class="tpk">(' + p + ')</span>' : '') + '</b></div>';
    };
    const mine = me && ((n.h && norm(n.h) === me) || (n.a && norm(n.a) === me));
    return '<button class="tbx' + (sel ? ' on' : '') + (mine ? ' me' : '') + '" onclick="' + (act || 'trSel') + '(\'' + n.key + '\')" aria-label="' + E(n.title) + '">' +
      '<div class="tbn">' + E(String(n.title).replace(/ (Gold|Silver|Bronze|Copper)$/, '').replace(/ (Play Off|Play Out)/, '').replace(/ (Gold-Silver|Bronze-Copper)$/, '').replace(/^.* · partita /, 'Partita ')) + (n.two ? ' A/R' : '') + '</div>' + row(n.h, n.hl, r ? r.gh : null, r ? r.ph : null) + row(n.a, n.al, r ? r.ga : null, r ? r.pa : null) + '</button>';
  }
  // cols: [{ t: titolo del turno, keys: [...] }], ogni turno ha metà partite del precedente, in ordine (la partita j nasce da 2j e 2j+1)
  let brI = 0;
  function bracketHtml(cols, N, o, act) {
    const i = act ? -1 : brI++;
    return '<div class="tbr"' + (act ? '' : ' data-bi="' + i + '" onscroll="trSx(' + i + ',this.scrollLeft)"') + '>' + cols.map(c => '<div class="tbc"><div class="tbt">' + E(c.t) + '</div><div class="tbl' + (c.keys.length === 1 ? ' one' : '') + '">' +
      c.keys.map(k => '<div class="tbm">' + boxHtml(N[k], o, act) + '</div>').join('') + '</div></div>').join('') + '</div>';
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
    const pen = '<p class="mu" style="white-space:normal">Parità dopo i tempi regolamentari: calci di rigore' + (fmtOf(o) === 'memorial' ? ' (5 a testa). Le semifinali si giocano con andata e ritorno: conta la somma dei gol e, se è in parità, i rigori alla fine del ritorno' : '') + '. I rigori sono tra parentesi.</p>';
    if (fmtOf(o) === 'memorial') {
      const N = bracketMemorial(o), s = st(), c = s.c || 'OT';
      const tabs = [['OT', 'Ottavi'], ...CATS.map(([k, n]) => [k, n])];
      const chips = '<div class="csl">' + tabs.map(([k, n]) => '<button class="chip' + (k === c ? ' on' : '') + '" onclick="st_c(\'' + k + '\')">' + n + '</button>').join('') + '</div>';
      const rg = (p, n) => Array.from({ length: n }, (_, i) => p + (i + 1));
      const grid = (t, keys) => '<h2>' + t + '</h2><div class="tbg">' + keys.map(k => boxHtml(N[k], o)).join('') + '</div>';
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
  const compSub = o => hasGroups(o) ? (fmtOf(o) === 'memorial' ? GLn(o).length + ' gironi · fasi finali' : GLn(o).length > 1 ? GLn(o).length + ' gironi' + (hasKo(o) ? ' · fase finale' : '') : (hasKo(o) ? 'Girone · fase finale' : 'Campionato')) : 'Eliminazione diretta';
  const compCard = (o, on) => '<button class="tcp' + (on ? ' on' : '') + '" onclick="trPick(\'' + E(o.id) + '\')"><span class="tcpk">' + ic('trophy') + (o.mine ? E(o.mine) : 'Torneo') + '</span><b>' + E(o.name) + '</b><span>' + E(compSub(o) + ' · a ' + (sizeOk(o.size) || teamSize(team()))) + '</span></button>';
  window.torneoView = function (t, mgr) {
    const x = X(), s = st(), list = x ? [] : tourList();
    const toCal = S.fan ? '<p style="margin:6px 0"><button class="s" onclick="trBack()">' + ic('back') + ' Partite</button></p>' : '';
    const back = x ? '<p style="margin:6px 0"><button class="s" onclick="' + (x.back || 'trList()') + '">' + ic('back') + ' Indietro</button></p>' : toCal;
    const hd = '<div class="pg-hd"><div><span class="pg-k">' + E((team() || {}).name || '') + '</span><h1>Tornei e campionati</h1></div></div>';
    if (!x) {
      if (s.v === 'new' && mgr) return toCal + hd + (list.length ? '<div class="tcps">' + list.map(o => compCard(o, false)).join('') + '</div>' : '') + setupView(list.length > 0);
      if (!list.find(q => q.id === s.id)) {
        if (!list.length) { if (mgr) { s.v = 'new'; return toCal + hd + setupView(false); } return toCal + hd + emptyState('trophy', 'Nessun torneo', 'Qui vedrai gironi, classifiche e tabellone dei tornei della squadra.', ''); }
        s.id = list[0].id; s.v = hasGroups(list[0]) ? 'g' : 'b';
      }
    }
    const comps = x ? '' : '<div class="tcps">' + list.map(o => compCard(o, o.id === s.id)).join('') + (mgr ? '<button class="tcp add" onclick="trNew()">' + ic('plus') + '<b>Nuovo</b></button>' : '') + '</div>';
    const o = T();
    if (!o) return back + '<div class="card mu">Torneo non disponibile.</div>';
    siteAuto(o, mgr);
    let v = s.v === 'x' ? 'x' : s.v === 'b' ? 'b' : s.v === 'p' ? 'p' : 'g';
    if (v === 'p' && !hasGroups(o)) v = 'b';
    if (v === 'g' && !hasGroups(o)) v = 'b';
    if (v === 'b' && !hasKo(o)) v = 'g';
    if (v === 'x' && !mgr) v = hasGroups(o) ? 'g' : 'b';
    const tab = (k, n) => '<button role="tab" aria-selected="' + (v === k) + '" class="' + (v === k ? 'on' : '') + '" onclick="trGo(\'' + k + '\')">' + n + '</button>';
    const tabs = '<div class="cl-seg tseg" role="tablist">' + (hasGroups(o) ? tab('g', 'Classifica') : '') + (hasKo(o) ? tab('b', 'Tabellone') : '') + (hasGroups(o) ? tab('p', 'Partite') : '') + (mgr ? '<button role="tab" aria-label="Impostazioni del torneo" aria-selected="' + (v === 'x') + '" class="tgear' + (v === 'x' ? ' on' : '') + '" onclick="trGo(\'x\')">' + ic('gear') + '</button>' : '') + '</div>';
    let body;
    if (v === 'b') body = bracketView(o, mgr);
    else if (v === 'x') {
      const ko = fmtOf(o) === 'ko', gl = GL(o);
      const mineSel = hasGroups(o) ? '<div class="card"><b>La mia squadra nel torneo</b><label>Scegli</label><select onchange="trMine(this.value)"><option value="">Nessuna</option>' +
        gl.map(g => '<optgroup label="' + (gl.length > 1 ? 'Girone ' + g : 'Squadre') + '">' + o.groups[g].map(n => '<option' + (norm(n) === norm(o.mine) ? ' selected' : '') + '>' + E(n) + '</option>').join('') + '</optgroup>').join('') + '</select>' +
        '<p class="mu" style="white-space:normal">Le partite della tua squadra con torneo «' + E(o.name) + '» entrano da sole nelle classifiche.</p></div>' : '';
      body = '<div class="card"><h3>Modifica il torneo</h3><p class="mu" style="white-space:normal">' + E(fmtText(o)) + '</p><label for="tr-sn">Nome del torneo</label><input id="tr-sn" maxlength="80" value="' + E(o.name) + '">' +
        sizeFields(sizeOk(st().sz) || sizeOk(o.size) || teamSize(team()), o.half, 'trSetSz(this.dataset.n)', '', 'tr-shm') +
        (fmtOf(o) === 'groups' ? '<label for="tr-sq">Squadre per girone che passano alla fase finale (0 = nessuna)</label><input id="tr-sq" type="number" min="0" max="16" inputmode="numeric" value="' + E(o.q || 0) + '">' : '') +
        (ko ? '<label for="tr-sT">Squadre (una per riga, in ordine di testa di serie)</label><textarea id="tr-sT" rows="8" style="width:100%">' + E((o.teams || []).join('\n')) + '</textarea>'
          : gl.map(g => '<label for="tr-s' + g + '">' + (gl.length > 1 ? 'Girone ' + g + ' (una squadra per riga)' : 'Squadre (una per riga)') + '</label><textarea id="tr-s' + g + '" rows="6" style="width:100%">' + E(o.groups[g].join('\n')) + '</textarea>').join('')) +
        '<p class="mu" style="white-space:normal">Per correggere il nome di una squadra cambia la riga senza spostarla: i suoi risultati restano. Per aggiungere una squadra che si iscrive dopo, aggiungi una riga. Se togli righe, i risultati di quelle squadre vengono eliminati. Se cambi il nome del torneo, ricordati di usare lo stesso nome nelle partite della squadra.</p><p><button class="p" onclick="trSaveSettings()">Salva modifiche</button></p></div>' +
        siteCard(o) + mineSel + '<div class="card"><p style="margin:0"><button class="d" onclick="trDelete()">Elimina il torneo</button></p></div>';
    } else body = groupsView(o, mgr, v);
    return back + (x ? '<h1 style="margin:4px 2px 12px">' + E(o.name) + '</h1>' : hd + comps) + tabs + body;
  };
})();
