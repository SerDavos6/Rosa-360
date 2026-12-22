-- Rosa 360 · Pannello amministratore (solo per te) · v7: elimina squadra, profili, andamento, attività, loghi avversari, vedi e modifica come la squadra, tornei condivisi
-- 1) Sostituisci LA-TUA-EMAIL qui sotto con l'email con cui entri in Rosa 360.
-- 2) Esegui tutto nel SQL Editor di Supabase. Si può rieseguire senza problemi.
-- Chi non è nella tabella app_admins riceve solo un errore: non vede nulla.

create table if not exists public.app_admins (uid uuid primary key references auth.users(id) on delete cascade);
alter table public.app_admins enable row level security;   -- nessuna policy: dall'app nessuno la legge o la modifica
revoke all on public.app_admins from anon, authenticated;

insert into public.app_admins (uid)
select id from auth.users where lower(email) = lower('LA-TUA-EMAIL')
on conflict do nothing;

-- Sei amministratore? (serve all'app per mostrare il pulsante solo a te)
create or replace function public.admin_check()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.app_admins where uid = auth.uid());
$$;

-- Numeri, squadre, iscritti, andamento e attività (solo lettura)
create or replace function public.admin_overview()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not exists (select 1 from public.app_admins where uid = auth.uid()) then
    raise exception 'Non autorizzato';
  end if;

  with mem as (
    select d.data->>'tid' as tid, d.data->>'uid' as uid, coalesce(d.data->>'role','') as role,
           d.data->>'nick' as nick, d.data->>'name' as name, d.data->>'num' as num, d.data->>'photo' as photo,
           coalesce((d.data->'captain') = 'true'::jsonb, false) as captain,
           coalesce((d.data->'admin') = 'true'::jsonb, false) as admin
    from docs d where d.collection = 'members'
  ), mat as (
    select d.data->>'tid' as tid, d.data->>'date' as date,
           case when d.data->>'date' ~ '^\d{4}-\d{2}-\d{2}' then left(d.data->>'date',10)::date end as day,
           coalesce((d.data->'played') = 'true'::jsonb, false) as played,
           d.data->>'opp' as opp, d.data->>'gf' as gf, d.data->>'ga' as ga,
           coalesce(d.data->>'tourn','') as tourn, coalesce((d.data->'inh') = 'true'::jsonb, false) as inh
    from docs d where d.collection = 'matches'
  ), tm as (
    select d.id, d.data->>'name' as name, d.data->>'owner' as owner, d.data->>'logo' as logo,
           d.data->>'code' as code, to_jsonb(d)->>'created_at' as created
    from docs d where d.collection = 'teams'
  ), pf as (
    select d.id, d.data->>'nick' as nick, d.data->>'name' as name, d.data->>'role' as role
    from docs d where d.collection = 'profiles'
  ), rq as (
    select d.data->>'tid' as tid from docs d where d.collection = 'requests'
  ), wk as (
    select generate_series(date_trunc('week', now()) - interval '11 weeks', date_trunc('week', now()), interval '1 week') as w
  )
  select jsonb_build_object(
    'now', now(),
    'totals', jsonb_build_object(
      'users',     (select count(*) from auth.users),
      'users7',    (select count(*) from auth.users where created_at > now() - interval '7 days'),
      'users30',   (select count(*) from auth.users where created_at > now() - interval '30 days'),
      'active7',   (select count(*) from auth.users where last_sign_in_at > now() - interval '7 days'),
      'active30',  (select count(*) from auth.users where last_sign_in_at > now() - interval '30 days'),
      'noTeam',    (select count(*) from auth.users u where not exists (select 1 from mem m where m.uid = u.id::text)),
      'teams',     (select count(*) from tm),
      'teamsLive', (select count(distinct tid) from mat where played and day > current_date - 30),
      'players',   (select count(*) from mem where role = 'giocatore'),
      'linked',    (select count(*) from mem where uid is not null and uid <> ''),
      'matches',   (select count(*) from mat),
      'played',    (select count(*) from mat where played),
      'goals',     (select coalesce(sum(case when gf ~ '^\d+$' then gf::int else 0 end),0) from mat where played),
      'requests',  (select count(*) from rq)
    ),
    'weeks', (select jsonb_agg(jsonb_build_object(
        'w', w::date,
        'users', (select count(*) from auth.users u where u.created_at >= w and u.created_at < w + interval '1 week'),
        'played', (select count(*) from mat where played and day >= w::date and day < (w + interval '1 week')::date)
      ) order by w) from wk),
    'activity', coalesce((select jsonb_agg(a order by a->>'at' desc) from (
        (select jsonb_build_object('at', u.created_at, 'k', 'user', 'who', coalesce(nullif(p.nick,''), p.name, u.email), 'email', u.email) a
           from auth.users u left join pf p on p.id = u.id::text order by u.created_at desc limit 25)
        union all
        (select jsonb_build_object('at', t.created, 'k', 'team', 'team', t.name, 'logo', t.logo) from tm t
           where t.created is not null order by t.created desc limit 15)
        union all
        (select jsonb_build_object('at', x.day, 'k', 'match', 'team', t.name, 'logo', t.logo, 'opp', x.opp,
                 'gf', x.gf, 'ga', x.ga, 'tourn', x.tourn, 'inh', x.inh)
           from mat x join tm t on t.id = x.tid where x.played and x.day is not null order by x.day desc limit 25)
      ) s), '[]'::jsonb),
    'opps', coalesce((select jsonb_agg(o order by (o->>'logo') is not null, o->>'last' desc nulls last) from (
        select jsonb_build_object('tid', x.tid, 'team', t.name, 'teamLogo', t.logo,
                 'opp', (array_agg(trim(x.opp) order by x.date desc nulls last))[1],
                 'n', count(*), 'last', max(x.date),
                 'logo', max(nullif(x.ologo,'')), 'linked', bool_or(x.otid <> '')) o
        from (select d.data->>'tid' as tid, d.data->>'opp' as opp, d.data->>'date' as date,
                     d.data->>'oppLogo' as ologo, coalesce(d.data->>'oppTid','') as otid
              from docs d where d.collection = 'matches'
                and coalesce((d.data->'inh') = 'true'::jsonb, false) = false
                and coalesce(trim(d.data->>'opp'),'') <> '') x
        join tm t on t.id = x.tid
        group by x.tid, t.name, t.logo, lower(trim(x.opp))) q), '[]'::jsonb),
    'teams', coalesce((select jsonb_agg(jsonb_build_object(
        'id', t.id, 'name', t.name, 'logo', t.logo, 'code', t.code, 'created', t.created,
        'owner', (select coalesce(nullif(p.nick,''), p.name) from pf p where p.id = t.owner),
        'ownerEmail', (select u.email from auth.users u where u.id::text = t.owner),
        'players', (select count(*) from mem m where m.tid = t.id and m.role = 'giocatore'),
        'members', (select count(*) from mem m where m.tid = t.id),
        'linked',  (select count(*) from mem m where m.tid = t.id and m.uid is not null and m.uid <> ''),
        'matches', (select count(*) from mat x where x.tid = t.id),
        'played',  (select count(*) from mat x where x.tid = t.id and x.played),
        'played30',(select count(*) from mat x where x.tid = t.id and x.played and x.day > current_date - 30),
        'w',  (select count(*) from mat x where x.tid = t.id and x.played and not x.inh and x.gf ~ '^\d+$' and x.ga ~ '^\d+$' and x.gf::int > x.ga::int),
        'd',  (select count(*) from mat x where x.tid = t.id and x.played and not x.inh and x.gf ~ '^\d+$' and x.ga ~ '^\d+$' and x.gf::int = x.ga::int),
        'l',  (select count(*) from mat x where x.tid = t.id and x.played and not x.inh and x.gf ~ '^\d+$' and x.ga ~ '^\d+$' and x.gf::int < x.ga::int),
        'tourns', (select coalesce(jsonb_agg(distinct x.tourn), '[]'::jsonb) from mat x where x.tid = t.id and x.tourn <> ''),
        'requests', (select count(*) from rq where rq.tid = t.id),
        'last',    (select max(x.date) from mat x where x.tid = t.id and x.played),
        'next',    (select min(x.date) from mat x where x.tid = t.id and not x.played and x.day >= current_date),
        'recent',  (select coalesce(jsonb_agg(jsonb_build_object('date', y.date, 'opp', y.opp, 'gf', y.gf, 'ga', y.ga,
                       'played', y.played, 'tourn', y.tourn, 'inh', y.inh) order by y.date desc), '[]'::jsonb)
                    from (select * from mat x where x.tid = t.id order by x.date desc nulls last limit 10) y),
        'people',  (select coalesce(jsonb_agg(jsonb_build_object(
                      'nick', m.nick, 'name', m.name, 'num', m.num, 'photo', m.photo, 'role', m.role,
                      'captain', m.captain, 'admin', m.admin, 'owner', m.uid = t.owner,
                      'email', u.email, 'created', u.created_at, 'lastSeen', u.last_sign_in_at
                    ) order by (u.id is null), m.role, m.nick), '[]'::jsonb)
                    from mem m left join auth.users u on u.id::text = m.uid where m.tid = t.id)
      ) order by t.created desc nulls last, t.name) from tm t), '[]'::jsonb),
    'users', coalesce((select jsonb_agg(jsonb_build_object(
        'id', u.id, 'email', u.email, 'created', u.created_at, 'lastSeen', u.last_sign_in_at,
        'confirmed', u.email_confirmed_at is not null,
        'nick', p.nick, 'name', p.name, 'role', p.role,
        'teams', (select coalesce(jsonb_agg(distinct t.name), '[]'::jsonb)
                  from mem m join tm t on t.id = m.tid where m.uid = u.id::text),
        'memberships', (select coalesce(jsonb_agg(jsonb_build_object('tid', t.id, 'team', t.name, 'logo', t.logo,
                           'role', m.role, 'captain', m.captain, 'admin', m.admin, 'nick', m.nick, 'owner', t.owner = u.id::text)), '[]'::jsonb)
                  from mem m join tm t on t.id = m.tid where m.uid = u.id::text)
      ) order by u.created_at desc) from auth.users u left join pf p on p.id = u.id::text), '[]'::jsonb)
  ) into r;
  return r;
