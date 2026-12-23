-- Aggiornamento automatico dei tornei collegati a Certame (funzione "certame"), anche ad app chiusa.
-- Ogni ora dalle 6:10 alle 23:10 (UTC 5-22, ora italiana d'inverno) e il sabato mattina ogni mezz'ora: è quando Certame pubblica i risultati.
-- Non di più: ogni lettura scarica tutto il calendario dal database di Certame.
-- Indirizzo e parola segreta si copiano dal lavoro "promemoria-presenze", così non restano scritti qui.
do $$
declare c text;
begin
  select command into c from cron.job where jobname = 'promemoria-presenze';
  if c is null or position('/functions/v1/promemoria''' in c) = 0 then raise exception 'lavoro promemoria-presenze non trovato'; end if;
  c := replace(c, '/functions/v1/promemoria''', '/functions/v1/certame''');
  c := replace(c, '''{}''::jsonb', '''{}''::jsonb, timeout_milliseconds := 30000');
  perform cron.schedule('certame-ogni-ora', '10 5-22 * * *', c);
  perform cron.schedule('certame-sabato', '40 5-11 * * 6', c);
end $$;
-- per spegnerlo: select cron.unschedule('certame-ogni-ora'); select cron.unschedule('certame-sabato');
