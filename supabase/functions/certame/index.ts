// Edge Function "certame": aggiorna da Certame i tornei condivisi collegati (data.auto.cid), anche ad app chiusa.
// La lancia pg_cron (vedi supabase/certame-automatico.sql). Va pubblicata SENZA verifica JWT: si protegge con x-webhook-secret, come "notify".
// Corpo { "dry": true } = legge e dice cosa cambierebbe, senza salvare.
import { createClient } from "npm:@supabase/supabase-js@2";
import { canon, clone, siteApply, siteData } from "./core.js";

const env = (k: string) => Deno.env.get(k) ?? "";
const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));

// risultati presi dal sito: se ne sparisce più di qualcuno, il sito è vuoto o in manutenzione e non si cancella niente
const siteCount = (o: any) => [o, ...(o.fasi ?? [])].reduce((n: number, f: any) => n + (f.res ?? []).filter((x: any) => x.site).length, 0);

async function one(id: string, cache: Map<string, any>, dry: boolean): Promise<Record<string, unknown>> {
  // se qualcuno salva il torneo mentre leggiamo, updated_at cambia: si ricomincia dai dati nuovi, senza coprire le sue modifiche
  for (let k = 0; k < 3; k++) {
    const { data: r, error } = await db.from("shared_tours").select("id,data,teams,updated_at").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    const cid = r?.data?.auto?.cid;
    if (!r || r.data.auto?.src !== "certame" || !/^[A-Za-z0-9]{20}$/.test(cid ?? "")) return { id, stato: "scollegato" };
    if (!cache.has(cid)) cache.set(cid, await siteData(cid));
    const site = cache.get(cid);
    if (!site.phases.length) return { id, stato: "nessun girone sul sito" };
    const m = await db.from("docs").select("id,data").eq("collection", "matches").in("data->>tid", r.teams ?? []);
    if (m.error) throw new Error(m.error.message);
    const o = clone(r.data), rep = siteApply(o, site, m.data.map((x) => ({ id: x.id, ...x.data })), r.data.links ?? {});
    if (rep.hit * 2 < rep.tot) return { id, stato: "le squadre del sito non sono quelle del torneo" };
    const out = { id, nuovi: rep.nuove, corretti: rep.agg, nonRiconosciute: rep.unk.length, inAttesa: rep.wait.length };
    if (siteCount(r.data) - siteCount(o) > 3) return { ...out, stato: "troppi risultati spariti dal sito: non tocco nulla" };
    if (canon(o) === canon(r.data)) return { ...out, stato: "nessuna novità" };
    if (dry) return { ...out, stato: "da aggiornare" };
    const u = await db.from("shared_tours").update({ data: o, updated_at: new Date().toISOString() }).eq("id", id).eq("updated_at", r.updated_at).select("id");
    if (u.error) throw new Error(u.error.message);
    if (u.data.length) return { ...out, stato: "aggiornato" };
  }
  return { id, stato: "occupato, riprovo al prossimo giro" };
}

Deno.serve(async (req) => {
  const secret = env("WEBHOOK_SECRET");
  if (!secret || req.headers.get("x-webhook-secret") !== secret) return new Response("forbidden", { status: 403 });
  const { dry } = await req.json().catch(() => ({ dry: false }));
  const { data, error } = await db.from("shared_tours").select("id").eq("data->auto->>src", "certame");
  if (error) return Response.json({ errore: error.message }, { status: 500 });
  const cache = new Map(), out = [];
  for (const t of data) {
    try { out.push(await one(t.id, cache, dry === true)); }
    catch (e) { console.error(t.id, e); out.push({ id: t.id, errore: (e as Error).message }); }
  }
  console.log(JSON.stringify(out));
  return Response.json(out);
});
