-- Rosa 360 · Pannello amministratore (solo per te)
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

-- Numeri, squadre e iscritti (solo lettura)
create or replace function public.admin_overview()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not exists (select 1 from public.app_admins where uid = auth.uid()) then
    raise exception 'Non autorizzato';
  end if;

  with mem as (
    select d.data->>'tid' as tid, d.data->>'uid' as uid, coalesce(d.data->>'role','') as role
    from docs d where d.collection = 'members'
  ), mat as (
    select d.data->>'tid' as tid, d.data->>'date' as date,
           (d.data->'played') = 'true'::jsonb as played
    from docs d where d.collection = 'matches'
  ), tm as (
    select d.id, d.data->>'name' as name, d.data->>'owner' as owner, d.data->>'logo' as logo,
           to_jsonb(d)->>'created_at' as created
    from docs d where d.collection = 'teams'
  ), pf as (
    select d.id, d.data->>'nick' as nick, d.data->>'name' as name, d.data->>'role' as role
    from docs d where d.collection = 'profiles'
  )
  select jsonb_build_object(
    'now', now(),
    'totals', jsonb_build_object(
      'users',     (select count(*) from auth.users),
      'users7',    (select count(*) from auth.users where created_at > now() - interval '7 days'),
      'users30',   (select count(*) from auth.users where created_at > now() - interval '30 days'),
      'active7',   (select count(*) from auth.users where last_sign_in_at > now() - interval '7 days'),
      'teams',     (select count(*) from tm),
      'players',   (select count(*) from mem where role = 'giocatore'),
      'matches',   (select count(*) from mat),
      'played',    (select count(*) from mat where played)
    ),
    'teams', coalesce((select jsonb_agg(jsonb_build_object(
        'id', t.id, 'name', t.name, 'logo', t.logo, 'created', t.created,
        'owner', (select coalesce(nullif(p.nick,''), p.name) from pf p where p.id = t.owner),
        'ownerEmail', (select u.email from auth.users u where u.id::text = t.owner),
        'players', (select count(*) from mem m where m.tid = t.id and m.role = 'giocatore'),
        'members', (select count(*) from mem m where m.tid = t.id),
        'matches', (select count(*) from mat x where x.tid = t.id),
        'played',  (select count(*) from mat x where x.tid = t.id and x.played),
        'last',    (select max(x.date) from mat x where x.tid = t.id and x.played)
      ) order by t.created desc nulls last, t.name) from tm t), '[]'::jsonb),
    'users', coalesce((select jsonb_agg(jsonb_build_object(
        'email', u.email, 'created', u.created_at, 'lastSeen', u.last_sign_in_at,
        'nick', p.nick, 'name', p.name, 'role', p.role,
        'teams', (select coalesce(jsonb_agg(distinct t.name), '[]'::jsonb)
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
