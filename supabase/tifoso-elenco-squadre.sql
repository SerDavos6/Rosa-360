-- Rosa 360 · Elenco delle squadre iscritte nella ricerca (lente)
-- Esegui tutto nel SQL Editor di Supabase. Si può rieseguire senza problemi.
-- Restituisce SOLO id, nome e logo di ogni squadra: niente email, codici, membri o altri dati.

create or replace function public.fan_teams()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id',   d.id,
           'name', trim(d.data->>'name'),
           'logo', case when d.data->>'logo' like 'https://%' then d.data->>'logo' else '' end
         ) order by lower(trim(d.data->>'name'))), '[]'::jsonb)
  from docs d
  where d.collection = 'teams' and coalesce(trim(d.data->>'name'), '') <> '';
$$;

revoke all on function public.fan_teams() from public;
grant execute on function public.fan_teams() to anon, authenticated;
