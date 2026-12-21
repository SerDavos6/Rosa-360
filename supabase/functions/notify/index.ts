// Edge Function "notify": invia le notifiche push ai membri di una squadra e ai tifosi che la seguono.
// Va pubblicata SENZA verifica JWT (--no-verify-jwt): si protegge con l'intestazione x-webhook-secret.
//
// Tre casi:
//  - INSERT  → nuova partita fissata
//  - UPDATE  → partita segnata come giocata (risultato finale)
//  - LIVE    → diretta in corso: calcio d'inizio, gol, autogol, rigore parato, espulsione, fine 1° tempo, inizio 2° tempo
//  - SOON    → promemoria un'ora prima: lo lancia pg_cron ogni 15 minuti, avvisa delle partite che iniziano tra 45 e 60 minuti
//  - TEST    → notifica di prova, solo ai telefoni di chi la chiede (Profilo → "Prova notifica")
//  - CHAT    → nuovo messaggio tra amministratore e dirigenti (trigger su app_chat, vedi supabase/chat-dirigenti.sql):
//              i destinatari (to) li sceglie il database
// Impostazioni sul profilo (docs/profiles): liveOff = niente notifiche della diretta; muteT = squadre silenziate (giocatori e dirigenti).
// Tutte le notifiche di una partita hanno lo stesso tag ("match-<id>"): ognuna prende il posto della precedente,
// così sul telefono resta una sola notifica che si aggiorna con il risultato.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const env = (k: string) => Deno.env.get(k) ?? "";
const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
webpush.setVapidDetails(env("VAPID_SUBJECT"), env("VAPID_PUBLIC"), env("VAPID_PRIVATE"));

const done = (msg: string, status = 200) => new Response(msg, { status });

type Ev = { k?: string; p?: string | null; a?: string | null; gk?: string | null; m?: number };
type Clock = { base?: number; since?: number | null } | null | undefined;
type Payload = { title: string; body: string; tag: string; url: string; renotify?: boolean };

const HALF = 25 * 60000; // durata di un tempo, come nell'app

// Messaggio della diretta: confronta la partita prima e dopo la modifica. null = niente da notificare.
export function liveMessage(
  id: string, m: Record<string, any>, o: Record<string, any>, tn: string, nick: (id?: string | null) => string,
): Payload | null {
  if (m.played === true) return null; // il risultato finale lo manda il caso UPDATE
  const opp = m.opp ?? "Avversari";
  const score = `${tn} ${+m.gf || 0}–${+m.ga || 0} ${opp}`;
  const base = { tag: "match-" + id, url: "./?partita=" + encodeURIComponent(id) };
  const out = (body: string, renotify = true): Payload => ({ ...base, title: "🔴 " + score, body, renotify });
  const min = (e: Ev) => (e.m && e.m > 1 ? `${e.m}' ` : ""); // minuto davanti, come nella cronaca

  const c: Clock = m.clock, oc: Clock = o.clock;
  const started = (x: Clock) => !!x && (!!x.since || +(x.base ?? 0) > 0);

  // calcio d'inizio: il cronometro parte per la prima volta
  if (!started(oc) && c?.since && !m.ht) return out("Calcio d'inizio! La partita è iniziata.");
  // fine primo tempo
  if (!o.ht && m.ht) return out("Fine primo tempo.");
  // inizio secondo tempo: dopo l'intervallo il cronometro riparte da 25:00
  if (m.ht && oc && !oc.since && c?.since && +(c.base ?? 0) === +(m.ht.b ?? HALF)) return out("Inizia il secondo tempo.");

  const ev: Ev[] = m.events ?? [], evo: Ev[] = o.events ?? [];
  // diretta fatta senza cronometro: il primo evento segna anche l'inizio della partita
  const first = !evo.length && ev.length > 0 && !started(oc) && !started(c);
  const start = first ? "È iniziata la diretta. " : "";
  if (ev.length > evo.length) {
    // nuovi eventi (anche più di uno, se il telefono era senza rete): conta il più importante tra quelli nuovi
    const nuovi = ev.slice(evo.length);
    const order = ["g", "opp", "og", "r", "ps"];
    const e = nuovi.filter((x) => order.includes(x.k ?? "")).sort((a, b) => order.indexOf(a.k!) - order.indexOf(b.k!))[0];
    if (!e) return first ? out("È iniziata la diretta.") : null; // es. solo un'ammonizione: nessuna notifica (tranne all'inizio)
    if (e.k === "g") return out(start + `${min(e)}⚽ GOL${e.p ? " di " + nick(e.p) : ""}!${e.a ? " Assist di " + nick(e.a) + "." : ""}`);
    if (e.k === "opp") return out(start + `${min(e)}Gol di ${opp}.`);
    if (e.k === "og") return out(start + `${min(e)}Autogol${e.p ? " di " + nick(e.p) : ""}.`);
    if (e.k === "r") return out(start + `${min(e)}🟥 Espulso ${nick(e.p)}.`);
    if (e.k === "ps") return out(start + `${min(e)}🧤 Rigore parato${e.gk ? " da " + nick(e.gk) : ""}!`);
  }
  if (ev.length === evo.length && ev.length) {
    // assist aggiunto all'ultimo gol: aggiorna il testo senza suonare di nuovo
    const e = ev[ev.length - 1], eo = evo[evo.length - 1];
    if (e.k === "g" && eo?.k === "g" && e.a && !eo.a) {
      return out(`${min(e)}⚽ GOL${e.p ? " di " + nick(e.p) : ""}! Assist di ${nick(e.a)}.`, false);
    }
  }
  if (ev.length < evo.length && (+m.gf !== +o.gf || +m.ga !== +o.ga)) {
    // evento annullato (es. gol tolto): risultato corretto, senza suonare
    return out("Risultato corretto.", false);
  }
  return null;
}

