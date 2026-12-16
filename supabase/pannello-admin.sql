-- Rosa 360 · Pannello amministratore (solo per te) · v2: profili, andamento, attività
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

revoke all on function public.admin_check() from public, anon;
revoke all on function public.admin_overview() from public, anon;
grant execute on function public.admin_check() to authenticated;
grant execute on function public.admin_overview() to authenticated;

-- Controllo: deve comparire una riga con la tua email.
select u.email from public.app_admins a join auth.users u on u.id = a.uid;