end $$;

-- Le notifiche push non partono per i cambi fatti dal pannello (es. logo avversario).
-- Aggiunge un controllo all'inizio di notify_push e notify_live, come per le partitelle. Si può rieseguire.
do $$
declare f text; d text; skip text :=
  E'\n  -- pannello amministratore: niente notifiche\n'
  || E'  if current_setting(''rosa.silent'', true) = ''on'' then return new; end if;\n';
begin
  foreach f in array array['notify_push','notify_live'] loop
    if to_regproc('public.' || f) is null then continue; end if;
    d := pg_get_functiondef(('public.' || f)::regproc);
    if position('rosa.silent' in d) = 0 then
      d := regexp_replace(d, '(AS \$function\$.*?\mbegin\M)', '\1' || replace(skip, '\', '\\'));
      execute d;
    end if;
  end loop;
end $$;

-- Logo di un avversario inserito a mano: va in tutte le partite di quella squadra contro quell'avversario,
-- e nelle partite di altre squadre con lo stesso avversario che non hanno ancora un logo.
create or replace function public.admin_set_opp_logo(p_tid text, p_opp text, p_logo text)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not exists (select 1 from public.app_admins where uid = auth.uid()) then
    raise exception 'Non autorizzato';
  end if;
  if coalesce(p_logo,'') !~ '^https://' then raise exception 'Logo non valido'; end if;
  perform set_config('rosa.silent', 'on', true);
  perform set_config('rosa.admin', 'on', true);
  update docs set data = data || jsonb_build_object('oppLogo', p_logo)
   where collection = 'matches'
     and lower(trim(data->>'opp')) = lower(trim(p_opp))
     and coalesce((data->'inh') = 'true'::jsonb, false) = false
     and (data->>'tid' = p_tid or coalesce(data->>'oppLogo','') = '');
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public.admin_set_opp_logo(text,text,text) from public, anon;
grant execute on function public.admin_set_opp_logo(text,text,text) to authenticated;
-- Tutti i dati di una squadra, per vederla dall'app come la vedono loro (sola lettura)
create or replace function public.admin_team_docs(p_tid text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.app_admins where uid = auth.uid()) then
    raise exception 'Non autorizzato';
  end if;
  return jsonb_build_object(
    'team',    (select d.data || jsonb_build_object('id', d.id) from docs d where d.collection = 'teams' and d.id = p_tid),
    'members', coalesce((select jsonb_agg(d.data || jsonb_build_object('id', d.id)) from docs d where d.collection = 'members' and d.data->>'tid' = p_tid), '[]'::jsonb),
    'matches', coalesce((select jsonb_agg(d.data || jsonb_build_object('id', d.id)) from docs d where d.collection = 'matches' and d.data->>'tid' = p_tid), '[]'::jsonb),
    'reqs',    coalesce((select jsonb_agg(d.data || jsonb_build_object('id', d.id)) from docs d where d.collection = 'requests' and d.data->>'tid' = p_tid), '[]'::jsonb));
end $$;

revoke all on function public.admin_team_docs(text) from public, anon;
grant execute on function public.admin_team_docs(text) to authenticated;

-- I controlli del database sui dati delle squadre (carte, squadra, partite…) lasciano passare le correzioni del pannello.
-- Vale per ogni controllo sulla tabella docs che blocca una modifica. Si può rieseguire.
do $$
declare f regproc; d text; skip text :=
  E'\n  -- pannello amministratore: correzioni consentite\n'
  || E'  if current_setting(''rosa.admin'', true) = ''on'' then if tg_op = ''DELETE'' then return old; end if; return new; end if;\n';
begin
  for f in select distinct t.tgfoid::regproc from pg_trigger t join pg_proc p on p.oid = t.tgfoid join pg_language l on l.oid = p.prolang
           where t.tgrelid = 'public.docs'::regclass and not t.tgisinternal and l.lanname = 'plpgsql' loop
    d := pg_get_functiondef(f);
    if position('rosa.admin' in d) = 0 and d ~* 'raise\s+exception' then
      d := regexp_replace(d, '(AS \$function\$.*?\mbegin\M)', '\1' || replace(skip, '\', '\\'));
      execute d;
      raise notice '% aggiornata', f;
    end if;
  end loop;
end $$;

-- Correzioni dal pannello sui dati di un'altra squadra (squadra, carte, partite, richieste).
-- Scrive solo documenti di quella squadra, senza notifiche push.
create or replace function public.admin_doc_write(p_tid text, p_c text, p_id text, p_op text, p_data jsonb default null)
returns void language plpgsql security definer set search_path = public as $$
declare old jsonb;
begin
  if not exists (select 1 from public.app_admins where uid = auth.uid()) then
    raise exception 'Non autorizzato';
  end if;
  if p_c not in ('teams','members','matches','requests') then raise exception 'Tipo di dato non consentito'; end if;
  if p_op not in ('set','merge','delete') then raise exception 'Operazione non valida'; end if;
  select data into old from docs where collection = p_c and id = p_id;
  if p_c = 'teams' then
    if p_id <> p_tid then raise exception 'Squadra diversa'; end if;
  else
    if old is not null and coalesce(old->>'tid','') <> p_tid then raise exception 'Documento di un''altra squadra'; end if;
    if p_op = 'set' and coalesce(p_data->>'tid','') <> p_tid then raise exception 'Documento di un''altra squadra'; end if;
    if p_op = 'merge' and p_data ? 'tid' and p_data->>'tid' <> p_tid then raise exception 'Documento di un''altra squadra'; end if;
  end if;
  perform set_config('rosa.silent', 'on', true);
  perform set_config('rosa.admin', 'on', true);
  if p_op = 'delete' then
    delete from docs where collection = p_c and id = p_id;
  elsif old is null then
    insert into docs (collection, id, data) values (p_c, p_id, coalesce(p_data, '{}'::jsonb));
  elsif p_op = 'set' then
    update docs set data = coalesce(p_data, '{}'::jsonb) where collection = p_c and id = p_id;
  else
    update docs set data = data || coalesce(p_data, '{}'::jsonb) where collection = p_c and id = p_id;
  end if;
end $$;

revoke all on function public.admin_doc_write(text,text,text,text,jsonb) from public, anon;
grant execute on function public.admin_doc_write(text,text,text,text,jsonb) to authenticated;

-- Elimina una squadra di chiunque dal pannello: rosa, partite, richieste, messaggi e tornei condivisi.
-- Va riscritto il nome (o il codice, se la squadra non ha nome). Non si può annullare.
create or replace function public.admin_delete_team(p_tid text, p_name text)
returns void language plpgsql security definer set search_path = public as $$
declare t jsonb; s record;
begin
  if not exists (select 1 from public.app_admins where uid = auth.uid()) then
    raise exception 'Non autorizzato';
  end if;
  select data into t from docs where collection = 'teams' and id = p_tid for update;
  if t is null then raise exception 'Squadra non trovata.'; end if;
  if btrim(coalesce(p_name, '')) = '' or lower(btrim(p_name)) <> lower(coalesce(nullif(btrim(t->>'name'), ''), btrim(t->>'code'), '')) then
    raise exception 'Il nome scritto non coincide con quello della squadra.';
  end if;
  perform set_config('rosa.silent', 'on', true);
  perform set_config('rosa.admin', 'on', true);

  delete from docs where collection in ('matches','members','requests') and data->>'tid' = p_tid;
  -- le partite delle altre squadre contro questa restano, senza il collegamento
  update docs set data = data - 'oppTid' where collection = 'matches' and data->>'oppTid' = p_tid;
  -- preferiti dei tifosi
  update docs set data = jsonb_set(data, '{favs}',
           coalesce((select jsonb_agg(f) from jsonb_array_elements(data->'favs') f where f->>'id' is distinct from p_tid), '[]'::jsonb))
   where collection = 'profiles' and jsonb_typeof(data->'favs') = 'array'
     and data->'favs' @> jsonb_build_array(jsonb_build_object('id', p_tid));
  delete from docs where collection = 'teams' and id = p_tid;

  -- dopo la squadra, così i tornei condivisi non la ricollegano per nome
  if to_regclass('public.shared_tours') is not null then
    for s in select id from shared_tours where p_tid = any(teams) or owner_tid = p_tid loop
      perform public.stour_leave(s.id, p_tid);
    end loop;
  end if;
  if to_regclass('public.app_chat') is not null then
    delete from app_chat where tid = p_tid;
    delete from app_chat_read where tid = p_tid;
  end if;
end $$;

revoke all on function public.admin_delete_team(text,text) from public, anon;
grant execute on function public.admin_delete_team(text,text) to authenticated;

-- Tornei condivisi tra squadre: l'amministratore conta come dirigente di ogni squadra (per correggere i tornei degli altri).
do $$
begin
  if to_regproc('public.stour_mgr') is not null then
    execute $f$
      create or replace function public.stour_mgr(p_tid text)
      returns boolean language sql stable security definer set search_path = public as $q$
        select coalesce(public.is_mgr(p_tid), false) or coalesce(public.is_owner(p_tid), false)
            or exists (select 1 from public.app_admins where uid = auth.uid());
      $q$;
    $f$;
  end if;
end $$;

revoke all on function public.admin_check() from public, anon;
revoke all on function public.admin_overview() from public, anon;
grant execute on function public.admin_check() to authenticated;
grant execute on function public.admin_overview() to authenticated;

-- Controllo: deve comparire una riga con la tua email.
select u.email from public.app_admins a join auth.users u on u.id = a.uid;