// Rigori a fine partita (campo pens: l = tiri, s 'n' = nostri / 'a' = loro, ok = gol): " · rigori 4–3"
export function pensText(m: Record<string, any>): string {
  const l: { s?: string; ok?: boolean }[] = m.pens?.l ?? [];
  if (!l.length || +m.gf !== +m.ga) return "";
  const h = l.filter((k) => k.s === "n" && k.ok).length, a = l.filter((k) => k.s === "a" && k.ok).length;
  if (h === a) return "";
  return ` · rigori ${h}–${a} (${h > a ? "vittoria" : "sconfitta"})`;
}

// Destinatari di una partita (membri della squadra + tifosi che la seguono, tolte le impostazioni dei profili) e invio.
async function deliver(m: Record<string, any>, recId: string, payload: Payload, isLive: boolean, actor: string | null,
  mem: { id: string; data: any }[] | null, skipNo = false): Promise<string> {
  const soon = skipNo; // il promemoria di un'ora prima è l'unico che salta chi ha detto "Non ci sono"
  // tifosi con account che hanno questa squadra tra i preferiti (profilo: data.favs = [{id, name, ...}])
  // (un tifoso può silenziare una singola squadra: il preferito ha allora mute: true)
  const { data: fans } = await admin.from("docs").select("id, data").eq("collection", "profiles")
    .contains("data", { favs: [{ id: m.tid }] });
  const fanIds = (fans ?? [])
    .filter((r) => (r.data?.favs ?? []).some((f: { id?: string; mute?: boolean }) => f?.id === m.tid && !f?.mute))
    .map((r) => r.id);
  let uids = [...new Set([
    ...(mem ?? []).map((r) => r.data?.uid),
    ...fanIds,
  ].filter(Boolean))];
  // chi sta inserendo la diretta non riceve la notifica dei propri tocchi
  if (isLive && actor) uids = uids.filter((u) => u !== actor);
  // impostazioni dei profili: diretta spenta (liveOff) e squadra silenziata da un giocatore o dirigente (muteT)
  const memberUids = new Set((mem ?? []).map((r) => r.data?.uid).filter(Boolean));
  if (uids.length) {
    const { data: pfs } = await admin.from("docs").select("id, data").eq("collection", "profiles").in("id", uids);
    const off = new Set((pfs ?? []).filter((r) =>
      (isLive && r.data?.liveOff === true) ||
      (memberUids.has(r.id) && Array.isArray(r.data?.muteT) && r.data.muteT.includes(m.tid)) ||
      // promemoria: salta chi ha già detto "Non ci sono" (profilo: no = elenco delle partite)
      (skipNo && Array.isArray(r.data?.no) && r.data.no.includes(recId))
    ).map((r) => r.id));
    uids = uids.filter((u) => !off.has(u));
  }
  if (!uids.length) return "nessun destinatario";

  // i tifosi aprono la partita passando dalla pagina della squadra (?squadra=...), i membri direttamente
  const fanPayload = payload.url.includes("partita=")
    ? { ...payload, url: "./?squadra=" + encodeURIComponent(m.tid) + "&partita=" + encodeURIComponent(recId) }
    : payload;

  const { data: subs } = await admin.from("push_subs").select("uid, endpoint, sub").in("uid", uids);
  const res = await Promise.allSettled((subs ?? []).map(async (s) => {
    try {
      const body = JSON.stringify(memberUids.has(s.uid) ? payload : fanPayload);
      // urgency high: senza, iPhone e Android (risparmio energetico) tengono ferma la notifica finché non si usa il telefono.
      // TTL: dopo quanto non serve più (un gol vecchio di mezz'ora, un promemoria dopo l'inizio della partita)
      await webpush.sendNotification(s.sub, body, { urgency: "high", TTL: isLive ? 1800 : soon ? 3600 : 86400 });
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await admin.from("push_subs").delete().eq("endpoint", s.endpoint);
      throw e;
    }
  }));
  return (`inviate ${res.filter((r) => r.status === "fulfilled").length}/${res.length}`);
}

