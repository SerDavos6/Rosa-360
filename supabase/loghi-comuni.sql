-- Rosa 360 · Loghi delle squadre scritte a mano, uguali per tutti
-- Quando una squadra mette il logo a un avversario scritto a mano, lo stesso logo
-- compare da solo nelle partite di TUTTE le squadre contro quell'avversario (stesso nome)
-- che non hanno ancora un logo. Una partita nuova senza logo prende l'ultimo logo usato
-- per quel nome. Se una squadra cambia il logo, cambia anche dove c'era il vecchio.
-- Si può rieseguire.

create or replace function public.opp_logo_key(p text) returns text language sql immutable as $$
  select lower(regexp_replace(trim(coalesce(p, '')), '\s+', ' ', 'g'))
$$;

-- prima di salvare: partita senza logo -> ultimo logo usato per quel nome
create or replace function public.opp_logo_fill() returns trigger language plpgsql security definer set search_path = public as $$
declare k text; l text;
begin
  if new.collection <> 'matches' then return new; end if;
  if coalesce(new.data->>'oppLogo', '') <> '' or coalesce((new.data->'inh') = 'true'::jsonb, false) then return new; end if;
  k := opp_logo_key(new.data->>'opp');
  if k = '' or k = 'partitella' then return new; end if;
  select d.data->>'oppLogo' into l from docs d
   where d.collection = 'matches' and d.id <> new.id
     and opp_logo_key(d.data->>'opp') = k
     and coalesce(d.data->>'oppLogo', '') ~ '^https://'
   order by coalesce(d.data->>'date', '') desc limit 1;
  if l is null then   -- oppure il logo della squadra registrata con quel nome (se è una sola)
    select max(t.data->>'logo') into l from docs t
     where t.collection = 'teams' and opp_logo_key(t.data->>'name') = k
       and coalesce(t.data->>'logo', '') ~ '^https://'
    having count(*) = 1;
  end if;
  if l is not null then new.data := new.data || jsonb_build_object('oppLogo', l); end if;
  return new;
end $$;
drop trigger if exists opp_logo_bi on public.docs;
create trigger opp_logo_bi before insert or update on public.docs for each row
  when (new.collection = 'matches') execute function public.opp_logo_fill();

-- dopo il salvataggio: logo nuovo o cambiato -> anche nelle partite delle altre squadre
create or replace function public.opp_logo_share() returns trigger language plpgsql security definer set search_path = public as $$
declare k text; nl text; ol text; ps text; pa text;
begin
  if pg_trigger_depth() > 1 or new.collection <> 'matches' then return new; end if;
  if current_setting('rosa.logofill', true) = 'on' then return new; end if;
  nl := coalesce(new.data->>'oppLogo', '');
  ol := case when tg_op = 'UPDATE' then coalesce(old.data->>'oppLogo', '') else '' end;
  if nl !~ '^https://' or nl = ol then return new; end if;
  if coalesce((new.data->'inh') = 'true'::jsonb, false) then return new; end if;
  k := opp_logo_key(new.data->>'opp');
  if k = '' or k = 'partitella' then return new; end if;
  ps := coalesce(current_setting('rosa.silent', true), '');
  pa := coalesce(current_setting('rosa.admin', true), '');
  perform set_config('rosa.silent', 'on', true);   -- niente notifiche per questi cambi
  perform set_config('rosa.admin', 'on', true);    -- i controlli sulle partite delle altre squadre li lasciano passare
  update docs d set data = d.data || jsonb_build_object('oppLogo', nl)
   where d.collection = 'matches' and d.id <> new.id
     and opp_logo_key(d.data->>'opp') = k
     and coalesce((d.data->'inh') = 'true'::jsonb, false) = false
     and (coalesce(d.data->>'oppLogo', '') = '' or (ol <> '' and d.data->>'oppLogo' = ol));
  perform set_config('rosa.silent', ps, true);     -- rimetto com'era per il resto del salvataggio
  perform set_config('rosa.admin', pa, true);
  return new;
end $$;
drop trigger if exists opp_logo_aiu on public.docs;
create trigger opp_logo_aiu after insert or update on public.docs for each row
  when (new.collection = 'matches') execute function public.opp_logo_share();

-- una volta adesso: le partite che hanno già un logo lo danno a quelle senza
do $$
begin
  perform set_config('rosa.silent', 'on', true);
  perform set_config('rosa.admin', 'on', true);
  perform set_config('rosa.logofill', 'on', true);
  update docs d set data = d.data || jsonb_build_object('oppLogo', s.l)
    from (select distinct on (opp_logo_key(data->>'opp')) opp_logo_key(data->>'opp') k, data->>'oppLogo' l
            from docs where collection = 'matches' and coalesce(data->>'oppLogo', '') ~ '^https://'
             and coalesce((data->'inh') = 'true'::jsonb, false) = false
           order by opp_logo_key(data->>'opp'), coalesce(data->>'date', '') desc) s
   where d.collection = 'matches' and coalesce(d.data->>'oppLogo', '') = ''
     and coalesce((d.data->'inh') = 'true'::jsonb, false) = false
     and s.k <> '' and s.k <> 'partitella' and opp_logo_key(d.data->>'opp') = s.k;
  perform set_config('rosa.logofill', '', true);
  perform set_config('rosa.silent', '', true);
  perform set_config('rosa.admin', '', true);
end $$;
