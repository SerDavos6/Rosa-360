-- Rosa 360 · Tornei condivisi tra più squadre
-- Esegui tutto nel SQL Editor di Supabase. Si può rieseguire senza problemi.
-- Un torneo condiviso sta in una tabella a parte (shared_tours). Nessuno la legge o la scrive direttamente:
-- si passa solo dalle funzioni qui sotto, che controllano chi sei.
--  • vedere il torneo: chiunque abbia il codice, anche i tifosi dalla ricerca (solo nomi, loghi e risultati)
--  • modificarlo, condividerlo, entrare o uscire: solo dirigenti o proprietario della propria squadra
--    (e l'amministratore dell'app dal pannello, se esiste la tabella app_admins di pannello-admin.sql)
--  • "links" collega un nome del torneo (es. «Culones KFC») alla squadra registrata nell'app: le partite registrate
--    da quella squadra con il nome del torneo entrano da sole nelle classifiche di tutti.

create table if not exists public.shared_tours (
  id text primary key,
  owner_tid text not null,
  teams text[] not null default '{}',
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.shared_tours enable row level security;   -- nessuna policy: solo funzioni

-- sei dirigente o proprietario di questa squadra?
create or replace function public.stour_mgr(p_tid text)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.is_mgr(p_tid), false) or coalesce(public.is_owner(p_tid), false)
      or exists (select 1 from public.app_admins where uid = auth.uid());   -- l'amministratore dell'app (pannello) può agire per ogni squadra
$$;
-- fai parte di questa squadra (anche come giocatore)?
create or replace function public.stour_in(p_tid text)
returns boolean language sql stable security definer set search_path = public as $$
  select public.stour_mgr(p_tid) or exists (
    select 1 from docs d where d.collection = 'members' and d.data->>'tid' = p_tid and d.data->>'uid' = auth.uid()::text);
$$;

-- condividi un torneo della tua squadra: restituisce il codice
create or replace function public.stour_share(p_tid text, p_data jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare v_id text;
begin
  if auth.uid() is null or not public.stour_mgr(p_tid) then raise exception 'Solo i dirigenti possono condividere un torneo'; end if;
  loop
    v_id := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    exit when not exists (select 1 from shared_tours where id = v_id);
  end loop;
  insert into shared_tours(id, owner_tid, teams, data) values (v_id, p_tid, array[p_tid], coalesce(p_data, '{}'::jsonb));
  return v_id;
end $$;

-- leggi un torneo condiviso, con le squadre iscritte e le loro partite di quel torneo
create or replace function public.stour_get(p_id text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r shared_tours;
begin
  select * into r from shared_tours where id = upper(trim(p_id));
  if not found then return null; end if;
  -- lettura aperta anche ai tifosi (come classifiche e risultati pubblici): solo nomi, loghi e risultati, niente dati personali
  return jsonb_build_object(
    'id', r.id, 'owner', r.owner_tid, 'data', r.data,
    'teams', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'name', d.data->>'name',
               'logo', case when d.data->>'logo' like 'https://%' then d.data->>'logo' else '' end)), '[]'::jsonb)
              from docs d where d.collection = 'teams' and d.id = any(r.teams)),
    'matches', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'tid', m.data->>'tid', 'opp', m.data->>'opp',
               'gf', m.data->'gf', 'ga', m.data->'ga', 'played', m.data->'played', 'date', m.data->>'date', 'time', m.data->>'time',
               'ph', m.data->>'ph', 'dn', m.data->'dn', 'tph', m.data->'tph', 'tourn', m.data->>'tourn', 'pens', m.data->'pens')), '[]'::jsonb)
              from docs m where m.collection = 'matches' and m.data->>'tid' = any(r.teams)
                and lower(trim(m.data->>'tourn')) = lower(trim(r.data->>'name'))));
end $$;

-- cerca i tornei condivisi per nome (o codice), per entrare
create or replace function public.stour_find(p_q text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.data->>'name', 'groups', s.data->'groups',
           'links', coalesce(s.data->'links', '{}'::jsonb), 'nteams', cardinality(s.teams))
           order by s.updated_at desc), '[]'::jsonb)
  from (select * from shared_tours
         where auth.uid() is not null
           and (trim(coalesce(p_q, '')) = '' or id = upper(trim(p_q)) or (data->>'name') ilike '%' || trim(p_q) || '%')
         order by updated_at desc limit 100) s;   -- senza testo: tutti i tornei già creati (i più recenti)
$$;