Deno.serve(async (req) => {
  const secret = env("WEBHOOK_SECRET");
  if (!secret || req.headers.get("x-webhook-secret") !== secret) return done("forbidden", 403);

  const p = await req.json().catch(() => null);

  // notifica di prova: solo ai telefoni di chi l'ha chiesta
  if (p?.type === "TEST") {
    if (!p.actor) return done("ignorato");
    const { data: subs } = await admin.from("push_subs").select("endpoint, sub").eq("uid", p.actor);
    const msg = { title: "🔔 Rosa 360", body: "Notifica di prova: su questo telefono le notifiche funzionano!", tag: "prova", url: "./", renotify: true };
    const r = await Promise.allSettled((subs ?? []).map((s) => webpush.sendNotification(s.sub, JSON.stringify(msg), { urgency: "high", TTL: 600 })));
    return done(`prova inviata ${r.filter((x) => x.status === "fulfilled").length}/${r.length}`);
  }

  // messaggio tra amministratore e dirigenti: destinatari già scelti dal database (trigger su app_chat)
  if (p?.type === "CHAT") {
    const to: string[] = Array.isArray(p.to) ? p.to.filter((u: unknown) => typeof u === "string" && u) : [];
    if (!to.length) return done("nessun destinatario");
    const text = String(p.body ?? "").replace(/\s+/g, " ").trim();
    const msg: Payload = {
      title: String(p.title ?? "💬 Rosa 360"),
      body: text.length > 160 ? text.slice(0, 157) + "…" : text,
      tag: "chat-" + String(p.tid ?? ""), url: "./?chat=" + encodeURIComponent(String(p.tid ?? "")), renotify: true,
    };
    const { data: subs } = await admin.from("push_subs").select("endpoint, sub").in("uid", to);
    const r = await Promise.allSettled((subs ?? []).map(async (s) => {
      try {
        await webpush.sendNotification(s.sub, JSON.stringify(msg), { urgency: "high", TTL: 86400 });
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await admin.from("push_subs").delete().eq("endpoint", s.endpoint);
        throw e;
      }
    }));
    return done(`messaggio inviato ${r.filter((x) => x.status === "fulfilled").length}/${r.length}`);
  }

  // promemoria un'ora prima (pg_cron ogni 15 minuti): partite di oggi che iniziano tra 45 e 60 minuti
  if (p?.type === "SOON") {
    const now = new Date();
    const today = now.toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" });
    const hm = now.toLocaleTimeString("it-IT", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit", hour12: false });
    const nowMin = +hm.slice(0, 2) * 60 + +hm.slice(3, 5);
    const { data: ms } = await admin.from("docs").select("id, data").eq("collection", "matches").eq("data->>date", today);
    const out: string[] = [];
    for (const r of ms ?? []) {
      const x = r.data ?? {};
      if (!x.tid || x.played || !/^\d{1,2}:\d{2}/.test(x.time ?? "")) continue;
      const [hh, mm] = String(x.time).split(":").map(Number);
      const diff = hh * 60 + mm - nowMin;
      if (diff <= 45 || diff > 60) continue;
      const { data: team } = await admin.from("docs").select("data").eq("collection", "teams").eq("id", x.tid).maybeSingle();
      const tn = team?.data?.name ?? "La tua squadra";
      const { data: mem } = await admin.from("docs").select("id, data").eq("collection", "members").eq("data->>tid", x.tid);
      const pl: Payload = { title: tn, body: `⏰ Si gioca alle ${x.time} contro ${x.opp ?? "avversario"}${x.field ? " · " + x.field : ""}`, tag: "match-" + r.id, url: "./?partita=" + encodeURIComponent(r.id), renotify: true };
      out.push(r.id + ": " + await deliver(x, r.id, pl, false, null, mem, true));
    }
    return done(out.join("\n") || "nessuna partita tra un'ora");
  }

  const rec = p?.record;
  if (!rec || rec.collection !== "matches") return done("ignorato");
  const m = rec.data ?? {};
  if (!m.tid) return done("ignorato");

  const isLive = p.type === "LIVE";
  const isNew = p.type === "INSERT";
  const justPlayed = p.type === "UPDATE" && m.played === true && p.old_record?.data?.played !== true;
  if (!isNew && !justPlayed && !isLive) return done("ignorato");
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" });
  // partite inserite a posteriori (storico) non devono generare notifiche
  if (isNew && m.date && m.date < today) return done("partita passata");
  // diretta: solo per le partite di oggi (correzioni a partite di altri giorni non disturbano nessuno)
  if (isLive && m.date && m.date !== today) return done("non è oggi");

  const { data: team } = await admin.from("docs").select("data").eq("collection", "teams").eq("id", m.tid).maybeSingle();
  const tn = team?.data?.name ?? "La tua squadra";
  const opp = m.opp ?? "avversario";
  const { data: mem } = await admin.from("docs").select("id, data").eq("collection", "members").eq("data->>tid", m.tid);

  let payload: Payload | null;
  if (isLive) {
    const guests: { id?: string; nick?: string }[] = m.guests ?? [];
    const nick = (id?: string | null) =>
      (mem ?? []).find((r) => String(r.id) === String(id))?.data?.nick ??
      guests.find((g) => String(g.id) === String(id))?.nick ?? "?";
    payload = liveMessage(rec.id, m, p.old_record?.data ?? {}, tn, nick);
    if (!payload) return done("niente da notificare");
  } else {
    payload = isNew
      ? { title: tn, body: `Nuova partita: vs ${opp}${m.date ? " · " + m.date.split("-").reverse().join("/") : ""}${m.time ? " ore " + m.time : ""}`, tag: "match-" + rec.id, url: "./?v=cal" }
      : { title: tn, body: `Risultato finale: ${tn} ${m.gf ?? 0}–${m.ga ?? 0} ${opp}${pensText(m)}`, tag: "match-" + rec.id, url: "./?partita=" + encodeURIComponent(rec.id), renotify: true };
  }

  return done(await deliver(m, rec.id, payload, isLive, p.actor ?? null, mem));
});
