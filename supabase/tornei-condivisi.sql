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

-- ============================================================================================
-- Collegamento automatico (Manu, 17 dic 2026): senza che nessuno apra schermate,
--  • un nome del torneo uguale a quello di una squadra registrata (una sola) viene collegato a quella squadra;
--  • il torneo compare nella scheda Torneo della squadra collegata;
--  • i risultati scritti a mano con una squadra collegata diventano sue partite (Home → partite passate).
-- Parte quando il torneo condiviso cambia e quando una squadra si registra o cambia nome.
-- Le partite create hanno fromTour = true e un id fisso, così non si duplicano; se il risultato a mano cambia,
-- cambiano solo i gol. Se la squadra ha già registrato lei stessa la partita (stesso avversario e punteggio) si salta.
-- ============================================================================================
create or replace function public.stour_key(t text) returns text language sql immutable as $$
  select lower(regexp_replace(coalesce(t, ''), '[^a-zA-Z0-9]', '', 'g'));
$$;

create or replace function public.stour_sync(p_id text)
returns void language plpgsql security definer set search_path = public as $$
declare
  r shared_tours; v_links jsonb; v_teams text[]; n text; v_tid text; v_cnt int;
  v_nf int; i int; v_res jsonb; v_from text; v_date text; x record; v_mid text; v_opp text; v_gf int; v_ga int; v_doc jsonb; v_tourns jsonb;
begin
  select * into r from shared_tours where id = p_id; if not found then return; end if;
  perform set_config('rosa.silent', 'on', true);
  perform set_config('rosa.admin', 'on', true);
  v_links := coalesce(r.data->'links', '{}'::jsonb); v_teams := r.teams;

  -- 1) collega i nomi uguali a una squadra registrata (solo se ce n'è una sola con quel nome e non è già collegata)
  for n in
    select distinct jsonb_array_elements_text(g.value) from jsonb_each(coalesce(r.data->'groups', '{}'::jsonb)) g where jsonb_typeof(g.value) = 'array'
    union select distinct jsonb_array_elements_text(g.value) from jsonb_array_elements(coalesce(r.data->'fasi', '[]'::jsonb)) f, jsonb_each(coalesce(f->'groups', '{}'::jsonb)) g where jsonb_typeof(g.value) = 'array'
    union select jsonb_array_elements_text(coalesce(r.data->'teams', '[]'::jsonb)) where jsonb_typeof(r.data->'teams') = 'array'
  loop
    if v_links ? n or stour_key(n) = '' then continue; end if;
    select count(*), min(d.id) into v_cnt, v_tid from docs d where d.collection = 'teams' and stour_key(d.data->>'name') = stour_key(n);
    if v_cnt <> 1 then continue; end if;
    if exists (select 1 from jsonb_each_text(v_links) l where l.value = v_tid) then continue; end if;
    v_links := v_links || jsonb_build_object(n, v_tid);
    if not (v_tid = any(v_teams)) then v_teams := v_teams || v_tid; end if;
  end loop;
  if v_links is distinct from coalesce(r.data->'links', '{}'::jsonb) or v_teams is distinct from r.teams then
    update shared_tours set data = jsonb_set(data, '{links}', v_links, true), teams = v_teams where id = r.id;
    r.data := jsonb_set(r.data, '{links}', v_links, true); r.teams := v_teams;
  end if;

  -- 2) il torneo nella scheda Torneo di ogni squadra collegata
  for v_tid in select distinct l.value from jsonb_each_text(v_links) l loop
    select coalesce(d.data->'tourns', '{}'::jsonb) into v_tourns from docs d where d.collection = 'teams' and d.id = v_tid;
    if v_tourns is null then continue; end if;
    if jsonb_typeof(v_tourns) <> 'object' then v_tourns := '{}'::jsonb; end if;
    if not exists (select 1 from jsonb_each(v_tourns) e where e.value->>'sh' = r.id) then
      update docs set data = jsonb_set(data, '{tourns}', v_tourns || jsonb_build_object('st' || lower(r.id),
        jsonb_strip_nulls(jsonb_build_object('sh', r.id, 'name', r.data->>'name', 'size', r.data->'size', 'half', r.data->'half'))), true)
       where collection = 'teams' and id = v_tid;
    end if;
  end loop;

  -- 3) i risultati scritti a mano delle squadre collegate diventano loro partite
  v_nf := 1 + coalesce(jsonb_array_length(case when jsonb_typeof(r.data->'fasi') = 'array' then r.data->'fasi' end), 0);
  for i in 0 .. v_nf - 1 loop
    v_res := case when i = 0 then r.data->'res' else r.data->'fasi'->(i - 1)->'res' end;
    if v_res is null or jsonb_typeof(v_res) <> 'array' then continue; end if;
    v_from := case when i = 0 then null else r.data->'fasi'->(i - 1)->>'from' end;
    if v_from is null and v_nf > 1 and i = 0 and (r.data->'fasi'->0->>'from') ~ '^\d{4}-\d{2}-\d{2}' then
      v_from := to_char((r.data->'fasi'->0->>'from')::date - 1, 'YYYY-MM-DD');
    end if;
    for x in
      select e.value as res, e.ordinality as k, l.key as nm, l.value as tid
        from jsonb_array_elements(v_res) with ordinality e, jsonb_each_text(v_links) l
       where stour_key(e.value->>'h') = stour_key(l.key) or stour_key(e.value->>'a') = stour_key(l.key)
    loop
      if (x.res->>'gh') is null or (x.res->>'ga') is null or (x.res->>'gh') !~ '^\d+$' or (x.res->>'ga') !~ '^\d+$' then continue; end if;
      if stour_key(x.res->>'h') = stour_key(x.nm) then v_opp := x.res->>'a'; v_gf := (x.res->>'gh')::int; v_ga := (x.res->>'ga')::int;
      else v_opp := x.res->>'h'; v_gf := (x.res->>'ga')::int; v_ga := (x.res->>'gh')::int; end if;
      v_mid := 'st' || substr(md5(r.id || '|' || x.tid || '|' || i || '|' || stour_key(x.res->>'h') || '|' || stour_key(x.res->>'a') || '|' || coalesce(x.res->>'dn', '')), 1, 20);
      if exists (select 1 from docs d where d.collection = 'matches' and d.id = v_mid) then
        update docs set data = data || jsonb_build_object('gf', v_gf, 'ga', v_ga)
         where collection = 'matches' and id = v_mid and data->>'fromTour' = 'true' and ((data->>'gf') is distinct from v_gf::text or (data->>'ga') is distinct from v_ga::text);
        continue;
      end if;
      -- la squadra l'ha già registrata lei (stesso avversario e stesso punteggio): niente doppione
      if exists (select 1 from docs d where d.collection = 'matches' and d.data->>'tid' = x.tid and coalesce(d.data->>'fromTour', '') <> 'true'
                   and lower(trim(d.data->>'tourn')) = lower(trim(r.data->>'name')) and stour_key(d.data->>'opp') = stour_key(v_opp)
                   and (d.data->>'gf') = v_gf::text and (d.data->>'ga') = v_ga::text) then continue; end if;
      v_date := coalesce(x.res->>'date', v_from, to_char(current_date, 'YYYY-MM-DD'));
      v_doc := jsonb_build_object('tid', x.tid, 'opp', v_opp, 'tourn', r.data->>'name', 'played', true, 'gf', v_gf, 'ga', v_ga,
        'date', v_date, 'time', '', 'location', '', 'field', '', 'ph', case when (x.res->>'dn') ~ '^\d+$' then 'G' else '' end,
        'dn', case when (x.res->>'dn') ~ '^\d+$' then (x.res->>'dn')::int else 0 end, 'phx', '',
        'tph', case when v_nf > 1 then to_jsonb(i) else to_jsonb(''::text) end, 'inh', false, 'size', '', 'oppLogo', '',
        'present', '[]'::jsonb, 'stats', '{}'::jsonb, 'fromTour', true);
      insert into docs (collection, id, data) values ('matches', v_mid, v_doc);
    end loop;
  end loop;