-- entra nel torneo con la tua squadra e (se indicato) collegala al suo nome nel torneo.
-- Serve anche per cambiare il collegamento. Un nome già collegato a un'altra squadra non si può prendere.
create or replace function public.stour_join(p_id text, p_tid text, p_name text)
returns void language plpgsql security definer set search_path = public as $$
declare r shared_tours; v_links jsonb;
begin
  if auth.uid() is null or not public.stour_mgr(p_tid) then raise exception 'Solo i dirigenti possono iscrivere la squadra'; end if;
  select * into r from shared_tours where id = upper(trim(p_id)) for update;
  if not found then raise exception 'Torneo non trovato'; end if;
  v_links := coalesce((select jsonb_object_agg(k, v) from jsonb_each(coalesce(r.data->'links', '{}'::jsonb)) e(k, v) where v #>> '{}' <> p_tid), '{}'::jsonb);
  if coalesce(trim(p_name), '') <> '' then
    if v_links ? trim(p_name) then raise exception 'Questa squadra del torneo è già collegata a un''altra squadra registrata'; end if;
    v_links := v_links || jsonb_build_object(trim(p_name), p_tid);
  end if;
  update shared_tours set
    teams = case when p_tid = any(teams) then teams else teams || p_tid end,
    data = jsonb_set(data, '{links}', v_links, true), updated_at = now()
  where id = r.id;
end $$;

-- salva le modifiche (gironi, risultati, fasi…). I collegamenti restano quelli del database.
create or replace function public.stour_save(p_id text, p_tid text, p_data jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare r shared_tours;
begin
  if auth.uid() is null or not public.stour_mgr(p_tid) then raise exception 'Solo i dirigenti possono modificare il torneo'; end if;
  select * into r from shared_tours where id = upper(trim(p_id)) for update;
  if not found or not (p_tid = any(r.teams)) then raise exception 'La tua squadra non è iscritta a questo torneo'; end if;
  update shared_tours set data = (coalesce(p_data, '{}'::jsonb) - 'links') || jsonb_build_object('links', coalesce(r.data->'links', '{}'::jsonb)),
    updated_at = now() where id = r.id;
end $$;

-- esci dal torneo condiviso (se non resta nessuna squadra, il torneo si cancella)
create or replace function public.stour_leave(p_id text, p_tid text)
returns void language plpgsql security definer set search_path = public as $$
declare r shared_tours;
begin
  if auth.uid() is null or not public.stour_mgr(p_tid) then raise exception 'Solo i dirigenti possono togliere la squadra'; end if;
  select * into r from shared_tours where id = upper(trim(p_id)) for update;
  if not found then return; end if;
  if cardinality(array_remove(r.teams, p_tid)) = 0 then delete from shared_tours where id = r.id; return; end if;
  update shared_tours set teams = array_remove(teams, p_tid),
    data = jsonb_set(data, '{links}', coalesce((select jsonb_object_agg(k, v) from jsonb_each(coalesce(data->'links', '{}'::jsonb)) e(k, v) where v #>> '{}' <> p_tid), '{}'::jsonb), true),
    owner_tid = case when owner_tid = p_tid then (array_remove(teams, p_tid))[1] else owner_tid end,
    updated_at = now()
  where id = r.id;
end $$;

revoke all on function public.stour_mgr(text), public.stour_in(text), public.stour_share(text, jsonb), public.stour_get(text),
  public.stour_find(text), public.stour_join(text, text, text), public.stour_save(text, text, jsonb), public.stour_leave(text, text) from public;
grant execute on function public.stour_share(text, jsonb), public.stour_get(text), public.stour_find(text),
  public.stour_join(text, text, text), public.stour_save(text, text, jsonb), public.stour_leave(text, text) to authenticated;
grant execute on function public.stour_get(text) to anon;

-- elenco dei tornei per la ricerca dei tifosi: nome e numero di squadre iscritte all'app che lo hanno (tutti, anche quelli non condivisi)
create or replace function public.fan_tours()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', n, 'nteams', c) order by lower(n)), '[]'::jsonb)
  from (
    select min(name) as n, count(distinct tid) as c
    from (
      select trim(e.value->>'name') as name, d.id as tid
        from docs d, jsonb_each(case when jsonb_typeof(d.data->'tourns') = 'object' then d.data->'tourns' else '{}'::jsonb end) e
       where d.collection = 'teams'
      union all
      select trim(d.data->'tourn'->>'name'), d.id from docs d
       where d.collection = 'teams' and jsonb_typeof(d.data->'tourn') = 'object'
      union all
      select trim(s.data->>'name'), t.tid from shared_tours s, unnest(s.teams) as t(tid)
    ) x
    where coalesce(name, '') <> ''
    group by lower(name)
  ) y;
$$;
revoke all on function public.fan_tours() from public;
grant execute on function public.fan_tours() to anon, authenticated;
