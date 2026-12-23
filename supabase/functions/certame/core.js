// Lettura di Certame e aggiornamento di un torneo: è la stessa logica della sezione "risultati automatici da Certame" di torneo.js,
// senza schermo. Se cambia una, va cambiata anche l'altra.
const LET = 'ABCDEFGH';
const norm = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
const nn = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
export const clone = o => JSON.parse(JSON.stringify(o));
const legsOf = o => (o.legs === 2 ? 2 : 1);
const GL = o => Object.keys(o.groups || {}).sort();
const GLn = o => GL(o).filter(g => (o.groups[g] || []).length);
const fnClean = t => String(t || '').replace(/[<>&"]/g, '').trim().slice(0, 40);
const samePair = (x, y) => (nn(x.h) === nn(y.h) && nn(x.a) === nn(y.a)) || (nn(x.h) === nn(y.a) && nn(x.a) === nn(y.h));
const sameScore = (x, y) => nn(x.h) === nn(y.h) ? +x.gh === +y.gh && +x.ga === +y.ga : +x.gh === +y.ga && +x.ga === +y.gh;
// Stessa partita scritta in due posti (a mano, dal sito, nell'app). Con andata e ritorno la coppia non basta, e nelle partite dell'app
// la propria squadra è sempre la prima: contano la giornata, altrimenti il giorno (entro 3), altrimenti il punteggio.
const sameGame = (o, x, y) => samePair(x, y) && (legsOf(o) === 1 || (x.dn && y.dn ? +x.dn === +y.dn : x.date && y.date ? Math.abs(new Date(x.date) - new Date(y.date)) <= 3 * 864e5 : sameScore(x, y)));
// partita creata dal database a partire da un risultato del torneo condiviso (stour_sync): il risultato è già nel torneo
const isFT = m => !!m.fromTour || /^st[0-9a-f]{20}$/.test(m.id || '');
const pairKey = (o, r) => legsOf(o) === 2 ? norm(r.h) + '>' + norm(r.a) : [norm(r.h), norm(r.a)].sort().join('|');
const tphOf = m => (m.tph != null && m.tph !== '' ? +m.tph : null);
const grpM = m => !m.ph || m.ph === 'G' || (m.ph === 'A' && tphOf(m) != null);
const CDB = 'projects/mspprato-a804d/databases/(default)/documents', CURL = 'https://firestore.googleapis.com/v1/' + CDB;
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
export async function siteData(cid) {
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
// nome nei gironi: uguale, altrimenti l'unico che lo contiene o è contenuto (come pairer in torneo.js)
const gName = (all, n) => {
  const k = nn(n); if (!k) return null;
  const ex = all.find(y => nn(y) === k); if (ex) return ex;
  const part = k.length >= 4 ? all.filter(y => nn(y).length >= 4 && (nn(y).includes(k) || k.includes(nn(y)))) : [];
  return part.length === 1 ? part[0] : null;
};
// Mette nel torneo intero (non in una vista) i dati letti dal sito; restituisce cosa è cambiato e cosa non si è potuto abbinare.
export function siteApply(o, data, app, links) {   // app = partite dell'app delle squadre collegate; links = { nome nel torneo: id squadra }
  const a = o.auto; a.fi = a.fi || []; a.nm = a.nm || {}; o.fasi = o.fasi || [];
  const isL = n => Object.keys(links).some(k => nn(k) === nn(n));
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
    const mine = [], all = GL(v).flatMap(g => v.groups[g]), inv = {}; Object.keys(links).forEach(k => { inv[links[k]] = k; });
    app.forEach(m => {
      if (norm(m.tourn) !== norm(o.name) || !grpM(m) || isFT(m)) return;
      const t = tphOf(m); if (t != null && t !== i) return;
      const h = gName(all, inv[m.tid]), w = gName(all, m.opp);
      if (!h || !w || nn(h) === nn(w) || !GL(v).some(g => v.groups[g].includes(h) && v.groups[g].includes(w))) return;
      mine.push({ h, a: w, gh: +m.gf || 0, ga: +m.ga || 0, played: !!m.played, date: m.date || '', dn: m.ph === 'G' ? +m.dn || 0 : 0 });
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
  return rep;
}
// confronto che non dipende dall'ordine dei campi (il database li riordina)
export const canon = x => Array.isArray(x) ? '[' + x.map(canon).join() + ']' : x && typeof x === 'object' ? '{' + Object.keys(x).filter(k => x[k] !== undefined).sort().map(k => k + ':' + canon(x[k])).join() + '}' : JSON.stringify(x);