end $$;
revoke all on function public.stour_sync(text) from public, anon, authenticated;

create or replace function public.stour_sync_trg() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if pg_trigger_depth() > 1 then return new; end if;
  perform public.stour_sync(new.id);
  return new;
end $$;
drop trigger if exists stour_sync_aiu on public.shared_tours;
create trigger stour_sync_aiu after insert or update on public.shared_tours for each row execute function public.stour_sync_trg();

-- una squadra nuova (o che cambia nome): si ricontrollano i tornei condivisi che hanno un nome uguale
create or replace function public.stour_team_trg() returns trigger language plpgsql security definer set search_path = public as $$
declare s record;
begin
  if pg_trigger_depth() > 1 or new.collection <> 'teams' then return new; end if;
  if tg_op = 'UPDATE' and stour_key(old.data->>'name') = stour_key(new.data->>'name') then return new; end if;
  for s in select id from shared_tours where data::text ilike '%' || (new.data->>'name') || '%' loop
    perform public.stour_sync(s.id);
  end loop;
  return new;
end $$;
drop trigger if exists stour_team_aiu on public.docs;
create trigger stour_team_aiu after insert or update on public.docs for each row
  when (new.collection = 'teams') execute function public.stour_team_trg();

-- una volta adesso, per i tornei che ci sono già
do $$ declare s record; begin for s in select id from shared_tours loop perform public.stour_sync(s.id); end loop; end $$;
