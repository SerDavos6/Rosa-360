-- Rosa 360 · Messaggi tra l'amministratore dell'app e i dirigenti delle squadre (dic 2026)
-- Una conversazione per squadra: la vedono l'amministratore (tabella app_admins) e chi gestisce la squadra
-- (dirigenti, capitano, fondatore). Le "Novità a tutte le squadre" (tid = '*') arrivano a ogni dirigente.
-- Le tabelle non si leggono direttamente: tutto passa dalle funzioni qui sotto, che controllano chi chiede.
-- Serve prima pannello-admin.sql (tabella app_admins). Si può rieseguire.

create table if not exists public.app_chat (
  id bigint generated always as identity primary key,
  tid text not null,                                   -- squadra, oppure '*' = a tutte le squadre
  uid uuid not null default auth.uid(),
  from_admin boolean not null default false,
  body text not null check (length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists app_chat_tid_at on public.app_chat (tid, created_at);
alter table public.app_chat enable row level security;   -- nessuna policy: solo funzioni
revoke all on public.app_chat from anon, authenticated;

-- fin dove ognuno ha letto, per squadra
create table if not exists public.app_chat_read (
  uid uuid not null,
  tid text not null,
  at timestamptz not null default now(),
  primary key (uid, tid)
);
alter table public.app_chat_read enable row level security;
revoke all on public.app_chat_read from anon, authenticated;

-- chi può scrivere nella conversazione di questa squadra (oltre all'amministratore)
create or replace function public.chat_mgr(p_tid text)
returns boolean language sql stable security definer set search_path = public as $$
  select p_tid <> '*' and (coalesce(public.is_mgr(p_tid), false) or coalesce(public.is_owner(p_tid), false));
$$;

create or replace function public.chat_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.app_admins where uid = auth.uid());
$$;

-- Messaggi di una squadra (con le novità per tutti) e segna come letti
create or replace function public.chat_get(p_tid text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare adm boolean := public.chat_is_admin(); r jsonb;
begin
  if auth.uid() is null or not (adm or public.chat_mgr(p_tid)) then raise exception 'Non autorizzato'; end if;
  insert into public.app_chat_read (uid, tid, at) values (auth.uid(), p_tid, now())
    on conflict (uid, tid) do update set at = now();
  select coalesce(jsonb_agg(x order by x->>'at'), '[]'::jsonb) into r from (
    select jsonb_build_object(
      'id', c.id, 'body', c.body, 'at', c.created_at, 'admin', c.from_admin, 'all', c.tid = '*',
      'mine', c.uid = auth.uid(),
      'who', case when c.from_admin then 'Rosa 360' else coalesce(
        (select coalesce(nullif(d.data->>'nick',''), d.data->>'name') from docs d
          where d.collection = 'members' and d.data->>'tid' = c.tid and d.data->>'uid' = c.uid::text limit 1), 'Dirigente') end
    ) x
    from public.app_chat c
    where c.tid = p_tid or (c.tid = '*' and p_tid <> '*')
    order by c.created_at desc limit 300
  ) s;
  return jsonb_build_object('msgs', r, 'admin', adm,
    'team', (select d.data->>'name' from docs d where d.collection = 'teams' and d.id = p_tid));
end $$;

-- Invia un messaggio. L'amministratore può scrivere a una squadra o a tutte ('*').
create or replace function public.chat_send(p_tid text, p_body text)
returns bigint language plpgsql security definer set search_path = public as $$
declare adm boolean := public.chat_is_admin(); n bigint;
begin
  if auth.uid() is null or not (adm or public.chat_mgr(p_tid)) then raise exception 'Non autorizzato'; end if;
  if length(btrim(coalesce(p_body, ''))) = 0 then raise exception 'Messaggio vuoto'; end if;
  insert into public.app_chat (tid, uid, from_admin, body)
    values (p_tid, auth.uid(), adm, left(btrim(p_body), 2000))
    returning id into n;
  insert into public.app_chat_read (uid, tid, at) values (auth.uid(), p_tid, now())
    on conflict (uid, tid) do update set at = now();
  return n;
end $$;

-- Messaggi non letti: per il dirigente quelli dell'amministratore nelle sue squadre,
-- per l'amministratore quelli dei dirigenti in tutte le squadre.
create or replace function public.chat_unread()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare t jsonb; a int := 0;
begin
  if auth.uid() is null then return '{}'::jsonb; end if;
  select coalesce(jsonb_object_agg(tid, n), '{}'::jsonb) into t from (
    select m.tid, (select count(*) from public.app_chat c
        where (c.tid = m.tid or c.tid = '*') and c.from_admin and c.uid <> auth.uid()
          and c.created_at > coalesce((select r.at from public.app_chat_read r where r.uid = auth.uid() and r.tid = m.tid), '-infinity'))::int as n
    from (select distinct d.data->>'tid' as tid from docs d
          where d.collection = 'members' and d.data->>'uid' = auth.uid()::text) m
    where public.chat_mgr(m.tid)
  ) s where n > 0;
  if public.chat_is_admin() then
    select count(*) into a from public.app_chat c
      where not c.from_admin and c.created_at > coalesce((select r.at from public.app_chat_read r where r.uid = auth.uid() and r.tid = c.tid), '-infinity');
  end if;
  return jsonb_build_object('teams', t, 'admin', a);
end $$;

-- Elenco conversazioni per il pannello amministratore
create or replace function public.chat_admin_list()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.chat_is_admin() then raise exception 'Non autorizzato'; end if;
  select coalesce(jsonb_agg(x order by x->>'at' desc), '[]'::jsonb) into r from (
    select jsonb_build_object('tid', c.tid, 'at', max(c.created_at),
      'name', case when c.tid = '*' then 'Novità a tutte le squadre' else (select d.data->>'name' from docs d where d.collection = 'teams' and d.id = c.tid) end,
      'logo', (select d.data->>'logo' from docs d where d.collection = 'teams' and d.id = c.tid),
      'last', (select c2.body from public.app_chat c2 where c2.tid = c.tid order by c2.created_at desc limit 1),
      'lastAdmin', (select c2.from_admin from public.app_chat c2 where c2.tid = c.tid order by c2.created_at desc limit 1),
      'unread', count(*) filter (where not c.from_admin and c.created_at > coalesce(
          (select rr.at from public.app_chat_read rr where rr.uid = auth.uid() and rr.tid = c.tid), '-infinity'))) x
    from public.app_chat c group by c.tid
  ) s;
  return r;
end $$;

revoke all on function public.chat_mgr(text), public.chat_is_admin(), public.chat_get(text), public.chat_send(text, text),
  public.chat_unread(), public.chat_admin_list() from public, anon;
grant execute on function public.chat_get(text), public.chat_send(text, text), public.chat_unread(), public.chat_admin_list() to authenticated;
